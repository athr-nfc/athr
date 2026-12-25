/* The restore path, exercised for real against a local database instead of the
   live one: decrypt the snapshot, decide what is gone, write it back, read it
   back, and run again to prove the second run has nothing left to do.

   Run: node --test tools/vault-backup/restore.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { encrypt } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RESTORE = path.join(HERE, 'restore.mjs');

/* ------------------------------------------------------------------ a database

   Just enough of the Realtime Database REST shape for this job: nested JSON at
   a path, GET / PUT / PATCH / POST / DELETE, and nothing else. */
function startDatabase(initial) {
    const store = JSON.parse(JSON.stringify(initial));
    const keys = (pathname) => pathname
        .replace(/^\/+/, '').replace(/\.json$/, '')
        .split('/').filter(Boolean).map(decodeURIComponent);
    const at = (segs) => segs.reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), store);
    const put = (segs, value) => {
        if (!segs.length) return value;
        let node = store;
        for (const k of segs.slice(0, -1)) {
            if (!node[k] || typeof node[k] !== 'object') node[k] = {};
            node = node[k];
        }
        node[segs[segs.length - 1]] = value;
        return value;
    };
    let seq = 0;

    const server = http.createServer((req, res) => {
        const url = new URL(req.url, 'http://127.0.0.1');
        const segs = keys(url.pathname);
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
            const send = (value) => {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(value === undefined ? null : value));
            };
            let parsed = null;
            if (body) { try { parsed = JSON.parse(body); } catch (e) { parsed = null; } }

            if (req.method === 'GET') return send(at(segs));
            if (req.method === 'PUT') return send(put(segs, parsed));
            if (req.method === 'PATCH') {
                const node = at(segs);
                const next = Object.assign({}, node && typeof node === 'object' ? node : {}, parsed);
                return send(put(segs, next));
            }
            if (req.method === 'POST') {
                const node = at(segs);
                const next = node && typeof node === 'object' ? node : {};
                const key = 'k' + (++seq);
                next[key] = parsed;
                put(segs, next);
                return send({ name: key });
            }
            if (req.method === 'DELETE') { put(segs, null); return send(null); }
            res.writeHead(405); res.end();
        });
    });

    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => {
            resolve({
                url: 'http://127.0.0.1:' + server.address().port,
                snapshot: () => JSON.parse(JSON.stringify(store)),
                close: () => new Promise((done) => server.close(done))
            });
        });
    });
}

/* ---------------------------------------------------------------- the fixture

   A vault called "instinct test" - the real one has a space in its name, so the
   encoding gets exercised too. The snapshot holds six fields; the live copy has
   lost two of them (one gone, one emptied), holds one that changed since, and
   one that still matches. */
const VAULT = 'instinct test';
const DATE = '2026-12-25';
const KEY = Buffer.alloc(32, 7).toString('base64');   /* any 32 bytes: it is a test key */

const SNAPSHOT_VAULT = {
    data: {
        title: 'Our room',
        story: 'the first night',
        g: ['photo-a.jpg', 'photo-b.jpg'],
        s: 'our song',
        w: 'wallpaper.jpg',
        n: 'a note we wrote'
    },
    settings: { theme: 'rose' },
    lastSeen: 1
};

const LIVE = {
  users: {
    'instinct test': {
        data: {
            title: 'Our room, renamed since',   /* differs on purpose: must be left alone */
            story: 'the first night',            /* still identical */
            s: '',                               /* emptied: must come back */
            w: 'wallpaper.jpg'
            /* g and n missing entirely: must come back */
        },
        settings: { theme: 'rose' },
        lastSeen: 1
    },
    'someone else': { data: { title: 'not ours' }, settings: {}, lastSeen: 2 }
  }
};

function writeSnapshot(dir) {
    const payload = JSON.stringify({
        v: 1,
        takenAt: '2026-12-25T01:45:48.573Z',
        database: 'mock',
        users: { [VAULT]: SNAPSHOT_VAULT, 'someone else': { data: { title: 'not ours' }, settings: {}, lastSeen: 2 } },
        admin_recovery: {}
    });
    fs.mkdirSync(path.join(dir, DATE), { recursive: true });
    fs.writeFileSync(path.join(dir, DATE, 'snapshot.enc'), encrypt(payload, Buffer.from(KEY, 'base64'), DATE));
}

function runRestore(dir, dbUrl, extra = []) {
    return new Promise((resolve) => {
        const child = spawn(process.execPath, [RESTORE, '--vault', VAULT, '--date', DATE, '--dir', dir, ...extra], {
            env: Object.assign({}, process.env, {
                FIREBASE_DB_URL: dbUrl,
                FIREBASE_DB_SECRET: 'test-secret',
                BACKUP_KEY: KEY
            })
        });
        let out = '';
        child.stdout.on('data', (c) => { out += c; });
        child.stderr.on('data', (c) => { out += c; });
        child.on('close', (code) => {
            if (process.env.RESTORE_TEST_VERBOSE) console.log('--- restore.mjs ' + extra.join(' ') + ' (exit ' + code + ') ---\n' + out.trim() + '\n');
            resolve({ code, out });
        });
    });
}

test('restore puts back what was lost, leaves what changed, and has nothing to do the second time', async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'restore-test-'));
    writeSnapshot(dir);
    const db = await startDatabase(LIVE);
    t.after(() => db.close());

    /* ---- first run: report, then write */
    const dry = await runRestore(dir, db.url);
    assert.equal(dry.code, 0, dry.out);
    assert.match(dry.out, /report only\. Nothing was written/);
    assert.match(dry.out, /missing    : 2/);
    assert.match(dry.out, /emptied    : 1/);
    assert.match(dry.out, /differing  : 1/);
    assert.deepEqual(db.snapshot().users['instinct test'].data, LIVE.users['instinct test'].data,
        'a report must not write anything');

    const first = await runRestore(dir, db.url, ['--apply']);
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /restored 3 field\(s\)/);

    const after = db.snapshot();
    assert.deepEqual(after.users['instinct test'].data, {
        title: 'Our room, renamed since',   /* the changed field is left alone */
        story: 'the first night',
        s: 'our song',                       /* emptied field restored */
        w: 'wallpaper.jpg',
        g: ['photo-a.jpg', 'photo-b.jpg'],   /* missing field restored */
        n: 'a note we wrote'                 /* missing field restored */
    }, 'the three lost fields come back and the changed one is not overwritten');

    assert.deepEqual(after.users['someone else'], LIVE.users['someone else'], 'another vault is never touched');

    const audit = after.safety_audit && after.safety_audit[VAULT];
    assert.ok(audit, 'the restore is recorded in the audit trail');
    const day = Object.keys(audit)[0];
    const entry = Object.values(audit[day])[0];
    assert.equal(entry.a, 'restore');
    assert.equal(entry.r, 'restored from ' + DATE);
    assert.equal(entry.n, 3);

    /* ---- second run: nothing left to do, and nothing written */
    const before = JSON.stringify(db.snapshot());
    const second = await runRestore(dir, db.url, ['--apply']);
    assert.equal(second.code, 0, second.out);
    assert.match(second.out, /nothing to restore/);
    assert.equal(JSON.stringify(db.snapshot()), before, 'the second run changes nothing');
});
