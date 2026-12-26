/* The private plant nodes, end to end against a copy instead of the live
   database: take a real snapshot of users/, admin_recovery/, knowme/, dq/,
   plant_meta/ and together/; prove the manifest still gives nothing away;
   then damage the copy the way a bad write would and prove what comes back
   and what deliberately does not.

   Run: node --test tools/vault-backup/private-nodes.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decrypt, encrypt } from './lib.mjs';
import { startDatabase } from './mock-db.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BACKUP = path.join(HERE, 'backup.mjs');
const RESTORE = path.join(HERE, 'restore.mjs');

const VAULT = 'instinct test';
const OTHER = 'someone else';
/* The backup names its folder after the day it ran, so the test uses today. */
const DATE = new Date().toISOString().slice(0, 10);
const KEY = Buffer.alloc(32, 9).toString('base64');   /* any 32 bytes: a test key */

/* A database with the shape the live one has: a room, the private answers
   beside it, one day of the Question of the Day, the plant's flags and the
   Together block. Two vaults, so "never touch another vault" can be proved. */
const DB = {
    users: {
        [VAULT]: {
            data: { title: 'Our room', story: 'the first night', g: ['a.jpg'] },
            settings: { theme: 'rose' },
            lastSeen: 1
        },
        [OTHER]: { data: { title: 'not ours' }, settings: {}, lastSeen: 2 }
    },
    admin_recovery: {
        partner_lookup: { yossif: { folder: VAULT, side: 'A' } }
    },
    knowme: {
        [VAULT]: {
            A: {
                answers: {
                    'self-1': { t: 'one', v: 'I talk first', at: 1 },
                    'self-2': { t: 'scale', v: 4, at: 2 }
                },
                counts: { daily: 2 },
                wall: { i: 2, ready: true, at: 3 }
            },
            B: {
                answers: {
                    'self-1': { t: 'one', v: 'I go quiet', at: 4 },
                    'self-2': { t: 'scale', v: 2, at: 5 }
                },
                counts: { daily: 2 }
            }
        },
        [OTHER]: { A: { answers: { 'self-1': { t: 'one', v: 'theirs', at: 1 } } } }
    },
    dq: {
        [VAULT]: {
            '2026-12-24': { A: { t: 'the first answer', at: 1 }, B: { t: 'the second answer', at: 2 } },
            '2026-12-25': { A: { t: 'today', at: 3 } }
        },
        [OTHER]: { '2026-12-24': { A: { t: 'theirs', at: 1 } } }
    },
    plant_meta: {
        [VAULT]: {
            A: { ready: true, at: 5 },
            B: { ready: false, at: 6, gift: { id: 'words-1', day: '2026-12-25' } }
        }
    },
    together: {
        [VAULT]: {
            custom: { c1: { t: 'Question', ar: 'سؤال من عندنا', at: 7 } },
            points: { A: 3, B: 4 },
            day: { '2026-12-25': { set: { challenge: 'x' } } }
        }
    }
};

function runScript(script, env, extra = []) {
    return new Promise((resolve) => {
        const child = spawn(process.execPath, [script, ...extra], {
            env: Object.assign({}, process.env, env)
        });
        let out = '';
        child.stdout.on('data', (c) => { out += c; });
        child.stderr.on('data', (c) => { out += c; });
        child.on('close', (code) => {
            if (process.env.RESTORE_TEST_VERBOSE) console.log('--- ' + path.basename(script) + ' ' + extra.join(' ') + ' (exit ' + code + ') ---\n' + out.trim() + '\n');
            resolve({ code, out });
        });
    });
}

