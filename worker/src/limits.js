/* The day's budget.
   The free allowance is 10,000 neurons a day for the whole Cloudflare account,
   shared by every person using the site. A per-isolate counter would let two
   phones each spend "the last turn", so the count lives in one Durable Object:
   every request for the day goes through the same object, one at a time.

   Nothing about the conversation is stored. The object holds two integers per
   day: what the whole account spent, and what each account spent. */

import { LIMITS } from './config.js';

function dayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

/* The caps can be changed in the dashboard without a redeploy. They are
   clamped: no setting may take the day above 9,500 neurons, because 10,000 is
   the free allowance and the estimate is not exact. */
export function caps(env) {
  const pick = (name, fallback, max) => {
    const raw = Number(env && env[name]);
    if (!isFinite(raw) || raw <= 0) return fallback;
    return Math.min(max, Math.max(50, Math.round(raw)));
  };
  return {
    global: pick('DAILY_NEURONS_GLOBAL', LIMITS.global_neurons_per_day, 9500),
    account: pick('DAILY_NEURONS_PER_ACCOUNT', LIMITS.account_neurons_per_day, 9500),
  };
}

export class BudgetCounter {
  constructor(state, env) {
    this.state = state;
    this.storage = state.storage;
    this.env = env || {};
  }

  async fetch(request) {
    const url = new URL(request.url);
    const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
    const day = dayKey();

    if (url.pathname === '/reserve') return this.reserve(day, body);
    if (url.pathname === '/settle') return this.settle(day, body);
    if (url.pathname === '/status') return this.status(day);
    return json({ error: 'not-found' }, 404);
  }

  async read(key) {
    const v = await this.storage.get(key);
    return typeof v === 'number' && isFinite(v) ? v : 0;
  }

  async reserve(day, { uid, neurons }) {
    const want = Math.max(0, Math.ceil(Number(neurons) || 0));
    const gKey = 'g:' + day;
    const aKey = 'a:' + day + ':' + String(uid || '');
    if (!uid) return json({ ok: false, reason: 'no-uid' }, 400);

    const cap = caps(this.env);
    const [g, a] = [await this.read(gKey), await this.read(aKey)];
    if (g + want > cap.global) {
      return json({ ok: false, reason: 'global', global_used: g, account_used: a });
    }
    if (a + want > cap.account) {
      return json({ ok: false, reason: 'account', global_used: g, account_used: a });
    }
    await this.storage.put(gKey, g + want);
    await this.storage.put(aKey, a + want);
    return json({
      ok: true, reserved: want,
      global_used: g + want, account_used: a + want,
      global_left: cap.global - (g + want),
      account_left: cap.account - (a + want),
    });
  }

  /* A failed call costs nothing, and an over-estimate is given back. The
     correction never pushes a counter below zero. */
  async settle(day, { uid, reserved, actual }) {
    const r = Math.max(0, Math.ceil(Number(reserved) || 0));
    const a2 = Math.max(0, Math.ceil(Number(actual) || 0));
    const diff = r - a2;
    if (!diff) return json({ ok: true, changed: 0 });
    const gKey = 'g:' + day;
    const aKey = 'a:' + day + ':' + String(uid || '');
    const g = await this.read(gKey);
    const a = await this.read(aKey);
    await this.storage.put(gKey, Math.max(0, g - diff));
    await this.storage.put(aKey, Math.max(0, a - diff));
    return json({ ok: true, changed: diff });
  }

  async status(day) {
    const cap = caps(this.env);
    return json({
      ok: true,
      day,
      global_used: await this.read('g:' + day),
      global_cap: cap.global,
      account_cap: cap.account,
    });
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/* Local runs and tests have no Durable Object namespace. The fallback keeps the
   Worker usable there, and says so, so nobody mistakes it for a real cap. */
const memory = { day: '', global: 0, accounts: new Map() };

function memoryReserve(env, uid, neurons, now) {
  const day = dayKey(now);
  const cap = caps(env);
  if (memory.day !== day) { memory.day = day; memory.global = 0; memory.accounts.clear(); }
  const want = Math.max(0, Math.ceil(neurons));
  const used = memory.accounts.get(uid) || 0;
  if (memory.global + want > cap.global) {
    return { ok: false, reason: 'global', mode: 'memory', global_used: memory.global };
  }
  if (used + want > cap.account) {
    return { ok: false, reason: 'account', mode: 'memory', account_used: used };
  }
  memory.global += want;
  memory.accounts.set(uid, used + want);
  return {
    ok: true, reserved: want, mode: 'memory',
    global_used: memory.global,
    account_used: used + want,
    global_left: cap.global - memory.global,
    account_left: cap.account - (used + want),
  };
}

export function resetMemoryBudget() {
  memory.day = ''; memory.global = 0; memory.accounts.clear();
}

export async function takeBudget(env, { uid, neurons, now = Date.now() }) {
  if (env && env.BUDGET && typeof env.BUDGET.idFromName === 'function') {
    const stub = env.BUDGET.get(env.BUDGET.idFromName('global'));
    const res = await stub.fetch('https://budget/reserve', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ uid, neurons }),
    });
    const out = await res.json();
    return { ...out, mode: 'durable-object' };
  }
  return memoryReserve(env, uid, neurons, now);
}

export async function settleBudget(env, { uid, reserved, actual, now = Date.now() }) {
  const diff = Math.max(0, Math.ceil(reserved) - Math.ceil(actual));
  if (env && env.BUDGET && typeof env.BUDGET.idFromName === 'function') {
    const stub = env.BUDGET.get(env.BUDGET.idFromName('global'));
    await stub.fetch('https://budget/settle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ uid, reserved, actual }),
    });
    return;
  }
  if (diff) {
    memory.global = Math.max(0, memory.global - diff);
    const used = memory.accounts.get(uid) || 0;
    memory.accounts.set(uid, Math.max(0, used - diff));
  }
}

export async function budgetStatus(env) {
  if (env && env.BUDGET && typeof env.BUDGET.idFromName === 'function') {
    const stub = env.BUDGET.get(env.BUDGET.idFromName('global'));
    const res = await stub.fetch('https://budget/status');
    return { ...(await res.json()), mode: 'durable-object' };
  }
  const cap = caps(env);
  return {
    ok: true, mode: 'memory',
    day: memory.day || dayKey(),
    global_used: memory.global,
    global_cap: cap.global,
    account_cap: cap.account,
  };
}
