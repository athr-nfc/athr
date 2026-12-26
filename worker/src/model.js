/* The one place that talks to Workers AI.
   Kept thin on purpose: a fake with the same shape runs the tests and the
   harness, so nothing about the routing, the caps or the prompt depends on a
   Cloudflare account existing. */

import { MODEL_ID, LIMITS } from './config.js';

export class ModelError extends Error {
  constructor(code) { super(code); this.code = code; }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new ModelError('timeout')), ms);
    Promise.resolve(promise).then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

/* Workers AI has shipped more than one response shape for text generation.
   Read them all rather than pinning one and breaking on the next model. */
export function extractText(out) {
  if (!out) return '';
  if (typeof out === 'string') return out;
  if (typeof out.response === 'string') return out.response;
  if (out.result && typeof out.result.response === 'string') return out.result.response;
  const pick = (o) => o && Array.isArray(o.choices) && o.choices[0]
    && o.choices[0].message && typeof o.choices[0].message.content === 'string'
    ? o.choices[0].message.content : '';
  return pick(out) || pick(out.result) || '';
}

export function extractUsage(out) {
  const u = (out && (out.usage || (out.result && out.result.usage))) || null;
  if (!u) return null;
  const prompt = Number(u.prompt_tokens ?? u.input_tokens);
  const completion = Number(u.completion_tokens ?? u.output_tokens);
  if (!isFinite(prompt) && !isFinite(completion)) return null;
  return {
    input_tokens: isFinite(prompt) ? prompt : 0,
    output_tokens: isFinite(completion) ? completion : 0,
  };
}

export async function runModel(env, { messages, maxTokens = LIMITS.max_output_tokens, timeoutMs = LIMITS.model_timeout_ms }) {
  if (!env || !env.AI || typeof env.AI.run !== 'function') throw new ModelError('no-binding');
  let out;
  try {
    out = await withTimeout(env.AI.run(MODEL_ID, {
      messages,
      max_tokens: maxTokens,
      temperature: 0.65,
      top_p: 0.9,
    }), timeoutMs);
  } catch (err) {
    if (err instanceof ModelError) throw err;
    throw new ModelError('upstream');
  }
  const text = extractText(out).trim();
  if (!text) throw new ModelError('empty');
  return { text, usage: extractUsage(out), model: MODEL_ID };
}
