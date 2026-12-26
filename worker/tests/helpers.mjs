/* Shared fakes: a model, a Firebase lookup, and a Durable Object namespace.
   No network, no Cloudflare account, no Firebase project. */

import { BudgetCounter, resetMemoryBudget } from '../src/limits.js';
import { LIMITS } from '../src/config.js';

export const ORIGIN = 'https://athr-nfc.github.io';

export function fakeUsers(map) {
  /* map: idToken -> identitytoolkit user object, or null for "invalid" */
  return async (url, opts) => {
    const body = JSON.parse(opts.body || '{}');
    const user = map[body.idToken];
    if (!user) {
      return new Response(JSON.stringify({ error: { message: 'INVALID_ID_TOKEN' } }), { status: 400 });
    }
    return new Response(JSON.stringify({ users: [user] }), { status: 200 });
  };
}

export const REAL_USER = {
  localId: 'uid-yossif',
  email: 'yossif@zekra.app',
  providerUserInfo: [{ providerId: 'password', federatedId: 'yossif@zekra.app' }],
};

export const ANON_USER = {
  localId: 'uid-anon-order',
  providerUserInfo: [{ providerId: 'anonymous' }],
};

export function fakeAI(reply = 'تمام، خلينا نشوف.', opts = {}) {
  const calls = [];
  const binding = {
    calls,
    async run(model, params) {
      calls.push({ model, params });
      if (opts.throw) throw new Error('upstream exploded');
      if (opts.empty) return { response: '' };
      return {
        response: typeof reply === 'function' ? reply(params) : reply,
        usage: opts.usage || { prompt_tokens: 900, completion_tokens: 120 },
      };
    },
  };
  return binding;
}

export function fakeDO() {
  const storage = new Map();
  const state = {
    storage: {
      async get(k) { return storage.has(k) ? storage.get(k) : undefined; },
      async put(k, v) { storage.set(k, v); },
    },
  };
  const instance = new BudgetCounter(state);
  const namespace = {
    storage,
    idFromName: (n) => n,
    get: () => ({ fetch: (u, init) => instance.fetch(new Request(u, init)) }),
  };
  return namespace;
}

export function makeEnv({ users = { 'tok-good': REAL_USER }, ai = fakeAI(), doNs = null, vars = {} } = {}) {
  resetMemoryBudget();
  return {
    AI: ai,
    __fetch: fakeUsers(users),
    ...(doNs ? { BUDGET: doNs } : {}),
    FIREBASE_API_KEY: 'test-key',
    ALLOWED_ORIGINS: ORIGIN + ',http://localhost:8787',
    ...vars,
  };
}

export function chatRequest(body, { token = 'tok-good', origin = ORIGIN, method = 'POST', headers = {} } = {}) {
  const h = { 'content-type': 'application/json', ...headers };
  if (origin) h.origin = origin;
  if (token) h.authorization = 'Bearer ' + token;
  return new Request('https://athr-companion.example/chat', {
    method,
    headers: h,
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

export const LIMIT = LIMITS;
