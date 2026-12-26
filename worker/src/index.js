/* Athr companion: the model layer.
   POST /chat is the only way in. Everything the page sends is rebuilt here:
   our own system prompt, our own model, our own token ceiling. The page cannot
   choose the model, the temperature, the system message, or how much of the
   day's budget it gets. */

import { LIMITS, RESERVE_NEURONS_PER_TURN, estimateNeurons, estimateTokens, MODEL_ID } from './config.js';
import { AuthError, verifyFirebaseToken } from './auth.js';
import { buildSystemPrompt, PROMPT_VERSION } from './persona.js';
import { route } from './router.js';
import { cleanKnowledge } from './knowledge.js';
import { runModel, ModelError } from './model.js';
import { takeBudget, settleBudget, budgetStatus, BudgetCounter } from './limits.js';

export { BudgetCounter };

const INTENT_AR = {
  athr_help: 'مساعدة في الموقع نفسه',
  troubleshoot: 'مشكلة تقنية في الموقع',
  emotional: 'دعم نفسي: عايز حد يسمعه',
  relationship: 'موضوع بينه وبين شريكه',
  repair: 'جلسة صلح بينهم',
  creative: 'فكرة إبداعية (هدية، مفاجأة، كلام يقوله)',
  factual: 'سؤال معلوماتي',
  general: 'كلام عام',
};

const MAX_BODY_BYTES = 32 * 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    const allowed = allowedOrigins(env);
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
      if (!cors) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname === '/health' && request.method === 'GET') {
      const budget = await budgetStatus(env);
      return json({ ok: true, model: MODEL_ID, prompt: PROMPT_VERSION, budget }, 200, cors);
    }
    if (url.pathname !== '/chat' && url.pathname !== '/v1/chat' && url.pathname !== '/') {
      return json({ ok: false, error: 'not-found' }, 404, cors);
    }
    if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, cors);
    /* A browser always sends Origin on a cross-origin POST. A request with no
       Origin at all is not the site: refuse it rather than trust it. */
    if (!cors) return json({ ok: false, error: 'origin' }, 403);

    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > MAX_BODY_BYTES) return json({ ok: false, error: 'too-large' }, 413, cors);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: 'too-large' }, 413, cors);
      body = JSON.parse(raw);
    } catch (err) {
      return json({ ok: false, error: 'bad-json' }, 400, cors);
    }
    if (!body || typeof body !== 'object') return json({ ok: false, error: 'bad-body' }, 400, cors);

    /* Identity comes from the token, never from the body. */
    let who;
    try {
      const bearer = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      who = await verifyFirebaseToken(bearer, {
        apiKey: env.FIREBASE_API_KEY,
        fetchImpl: env.__fetch || fetch,
      });
    } catch (err) {
      const status = err instanceof AuthError ? err.status : 401;
      const code = err instanceof AuthError ? err.code : 'invalid-token';
      return json({ ok: false, error: code }, status, cors);
    }

    const turns = readTurns(body);
    if (!turns.length) return json({ ok: false, error: 'no-message' }, 400, cors);

    const last = turns[turns.length - 1];
    if (last.role !== 'user') return json({ ok: false, error: 'no-question' }, 400, cors);

    /* A follow-up like "أه بالظبط، أعمل إيه؟" says nothing on its own. Route on
       the question plus the question before it, and let the current message win
       when it has an intent of its own. */
    const earlier = [...turns].reverse().slice(1).find((m) => m.role === 'user');
    let r = route(last.content);
    if (r.intent === 'general' && earlier) {
      const joined = route(earlier.content + '\n' + last.content);
      if (joined.intent !== 'general') r = { ...joined, intentFromEarlier: true };
    }
    /* Knowledge is only worth its tokens when the question is about the site. */
    let knowledge = r.needsKnowledge ? cleanKnowledge(body.knowledge) : [];
    let system = buildSystemPrompt({
      name: typeof body.name === 'string' ? body.name : '',
      intent: INTENT_AR[r.intent] + (r.listenMode ? '، وقال إنه مش عايز حل، عايز حد يسمعه' : ''),
      knowledge,
    });

    let messages = [{ role: 'system', content: system }, ...turns];
    let inputTokens = messages.reduce((n, m) => n + estimateTokens(m.content), 0);

    /* Too big is our problem, not the caller's: drop the reference text first,
       then the oldest turns, and only then refuse. */
    if (inputTokens > LIMITS.max_input_tokens && knowledge.length) {
      knowledge = [];
      system = buildSystemPrompt({
        name: typeof body.name === 'string' ? body.name : '',
        intent: INTENT_AR[r.intent],
        knowledge,
      });
      messages = [{ role: 'system', content: system }, ...turns];
      inputTokens = messages.reduce((n, m) => n + estimateTokens(m.content), 0);
    }
    while (inputTokens > LIMITS.max_input_tokens && messages.length > 2) {
      messages.splice(1, 1);
      inputTokens = messages.reduce((n, m) => n + estimateTokens(m.content), 0);
    }
    if (inputTokens > LIMITS.max_input_tokens) {
      return json({ ok: false, error: 'too-large', fallback: 'no-model' }, 413, cors);
    }

    const reserved = RESERVE_NEURONS_PER_TURN;
    const budget = await takeBudget(env, { uid: who.uid, neurons: reserved });
    if (!budget.ok) {
      return json({
        ok: false,
        error: 'budget',
        fallback: 'no-model',
        cap: {
          reached: true,
          scope: budget.reason,
          reset_at: nextUtcMidnight(),
          global_left: Math.max(0, budget.global_left ?? 0),
          account_left: Math.max(0, budget.account_left ?? 0),
        },
      }, 429, { ...cors, 'x-athr-cap': 'reached' });
    }

    let out;
    try {
      out = await runModel(env, { messages, maxTokens: LIMITS.max_output_tokens });
    } catch (err) {
      /* A failed call must not cost the person a turn. */
      await settleBudget(env, { uid: who.uid, reserved, actual: 0 });
      const code = err instanceof ModelError ? err.code : 'model';
      return json({ ok: false, error: code, fallback: 'no-model' }, 502, cors);
    }

    const outputTokens = out.usage ? out.usage.output_tokens : estimateTokens(out.text);
    const inputUsed = out.usage ? out.usage.input_tokens : inputTokens;
    const actual = estimateNeurons(inputUsed, outputTokens);
    await settleBudget(env, { uid: who.uid, reserved, actual });

    const accountLeft = Math.max(0, (budget.account_left ?? 0) + reserved - actual);
    const globalLeft = Math.max(0, (budget.global_left ?? 0) + reserved - actual);

    return json({
      ok: true,
      reply: out.text,
      intent: r.intent,
      intent_confidence: r.confidence,
      cap: { reached: false, account_left: accountLeft, global_left: globalLeft, reset_at: nextUtcMidnight() },
      usage: { input_tokens: inputUsed, output_tokens: outputTokens, neurons: actual },
      model: out.model,
      prompt: PROMPT_VERSION,
    }, 200, {
      ...cors,
      'x-athr-cap': 'ok',
      'x-athr-intent': r.intent,
      'x-athr-budget-mode': budget.mode || 'unknown',
    });
  },
};

