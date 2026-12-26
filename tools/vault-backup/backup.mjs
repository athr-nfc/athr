#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   One encrypted snapshot of every vault, taken off the live database.

   What it holds: the couple's own record (users/), the name-to-vault map that
   makes a restore possible (admin_recovery/), and the four private plant nodes
   that live outside users/ and therefore were in no snapshot until now:
   Know Me answers (knowme/), the Question of the Day (dq/), the plant's
   per-person flags (plant_meta/) and the Together block (together/).

   Why those four: they are the only place a couple writes something the room
   itself does not hold. A vault could be restored whole from users/ and still
   come back with every private answer gone. Photos and songs are links, not
   bytes, so nothing here carries media.

   It is encrypted with AES-256-GCM under BACKUP_KEY before it leaves this
   process, so the file can sit in an artifact on a public repository without
   showing anyone a photo link, a note, a name or an answer.

   Run:  node tools/vault-backup/backup.mjs
   Env:  BACKUP_KEY (32 bytes, base64)  +  FIREBASE_DB_SECRET or
         FIREBASE_SERVICE_ACCOUNT_JSON
   --------------------------------------------------------------------------- */
import fs from 'node:fs';
import path from 'node:path';
import { read, remove, encrypt, keyFromEnv, digest, today, dayKeysOlderThan } from './lib.mjs';

const OUT_DIR = process.env.BACKUP_OUT || 'backups';
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 90);
const AUDIT_DAYS = Number(process.env.BACKUP_AUDIT_DAYS || 180);
const AUDIT_ROOT = 'safety_audit';

/* Every root the snapshot is made of. users/ must hold something or the run is
   refused; the rest may be empty on a young database. If any read fails the
   whole run fails before a file is written - a snapshot that quietly lost one
   of these is worse than no snapshot, because it would be restored from. */
const ROOTS = [
    { key: 'users', path: 'users', mustHaveContent: true },
    { key: 'admin_recovery', path: 'admin_recovery' },
    { key: 'knowme', path: 'knowme' },
    { key: 'dq', path: 'dq' },
    { key: 'plant_meta', path: 'plant_meta' },
    { key: 'together', path: 'together' }
];

function log(...args) { console.log('[vault-backup]', ...args); }

/* Size of one root as the database returned it, for the manifest. Never a
   name, a key or a value: a number, and how many vault folders it covers. */
function measure(node) {
    const bytes = Buffer.byteLength(JSON.stringify(node || {}));
    const vaults = node && typeof node === 'object' ? Object.keys(node).length : 0;
    return { vaults, bytes };
}

async function main() {
    const date = today();
    const key = keyFromEnv();

    log('reading the database');
    const values = await Promise.all(ROOTS.map((root) => read(root.path)));

    const snapshot = {};
    ROOTS.forEach((root, i) => { snapshot[root.key] = values[i] || {}; });

    for (const root of ROOTS) {
        const node = snapshot[root.key];
        const empty = !node || typeof node !== 'object' || !Object.keys(node).length;
        if (empty && root.mustHaveContent) {
            log('no vaults read - refusing to write an empty snapshot over a good one');
            process.exitCode = 2;
            return;
        }
        if (empty) log('note: ' + root.path + '/ is empty on this database');
    }

    const folders = Object.keys(snapshot.users || {});

    const payload = JSON.stringify(Object.assign({
        v: 2,
        takenAt: new Date().toISOString(),
        database: 'zekra-9454'
    }, snapshot));

    const dir = path.join(OUT_DIR, date);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'snapshot.enc'), encrypt(payload, key, date));

    /* The manifest is safe to read by anyone: hashed ids, sizes and counts,
       never a name, a link or a line of what a couple wrote. */
    const roots = {};
    for (const root of ROOTS) {
        roots[root.key] = measure(snapshot[root.key]);
    }

    const manifest = {
        date,
        takenAt: new Date().toISOString(),
        version: 2,
        vaults: folders.length,
        plainBytes: Buffer.byteLength(payload),
        encryptedBytes: fs.statSync(path.join(dir, 'snapshot.enc')).size,
        roots,
        vaultsHashed: folders.map((f) => ({
            id: digest('vault:' + f).slice(0, 16),
            keys: Object.keys((snapshot.users[f] && snapshot.users[f].data) || {}).length,
            bytes: Buffer.byteLength(JSON.stringify(snapshot.users[f] || {}))
        }))
    };
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    log('snapshot written:', date, '| vaults:', manifest.vaults, '| plain:', manifest.plainBytes, 'B | encrypted:', manifest.encryptedBytes, 'B');
    log('by root:', ROOTS.map((r) => r.key + ' ' + roots[r.key].bytes + 'B').join(' | '));

    /* Retention on this machine. The workflow keeps its own artifacts for 90
       days; this only stops a self-hosted runner filling its disk. */
    const cutoff = today(-KEEP_DAYS);
    for (const entry of fs.readdirSync(OUT_DIR)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(entry) && entry < cutoff) {
            fs.rmSync(path.join(OUT_DIR, entry), { recursive: true, force: true });
            log('pruned local snapshot', entry);
        }
    }

    /* The audit trail is kept for a useful window and then let go. Days are
       whole nodes, so a prune never leaves half a day behind. */
    const auditCutoff = today(-AUDIT_DAYS);
    let pruned = 0;
    for (const folder of folders) {
        let days = null;
        try { days = await read(AUDIT_ROOT + '/' + folder); } catch (e) { days = null; }
        for (const day of dayKeysOlderThan(days, auditCutoff)) {
            await remove(AUDIT_ROOT + '/' + folder + '/' + day);
            /* the folder name is the vault's name; the log is public, so
               print the same hash the manifest uses */
            log('pruned audit day', day, 'for', digest('vault:' + folder).slice(0, 16));
            pruned++;
        }
    }
    if (pruned) log('pruned', pruned, 'old audit day(s)');
}

main().catch((err) => {
    console.error('[vault-backup] failed:', err && err.message);
    process.exit(1);
});
