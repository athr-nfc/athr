/* Who is calling.
   The page sends a Firebase ID token. We do not read the uid, the email or the
   name out of the request: we ask Google what that token actually is, and take
   the identity from the answer. A caller can lie in the body; it cannot lie
   inside a token Google signed for this project.

   The lookup uses the public web API key from firebase-config.js. That key is
   not a secret and grants nothing here beyond "tell me about this token". */

const LOOKUP = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup';

export class AuthError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
}

/* Accounts in Athr are username+password, stored as name@zekra.app. Anonymous
   sign-in is used by the order flow, so an anonymous token must never reach
   the model: it belongs to nobody and would let anyone spend the day's budget. */
export function classifyAccount(user) {
  if (!user || typeof user.localId !== 'string' || !user.localId) {
    return { ok: false, reason: 'no-account' };
  }
  if (user.disabled === true) return { ok: false, reason: 'disabled' };
  const providers = Array.isArray(user.providerUserInfo)
    ? user.providerUserInfo.map((p) => String(p && p.providerId || '')).filter(Boolean)
    : [];
  if (providers.includes('anonymous')) return { ok: false, reason: 'anonymous' };
  const email = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  if (!email) return { ok: false, reason: 'anonymous' };
  return { ok: true, uid: user.localId, email };
}

export async function verifyFirebaseToken(idToken, { apiKey, fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const token = String(idToken || '').trim();
  if (!token || token.length > 4096) throw new AuthError('missing-token', 401);
  if (!apiKey) throw new AuthError('no-api-key', 500);

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  let res, body;
  try {
    res = await fetchImpl(LOOKUP + '?key=' + encodeURIComponent(apiKey), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
      signal: ctl.signal,
    });
  } catch (err) {
    throw new AuthError('auth-unreachable', 503);
  } finally {
    clearTimeout(timer);
  }

  try { body = await res.json(); } catch (err) { body = null; }

  if (!res.ok || !body || !Array.isArray(body.users) || body.users.length !== 1) {
    throw new AuthError('invalid-token', 401);
  }
  const verdict = classifyAccount(body.users[0]);
  if (!verdict.ok) {
    throw new AuthError(verdict.reason, verdict.reason === 'disabled' ? 403 : 403);
  }
  return { uid: verdict.uid, email: verdict.email };
}
