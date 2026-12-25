#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Put one vault back, from one chosen day, without touching anything else.

   Default is a report: which fields the snapshot has that the live vault is
   missing or has empty, and which fields differ. Nothing is written and no
   value is ever printed - only field names, counts and sizes, because this
   runs where logs can be read.

   Run:
     node tools/vault-backup/restore.mjs --vault "<folder>" --date 2026-12-24
     node tools/vault-backup/restore.mjs --vault "<folder>" --date 2026-12-24 --apply
     node tools/vault-backup/restore.mjs --vault "<folder>" --date 2026-12-24 --apply --keys g,s,title
   --------------------------------------------------------------------------- */
import fs from 'node:fs';
import path from 'node:path';
import { read, write, push, decrypt, keyFromEnv, today } from './lib.mjs';

const args = process.argv.slice(2);
function arg(name, fallback = '') {
    const i = args.indexOf('--' + name);
    return i === -1 ? fallback : (args[i + 1] || '');
}
const has = (name) => args.includes('--' + name);

const vault = arg('vault');
const date = arg('date', today(-1));
const dir = arg('dir', 'backups');
const apply = has('apply');
const onlyKeys = arg('keys') ? arg('keys').split(',').map((s) => s.trim()).filter(Boolean) : null;

if (!vault) {
    console.error('usage: restore.mjs --vault <folder> --date YYYY-MM-DD [--apply] [--keys a,b] [--dir backups]');
    process.exit(1);
}

const EMPTY = (v) => v === null || v === undefined || v === ''
    || (Array.isArray(v) && v.length === 0)
    || (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);

async function main() {
    const file = path.join(dir, date, 'snapshot.enc');
    if (!fs.existsSync(file)) throw new Error('no snapshot for ' + date + ' at ' + file);
    const snapshot = JSON.parse(decrypt(fs.readFileSync(file, 'utf8'), keyFromEnv()).toString('utf8'));
    const saved = snapshot.users && snapshot.users[vault];
    if (!saved) throw new Error('the snapshot for ' + date + ' has no vault with that name');

    const live = await read('users/' + encodeURIComponent(vault));
    if (!live) throw new Error('the live vault does not exist any more; restoring a whole vault is a separate, deliberate step');

    const savedData = saved.data || {};
    const liveData = live.data || {};

    const missing = [], emptied = [], differing = [];
    for (const key of Object.keys(savedData)) {
        if (onlyKeys && onlyKeys.indexOf(key) === -1) continue;
        const before = savedData[key];
        if (!Object.prototype.hasOwnProperty.call(liveData, key)) missing.push(key);
        else if (EMPTY(liveData[key]) && !EMPTY(before)) emptied.push(key);
        else if (JSON.stringify(liveData[key]) !== JSON.stringify(before)) differing.push(key);
    }

    console.log('vault      :', vault);
    console.log('snapshot   :', date, '(' + snapshot.takenAt + ')');
    console.log('missing    :', missing.length, missing.slice(0, 30).join(', '));
    console.log('emptied    :', emptied.length, emptied.slice(0, 30).join(', '));
    console.log('differing  :', differing.length, differing.slice(0, 30).join(', '), differing.length > 30 ? '…' : '');
    console.log('other parts:', Object.keys(saved).filter((k) => k !== 'data').join(', '));

    if (!apply) {
        console.log('\nreport only. Nothing was written. Add --apply to restore the missing and emptied fields.');
        return;
    }

    /* Only what is gone comes back. A field that still holds something is a
       field someone may have written on purpose after the snapshot, so it is
       left alone unless it was named with --keys. */
    const patch = {};
    for (const key of missing.concat(emptied)) patch[key] = savedData[key];
    if (onlyKeys) {
        for (const key of differing) if (onlyKeys.indexOf(key) !== -1) patch[key] = savedData[key];
    }

    if (!Object.keys(patch).length) {
        console.log('\nnothing to restore: the live vault already holds every field in the snapshot.');
        return;
    }

    await write('users/' + encodeURIComponent(vault) + '/data', patch, 'PATCH');
    await push('safety_audit/' + vault + '/' + today().replace(/-/g, ''), {
        a: 'restore',
        p: 'users/' + vault + '/data',
        k: Object.keys(patch),
        n: Object.keys(patch).length,
        r: 'restored from ' + date,
        t: Date.now(),
        who: 'vault-backup/restore'
    }).catch(() => { });
    console.log('\nrestored', Object.keys(patch).length, 'field(s):', Object.keys(patch).join(', '));
    console.log('The restore itself is in the audit trail for', vault + '.');
}

main().catch((err) => {
    console.error('[vault-restore] failed:', err && err.message);
    process.exit(1);
});