test('the snapshot carries the private nodes, and the manifest still gives nothing away', async (t) => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-private-'));
    const db = await startDatabase(DB);
    t.after(() => db.close());

    const env = {
        FIREBASE_DB_URL: db.url,
        FIREBASE_DB_SECRET: 'test-secret',
        BACKUP_KEY: KEY,
        BACKUP_OUT: outDir
    };

    const run = await runScript(BACKUP, env);
    assert.equal(run.code, 0, run.out);
    assert.match(run.out, /snapshot written/);

    const dir = path.join(outDir, DATE);
    assert.ok(fs.existsSync(path.join(dir, 'snapshot.enc')), 'the encrypted snapshot is written');
    assert.ok(fs.existsSync(path.join(dir, 'manifest.json')), 'the manifest is written');

    /* ---- what is inside, decrypted ---- */
    const snapshot = JSON.parse(decrypt(fs.readFileSync(path.join(dir, 'snapshot.enc'), 'utf8'), Buffer.from(KEY, 'base64')).toString('utf8'));
    assert.equal(snapshot.v, 2);
    for (const root of ['users', 'admin_recovery', 'knowme', 'dq', 'plant_meta', 'together']) {
        assert.ok(snapshot[root] && typeof snapshot[root] === 'object', root + '/ is in the snapshot');
    }
    assert.deepEqual(snapshot.knowme[VAULT].A.answers, DB.knowme[VAULT].A.answers, 'every Know Me answer is in the snapshot');
    assert.deepEqual(snapshot.dq[VAULT], DB.dq[VAULT], 'every Question of the Day answer is in the snapshot');
    assert.deepEqual(snapshot.plant_meta[VAULT], DB.plant_meta[VAULT], 'the plant flags are in the snapshot');
    assert.deepEqual(snapshot.together[VAULT], DB.together[VAULT], 'the Together block is in the snapshot');
    assert.deepEqual(snapshot.users[VAULT], DB.users[VAULT], 'the room is still there, unchanged');

    /* ---- and what is outside it: the manifest is public, so it must not
       carry a vault name, an answer, a question or a note ---- */
    const manifestText = fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8');
    const manifest = JSON.parse(manifestText);
    for (const secret of [VAULT, OTHER, 'the first answer', 'the second answer', 'I go quiet', 'I talk first', 'سؤال', 'the first night']) {
        assert.equal(manifestText.includes(secret), false, 'the manifest must not contain: ' + secret);
    }
    assert.equal(manifest.version, 2);
    assert.equal(manifest.vaults, 2);
    assert.deepEqual(Object.keys(manifest.roots).sort(), ['admin_recovery', 'dq', 'knowme', 'plant_meta', 'together', 'users']);
    for (const root of Object.keys(manifest.roots)) {
        assert.ok(manifest.roots[root].bytes > 0, root + ' reports a size');
    }
    assert.equal(manifest.roots.users.vaults, 2);
    assert.equal(manifest.roots.dq.vaults, 2);
    assert.ok(manifest.plainBytes > 0 && manifest.encryptedBytes > 0);
});

test('restore brings back a whole private node that vanished, and refuses to bring back what a person may have deleted', async (t) => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-private-'));
    const db = await startDatabase(DB);
    t.after(() => db.close());

    const env = {
        FIREBASE_DB_URL: db.url,
        FIREBASE_DB_SECRET: 'test-secret',
        BACKUP_KEY: KEY,
        BACKUP_OUT: outDir
    };

    const run = await runScript(BACKUP, env);
    assert.equal(run.code, 0, run.out);

    /* ---- damage the copy the way a bad write would ----
       A: the whole answers node is gone (a loss).
       B: one answer is gone (someone may have deleted it on purpose).
       dq: one side of one day is gone.
       together/custom: the questions they wrote are gone.
       plant_meta/A: gone - and it must stay gone, because it is a live flag. */
    const damaged = db.snapshot();
    delete damaged.knowme[VAULT].A.answers;
    delete damaged.knowme[VAULT].B.answers['self-1'];
    delete damaged.dq[VAULT]['2026-12-24'].B;
    delete damaged.together[VAULT].custom;
    delete damaged.plant_meta[VAULT].A;
    const db2 = await startDatabase(damaged);
    t.after(() => db2.close());

    const env2 = Object.assign({}, env, { FIREBASE_DB_URL: db2.url });

    /* ---- a report writes nothing ---- */
    const before = JSON.stringify(db2.snapshot());
    const dry = await runScript(RESTORE, env2, ['--vault', VAULT, '--date', DATE, '--dir', outDir]);
    assert.equal(dry.code, 0, dry.out);
    assert.match(dry.out, /report only\. Nothing was written/);
    assert.match(dry.out, /private    : 3 whole node\(s\) gone, 1 partial gap\(s\)/);
    assert.match(dry.out, /Know Me answers, side A/);
    assert.match(dry.out, /Question of the Day answer, 2026-12-24, side B/);
    assert.match(dry.out, /the questions they wrote themselves/);
    assert.match(dry.out, /knowme\/B\/answers: 1 of 2 answer\(s\) missing/);
    assert.match(dry.out, /plant_meta\/A .*not restored/);
    assert.equal(JSON.stringify(db2.snapshot()), before, 'a report must not write anything');

    /* ---- apply ---- */
    const first = await runScript(RESTORE, env2, ['--vault', VAULT, '--date', DATE, '--dir', outDir, '--apply']);
    assert.equal(first.code, 0, first.out);

    const after = db2.snapshot();
    assert.deepEqual(after.knowme[VAULT].A.answers, DB.knowme[VAULT].A.answers, 'the whole answers node comes back');
    assert.equal(after.knowme[VAULT].B.answers['self-1'], undefined, 'a single missing answer is never put back');
    assert.deepEqual(after.knowme[VAULT].B.answers['self-2'], DB.knowme[VAULT].B.answers['self-2'], 'the answers that are still there are untouched');
    assert.deepEqual(after.dq[VAULT]['2026-12-24'].B, DB.dq[VAULT]['2026-12-24'].B, 'the missing answer of the day comes back');
    assert.deepEqual(after.dq[VAULT]['2026-12-24'].A, DB.dq[VAULT]['2026-12-24'].A, 'the answer that was still there is untouched');
    assert.deepEqual(after.together[VAULT].custom, DB.together[VAULT].custom, 'their own questions come back');
    assert.equal(after.plant_meta[VAULT].A, undefined, 'the plant flag is never written back');
    assert.deepEqual(after.knowme[VAULT].A.counts, DB.knowme[VAULT].A.counts, 'the plant working record is left as it is');

    /* ---- nothing else moved ---- */
    assert.deepEqual(after.users[VAULT], damaged.users[VAULT], 'the room itself is not rewritten');
    assert.deepEqual(after.users[OTHER], DB.users[OTHER], 'another vault is never touched');
    assert.deepEqual(after.knowme[OTHER], DB.knowme[OTHER], 'another vault\'s private answers are never touched');
    assert.deepEqual(after.dq[OTHER], DB.dq[OTHER], 'another vault\'s answers are never touched');

    /* ---- every write left its own audit line ---- */
    const audit = after.safety_audit && after.safety_audit[VAULT];
    assert.ok(audit, 'the restore is recorded in the audit trail');
    const entries = Object.values(audit)[0];
    const paths = Object.values(entries).map((e) => e.p);
    assert.ok(paths.includes('knowme/' + VAULT + '/A/answers'), 'the Know Me restore is in the audit trail');
    assert.ok(paths.includes('dq/' + VAULT + '/2026-12-24/B'), 'the answer restore is in the audit trail');
    assert.ok(paths.includes('together/' + VAULT + '/custom'), 'the Together restore is in the audit trail');
    assert.equal(paths.some((p) => p.indexOf('plant_meta') === 0), false, 'the plant flag was never written');

    /* ---- second run: nothing left to do ---- */
    const beforeSecond = JSON.stringify(db2.snapshot());
    const second = await runScript(RESTORE, env2, ['--vault', VAULT, '--date', DATE, '--dir', outDir, '--apply']);
    assert.equal(second.code, 0, second.out);
    assert.match(second.out, /nothing to restore/);
    assert.equal(JSON.stringify(db2.snapshot()), beforeSecond, 'the second run changes nothing');
});

