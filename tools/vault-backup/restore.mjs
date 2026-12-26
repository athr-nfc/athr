#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Put one vault back, from one chosen day, without touching anything else.

   Default is a report: which fields the snapshot has that the live vault is
   missing or has empty, and which fields differ. Nothing is written and no
   value is ever printed - only field names, counts and sizes, because this
   runs where logs can be read.

   Two kinds of thing can come back, and they are treated differently on
   purpose:

   1. The room (users/<vault>/data) - the fields a couple sees. Restored when
      they are gone or emptied, left alone when they still hold something.

   2. The private nodes (knowme/, dq/, together/) - the answers a couple wrote
      that the room does not hold. Only a WHOLE node that has disappeared comes
      back. A single answer that is missing is reported and left alone: a
      missing answer is far more likely to be something someone deleted on
      purpose than a bug, and a backup must never put words back in a person's
      mouth.

   plant_meta/ is snapshotted and never restored. It is not content: it holds
   the "ready to talk" flag and today's suggestion id. Restoring a three-day-old
   "ready" would tell a couple they had agreed to talk when they had not.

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

const SIDES = ['A', 'B'];
const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
const count = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);

/* One planned write: where it goes, what it is, how many entries it carries. */
function plan(path, label, value, entries) {
    return { path, label, value, entries };
}

/* ---------------------------------------------------------------- private

   The four roots the snapshot gained. Everything here is decided per node,
   and the only thing that is ever written is a node that is entirely gone. */
async function privateWork(snapshot) {
    const lost = [];      // whole nodes that disappeared - restorable
    const gaps = [];      // individual pieces missing - reported, never written
    const held = [];      // present in the snapshot and deliberately not restored

    const savedKnowme = (snapshot.knowme || {})[vault] || null;
    const savedDq = (snapshot.dq || {})[vault] || null;
    const savedTogether = (snapshot.together || {})[vault] || null;
    const savedPlantMeta = (snapshot.plant_meta || {})[vault] || null;

    if (savedKnowme) {
        const liveKnowme = (await read('knowme/' + encodeURIComponent(vault))) || {};
        for (const side of SIDES) {
            const savedAnswers = (savedKnowme[side] || {}).answers || {};
            const liveAnswers = (liveKnowme[side] || {}).answers || {};
            if (!count(savedAnswers)) continue;
            if (!count(liveAnswers)) {
                lost.push(plan('knowme/' + vault + '/' + side + '/answers',
                    'Know Me answers, side ' + side, savedAnswers, count(savedAnswers)));
            } else {
                const missing = Object.keys(savedAnswers).filter((q) => !Object.prototype.hasOwnProperty.call(liveAnswers, q));
                if (missing.length) {
                    gaps.push('knowme/' + side + '/answers: ' + missing.length + ' of ' + count(savedAnswers) + ' answer(s) missing');
                }
            }
            /* conflict log, wall, memory and counts are the plant's own working
               record, not something a person wrote; they are not restored. */
            const others = Object.keys(savedKnowme[side] || {}).filter((k) => k !== 'answers');
            if (others.length) held.push('knowme/' + side + ': ' + others.join(', '));
        }
    }

    if (savedDq) {
        const liveDq = (await read('dq/' + encodeURIComponent(vault))) || {};
        for (const day of Object.keys(savedDq).filter(isDay)) {
            for (const side of SIDES) {
                const saved = (savedDq[day] || {})[side];
                if (EMPTY(saved)) continue;
                const live = ((liveDq[day] || {})[side]);
                if (EMPTY(live)) {
                    lost.push(plan('dq/' + vault + '/' + day + '/' + side,
                        'Question of the Day answer, ' + day + ', side ' + side, saved, 1));
                } else if (JSON.stringify(live) !== JSON.stringify(saved)) {
                    gaps.push('dq/' + day + '/' + side + ': the live answer differs from the snapshot (left alone)');
                }
            }
        }
    }

    if (savedTogether) {
        const liveTogether = (await read('together/' + encodeURIComponent(vault))) || {};
        const savedCustom = savedTogether.custom || {};
        const liveCustom = liveTogether.custom || {};
        if (count(savedCustom) && !count(liveCustom)) {
            lost.push(plan('together/' + vault + '/custom',
                'Together: the questions they wrote themselves', savedCustom, count(savedCustom)));
        } else if (count(savedCustom)) {
            const missing = Object.keys(savedCustom).filter((k) => !Object.prototype.hasOwnProperty.call(liveCustom, k));
            if (missing.length) gaps.push('together/custom: ' + missing.length + ' of ' + count(savedCustom) + ' custom question(s) missing');
        }
        const rest = Object.keys(savedTogether).filter((k) => k !== 'custom');
        if (rest.length) held.push('together: ' + rest.join(', ') + ' (the day, the deck, points, history and rounds are rebuilt by the room)');
    }

    if (savedPlantMeta) {
        const livePlantMeta = (await read('plant_meta/' + encodeURIComponent(vault))) || {};
        const gone = SIDES.filter((s) => !EMPTY(savedPlantMeta[s]) && EMPTY(livePlantMeta[s]));
        if (gone.length) {
            held.push('plant_meta/' + gone.join(',') + ' (present in the snapshot, not restored: a stale "ready to talk" would be a false signal)');
        }
    }

    return { lost, gaps, held };
}

/* ---------------------------------------------------------------- restore */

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

    const priv = await privateWork(snapshot);

    console.log('vault      :', vault);
    console.log('snapshot   :', date, '(' + snapshot.takenAt + ')');
    console.log('missing    :', missing.length, missing.slice(0, 30).join(', '));
    console.log('emptied    :', emptied.length, emptied.slice(0, 30).join(', '));
    console.log('differing  :', differing.length, differing.slice(0, 30).join(', '), differing.length > 30 ? '…' : '');
    console.log('other parts:', Object.keys(saved).filter((k) => k !== 'data').join(', '));

    /* The private half. Counts and paths only - never an answer, never a word. */
    console.log('private    :', priv.lost.length, 'whole node(s) gone,', priv.gaps.length, 'partial gap(s)');
    for (const item of priv.lost) console.log('  gone     :', item.label, '(' + item.entries + ')');
    for (const gap of priv.gaps) console.log('  gap      :', gap);
    for (const note of priv.held) console.log('  kept     :', note);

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

    let written = 0;
    if (Object.keys(patch).length) {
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
        written += Object.keys(patch).length;
        console.log('\nrestored', Object.keys(patch).length, 'field(s):', Object.keys(patch).join(', '));
    }

    /* Whole private nodes that disappeared. Each one is written where the
       snapshot says it was, and each one leaves its own audit line. */
    for (const item of priv.lost) {
        await write(item.path.split('/').map(encodeURIComponent).join('/'), item.value);
        await push('safety_audit/' + vault + '/' + today().replace(/-/g, ''), {
            a: 'restore',
            p: item.path,
            k: [item.label],
            n: item.entries,
            r: 'restored from ' + date,
            t: Date.now(),
            who: 'vault-backup/restore'
        }).catch(() => { });
        written += 1;
        console.log('restored private node:', item.label, '(' + item.entries + ')');
    }

    if (!written) {
        console.log('\nnothing to restore: the live vault already holds every field in the snapshot.');
        return;
    }
    if (written) {
        console.log('The restore itself is in the audit trail for', vault + '.');
    }
}

main().catch((err) => {
    console.error('[vault-restore] failed:', err && err.message);
    process.exit(1);
});
