#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   One encrypted snapshot of every vault, taken off the live database.

   The snapshot holds users/ and admin_recovery/ - the couple's own record and
   the name-to-vault map that makes a restore possible. It is encrypted with
   AES-256-GCM under BACKUP_KEY before it leaves this process, so the file can
   sit in an artifact on a public repository without showing anyone a single
   photo link, note or name.

   Run:  node tools/vault-backup/backup.mjs
   Env:  BACKUP_KEY (32 bytes, base64)  +  FIREBASE_DB_SECRET or
         FIREBASE_SERVICE_ACCOUNT_JSON
   --------------------------------------------------------------------------- */
import fs from 'node:fs';
import path from 'node:path';
import { read, remove, encrypt, keyFromEnv, digest, today } from './lib.mjs';

const OUT_DIR = process.env.BACKUP_OUT || 'backups';
const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 90);
const AUDIT_DAYS = Number(process.env.BACKUP_AUDIT_DAYS || 180);
const AUDIT_ROOT = 'safety_audit';

function log(...args) { console.log('[vault-backup]', ...args); }

function dayKeysOlderThan(root, cutoff) {
    /* root is { day: {id: {...}} } and the days are yyyymmdd. Only a key that
       is exactly a day is ever pruned: anything else under a vault's audit
       node is not ours to delete. */
    return Object.keys(root || {}).filter((day) => {
        if (!/^\d{8}$/.test(day)) return false;
        const iso = day.slice(0, 4) + '-' + day.slice(4, 6) + '-' + day.slice(6, 8);
        return iso < cutoff;
    });
}

async function main() {
    const date = today();
    const key = keyFromEnv();

    log('reading the database');
    const [users, recovery] = await Promise.all([
        read('users'),
        read('admin_recovery')
    ]);

    const folders = Object.keys(users || {});
    if (!folders.length) {
        log('no vaults read - refusing to write an empty snapshot over a good one');
        process.exitCode = 2;
        return;
    }

    const payload = JSON.stringify({
        v: 1,
        takenAt: new Date().toISOString(),
        database: 'zekra-9454',
        users,
        admin_recovery: recovery || {}
    });

    const dir = path.join(OUT_DIR, date);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'snapshot.enc'), encrypt(payload, key, date));

    /* The manifest is safe to read by anyone: hashed ids, sizes and counts,
       never a name, a link or a line of what a couple wrote. */
    const manifest = {
        date,
        takenAt: new Date().toISOString(),
        vaults: folders.length,
        plainBytes: Buffer.byteLength(payload),
        encryptedBytes: fs.statSync(path.join(dir, 'snapshot.enc')).size,
        vaultsHashed: folders.map((f) => ({
            id: digest('vault:' + f).slice(0, 16),
            keys: Object.keys((users[f] && users[f].data) || {}).length,
            bytes: Buffer.byteLength(JSON.stringify(users[f] || {}))
        }))
    };
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    log('snapshot written:', date, '| vaults:', manifest.vaults, '| plain:', manifest.plainBytes, 'B | encrypted:', manifest.encryptedBytes, 'B');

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
    const auditCutoff = today(-AUDIT_DAYS).replace(/-/g, '');
    let pruned = 0;
    for (const folder of folders) {
        let days = null;
        try { days = await read(AUDIT_ROOT + '/' + folder); } catch (e) { days = null; }
        for (const day of dayKeysOlderThan(days, auditCutoff)) {
            await remove(AUDIT_ROOT + '/' + folder + '/' + day);
            log('pruned audit day', day, 'for', folder);
            pruned++;
        }
    }
    if (pruned) log('pruned', pruned, 'old audit day(s)');
}

main().catch((err) => {
    console.error('[vault-backup] failed:', err && err.message);
    process.exit(1);
});
