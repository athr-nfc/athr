/* Shared pieces for the vault backup and restore jobs.
   Node standard library only: the workflow runs on a bare runner. */
import crypto from 'node:crypto';

export const DB_URL = (process.env.FIREBASE_DB_URL || 'https://zekra-9454-default-rtdb.europe-west1.firebasedatabase.app').replace(/\/+$/, '');

function b64url(buf) {
    return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* A service account key, exchanged for an access token. No npm packages. */
async function serviceAccountToken(sa) {
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: 'RS256', typ: 'JWT' };
    const claim = {
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600
    };
    const unsigned = b64url(JSON.stringify(header)) + '.' + b64url(JSON.stringify(claim));
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsigned);
    const signature = b64url(signer.sign(sa.private_key));
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion: unsigned + '.' + signature
        })
    });
    if (!res.ok) throw new Error('token exchange failed: ' + res.status);
    const body = await res.json();
    return body.access_token;
}

/* Both ways of reaching the database with admin rights. The legacy database
   secret is the one that needs no billing account; the service account is the
   one Google still documents. Either works here. */
export async function authQuery() {
    if (process.env.FIREBASE_DB_SECRET) {
        return { query: 'auth=' + encodeURIComponent(process.env.FIREBASE_DB_SECRET), headers: {} };
    }
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
        const token = await serviceAccountToken(sa);
        return { query: '', headers: { Authorization: 'Bearer ' + token } };
    }
    throw new Error('no database credential: set FIREBASE_DB_SECRET or FIREBASE_SERVICE_ACCOUNT_JSON');
}

export async function read(path) {
    const auth = await authQuery();
    const url = DB_URL + '/' + path.replace(/^\/+/, '') + '.json' + (auth.query ? '?' + auth.query : '');
    const res = await fetch(url, { headers: auth.headers });
    if (!res.ok) throw new Error('read ' + path + ' failed: ' + res.status);
    return await res.json();
}

export async function write(path, value, method = 'PUT') {
    const auth = await authQuery();
    const url = DB_URL + '/' + path.replace(/^\/+/, '') + '.json' + (auth.query ? '?' + auth.query : '');
    const res = await fetch(url, {
        method,
        headers: Object.assign({ 'Content-Type': 'application/json' }, auth.headers),
        body: JSON.stringify(value)
    });
    if (!res.ok) throw new Error('write ' + path + ' failed: ' + res.status);
    return await res.json();
}

export async function push(path, value) {
    const auth = await authQuery();
    const url = DB_URL + '/' + path.replace(/^\/+/, '') + '.json' + (auth.query ? '?' + auth.query : '');
    const res = await fetch(url, {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, auth.headers),
        body: JSON.stringify(value)
    });
    if (!res.ok) throw new Error('push ' + path + ' failed: ' + res.status);
    return await res.json();
}

export async function remove(path) {
    const auth = await authQuery();
    const url = DB_URL + '/' + path.replace(/^\/+/, '') + '.json' + (auth.query ? '?' + auth.query : '');
    const res = await fetch(url, { method: 'DELETE', headers: auth.headers });
    if (!res.ok) throw new Error('delete ' + path + ' failed: ' + res.status);
    return true;
}

/* ---------------------------------------------------------------- crypto */

export function keyFromEnv() {
    const raw = process.env.BACKUP_KEY || '';
    if (!raw) throw new Error('BACKUP_KEY is not set: the snapshot is encrypted with it and cannot be restored without it');
    const key = Buffer.from(raw, 'base64');
    if (key.length !== 32) throw new Error('BACKUP_KEY must be 32 bytes, base64 encoded');
    return key;
}

export function encrypt(plaintext, key, aad) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(String(aad)));
    const data = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    return JSON.stringify({
        v: 1,
        alg: 'aes-256-gcm',
        aad: String(aad),
        iv: iv.toString('base64'),
        tag: cipher.getAuthTag().toString('base64'),
        data: data.toString('base64')
    });
}

export function decrypt(blob, key) {
    const box = typeof blob === 'string' ? JSON.parse(blob) : blob;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(box.iv, 'base64'));
    decipher.setAAD(Buffer.from(String(box.aad)));
    decipher.setAuthTag(Buffer.from(box.tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(box.data, 'base64')), decipher.final()]);
}

export function digest(value) {
    return crypto.createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
}

export function today(offsetDays = 0) {
    const d = new Date(Date.now() + offsetDays * 86400000);
    return d.toISOString().slice(0, 10);
}

/* Which audit day nodes may be deleted. root is { yyyymmdd: {...} } and the
   cutoff is an ISO day, so both sides are compared in the same shape - the
   first version of this compared '2026-12-25' with '20260628', and because
   '-' sorts below '0' every day of the current year looked expired. It also
   refuses to touch today or any later day: this deletes data, so it errs on
   the side of keeping it. */
export function dayKeysOlderThan(root, cutoffIso) {
    const nowIso = today();
    return Object.keys(root || {}).filter((day) => {
        if (!/^\d{8}$/.test(day)) return false;
        const iso = day.slice(0, 4) + '-' + day.slice(4, 6) + '-' + day.slice(6, 8);
        return iso < cutoffIso && iso < nowIso;
    });
}
