/* Athr's upload signer, as source, in the repo.
 *
 * Why it lives here: the first version of this function was uploaded straight
 * to Cloudflare Pages with no Git connection, so when the studio's uploads
 * broke on 29 Dec there was no source anywhere to read or fix - the dashboard
 * only holds the running copy. A piece of our own infrastructure cannot exist
 * only inside a dashboard.
 *
 * What it does: takes a Firebase ID token, verifies it against Google's public
 * keys, and returns a Cloudinary signature for one upload preset. Anonymous
 * sessions are accepted on purpose - the studio is used before a customer has
 * an account - and each uid is limited per hour so a token cannot be farmed
 * for quota.
 *
 * Secrets (Worker settings, never in this file):
 *   CLOUDINARY_API_KEY     the account's API key
 *   CLOUDINARY_API_SECRET  the account's API secret
 * Optional binding:
 *   RATE                   a KV namespace for the per-uid limit. Without it the
 *                          limit lives in memory, which is per-isolate and
 *                          therefore approximate.
 *
 * Deploy: paste into the Worker editor and Deploy, then point ZK_SIGNER in
 * index-5.js, vault.html, demo.html and demo-11.js at its /sign URL.
 */

const PROJECT_ID = 'zekra-9454';
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const PRESETS = new Set(['zekra_vault_media']);
const ALLOWED_ORIGINS = new Set([
    'https://athr-nfc.github.io',
    'https://yossif94542.github.io'
]);
const LIMIT_PER_HOUR = 40;

let jwksCache = { at: 0, keys: [] };
const memoryHits = new Map();

function cors(origin) {
    const allow = ALLOWED_ORIGINS.has(origin) ? origin : 'https://athr-nfc.github.io';
    return {
        'Access-Control-Allow-Origin': allow,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin'
    };
}

function json(body, status, origin) {
    return new Response(JSON.stringify(body), {
        status: status || 200,
        headers: Object.assign({ 'Content-Type': 'application/json' }, cors(origin))
    });
}

function b64urlToBytes(s) {
    const pad = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(pad + '='.repeat((4 - pad.length % 4) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

async function googleKeys() {
    const now = Date.now();
    if (jwksCache.keys.length && now - jwksCache.at < 3600 * 1000) return jwksCache.keys;
    const res = await fetch(JWKS_URL);
    if (!res.ok) throw new Error('jwks ' + res.status);
    const data = await res.json();
    jwksCache = { at: now, keys: (data.keys || []) };
    return jwksCache.keys;
}

/* The token is the whole proof: it must be signed by Google for this project,
   addressed to this project, and unexpired. Nothing in the body is trusted
   before that. */
async function verifyIdToken(token) {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) throw new Error('bad token');
    const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
    if (header.alg !== 'RS256') throw new Error('bad token');
    const keys = await googleKeys();
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) throw new Error('bad token');
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key,
        b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
    if (!ok) throw new Error('bad token');
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now) throw new Error('bad token');
    if (payload.aud !== PROJECT_ID) throw new Error('bad token');
    if (payload.iss !== 'https://securetoken.google.com/' + PROJECT_ID) throw new Error('bad token');
    if (!payload.sub) throw new Error('bad token');
    return payload;
}

async function withinLimit(uid, env) {
    const hour = Math.floor(Date.now() / 3600000);
    if (env && env.RATE && env.RATE.get) {
        const key = 'u:' + uid + ':' + hour;
        const seen = parseInt((await env.RATE.get(key)) || '0', 10) || 0;
        if (seen >= LIMIT_PER_HOUR) return false;
        await env.RATE.put(key, String(seen + 1), { expirationTtl: 7200 });
        return true;
    }
    const seen = (memoryHits.get(uid) || { hour: hour, n: 0 });
    const n = seen.hour === hour ? seen.n : 0;
    if (n >= LIMIT_PER_HOUR) return false;
    memoryHits.set(uid, { hour: hour, n: n + 1 });
    return true;
}

async function hmacSha1Hex(secret, message) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
    return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin') || '';
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
        if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, origin);

        const url = new URL(request.url);
        if (url.pathname !== '/sign') return json({ error: 'not_found' }, 404, origin);

        const auth = request.headers.get('Authorization') || '';
        const token = auth.indexOf('Bearer ') === 0 ? auth.slice(7) : '';
        if (!token) return json({ error: 'missing token' }, 401, origin);

        let who;
        try {
            who = await verifyIdToken(token);
        } catch (e) {
            const anonymous = (() => {
                try {
                    const p = JSON.parse(new TextDecoder().decode(b64urlToBytes(String(token).split('.')[1])));
                    return p && p.firebase && p.firebase.sign_in_provider === 'anonymous';
                } catch (err) { return false; }
            })();
            return json({ error: 'bad token', reason: anonymous ? 'anonymous' : 'invalid' }, 401, origin);
        }

        let body = {};
        try { body = await request.json(); } catch (e) { body = {}; }
        const preset = (body && body.params && body.params.upload_preset) || 'zekra_vault_media';
        if (!PRESETS.has(preset)) return json({ error: 'preset not allowed' }, 400, origin);

        if (!(await withinLimit(who.sub, env))) return json({ error: 'too many uploads, try again later' }, 429, origin);

        if (!env || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
            return json({ error: 'signer not configured' }, 500, origin);
        }
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = await hmacSha1Hex(env.CLOUDINARY_API_SECRET,
            'upload_preset=' + preset + '&timestamp=' + timestamp);
        return json({
            signature: signature,
            timestamp: String(timestamp),
            api_key: env.CLOUDINARY_API_KEY,
            upload_preset: preset
        }, 200, origin);
    }
};