/* Only user and assistant turns survive. A "system" message from the page, or
   any role we do not know, is dropped: the prompt is ours to write. */
function readTurns(body) {
  if (!Array.isArray(body.messages)) return [];
  const kept = [];
  for (const m of body.messages) {
    if (!m || typeof m !== 'object') continue;
    if (m.role !== 'user' && m.role !== 'assistant') continue;
    if (typeof m.content !== 'string') continue;
    const content = m.content.replace(/\u0000/g, '').trim().slice(0, LIMITS.max_message_chars);
    if (!content) continue;
    kept.push({ role: m.role, content });
  }
  return kept.slice(-LIMITS.max_turns);
}

function allowedOrigins(env) {
  return String((env && env.ALLOWED_ORIGINS) || '')
    .split(',').map((s) => s.trim()).filter(Boolean);
}

function corsHeaders(origin, allowed) {
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-max-age': '600',
    /* Without this the page can send the request but cannot read the flags
       back: x-athr-cap is how it learns to switch to the no-model path. */
    'access-control-expose-headers': 'x-athr-cap, x-athr-intent, x-athr-budget-mode',
    vary: 'origin',
  };
}

function nextUtcMidnight(now = Date.now()) {
  const d = new Date(now);
  d.setUTCHours(24, 0, 0, 0);
  return d.toISOString();
}

function json(obj, status = 200, extra = null) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...(extra || {}) },
  });
}