test('an older snapshot with no private nodes still restores the room, and says so', async (t) => {
    /* The snapshot taken before this change has users/ and admin_recovery/ only.
       Restore has to keep working on it: that is the file that would be used on
       the day this ships. */
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-old-'));
    const db = await startDatabase({
        users: { [VAULT]: { data: { title: 'live title' }, settings: {}, lastSeen: 1 } },
        admin_recovery: {}
    });
    t.after(() => db.close());

    const old = JSON.stringify({
        v: 1,
        takenAt: '2026-12-20T01:00:00.000Z',
        database: 'mock',
        users: { [VAULT]: { data: { title: 'saved title', story: 'a story' }, settings: {}, lastSeen: 1 } },
        admin_recovery: {}
    });
    fs.mkdirSync(path.join(outDir, '2026-12-20'), { recursive: true });
    fs.writeFileSync(path.join(outDir, '2026-12-20', 'snapshot.enc'), encrypt(old, Buffer.from(KEY, 'base64'), '2026-12-20'));

    const run = await runScript(RESTORE, {
        FIREBASE_DB_URL: db.url,
        FIREBASE_DB_SECRET: 'test-secret',
        BACKUP_KEY: KEY
    }, ['--vault', VAULT, '--date', '2026-12-20', '--dir', outDir, '--apply']);

    assert.equal(run.code, 0, run.out);
    assert.match(run.out, /restored 1 field\(s\): story/);
    assert.match(run.out, /private    : 0 whole node\(s\) gone, 0 partial gap\(s\)/);
    assert.equal(db.snapshot().users[VAULT].data.story, 'a story', 'the old snapshot still restores the room');
    assert.equal(db.snapshot().users[VAULT].data.title, 'live title', 'a field that still holds something is left alone');
});

test('an empty users node still refuses to write a snapshot, even with private data present', async (t) => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-empty-'));
    const db = await startDatabase({
        users: {},
        knowme: { [VAULT]: { A: { answers: { 'self-1': { t: 'one', v: 'x', at: 1 } } } } }
    });
    t.after(() => db.close());

    const run = await runScript(BACKUP, {
        FIREBASE_DB_URL: db.url,
        FIREBASE_DB_SECRET: 'test-secret',
        BACKUP_KEY: KEY,
        BACKUP_OUT: outDir
    });
    assert.equal(run.code, 2, run.out);
    assert.match(run.out, /refusing to write an empty snapshot/);
    assert.equal(fs.existsSync(path.join(outDir, DATE, 'snapshot.enc')), false, 'nothing is written when the vault list is empty');
});
