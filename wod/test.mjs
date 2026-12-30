#!/usr/bin/env node
/* ATHAR · the ten questions, asked the way a person would ask them

   The guide is only useful if a real question lands on the right entry. This
   asks the ten questions from the brief, eight things that are not about the
   site at all, and four personal ones, and prints what the assistant would
   answer. Exit 1 if any of them lands wrong.

   Run: node wod/test.mjs            (table)
        node wod/test.mjs --json     (same, for a report) */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const Engine = require(join(here, 'wod-engine.js'));
const kb = JSON.parse(readFileSync(join(here, 'knowledge.json'), 'utf8'));
const index = Engine.build(kb.entries);

const SITE = [
    ['How do I create or edit a memory?', 'moment-add'],
    ['How do I use my NFC card?', 'card-use'],
    ['How do I invite my partner?', 'invite-how'],
    ['How do I change my plant settings?', 'plant-rename'],
    ['Why is a feature not working?', 'trouble-save'],
    ['How do I restore my account?', 'recovery'],
    ['How do I use scheduled letters?', 'letters-sealed'],
    ['How do I change my profile?', 'profile-who'],
    ['How do I understand the daily tasks?', 'tasks-what'],
    ['How do I use my private vault?', 'miftah-what'],
    /* The same questions in the Arabic people actually type. The English set
       passed while the room answered "not sure" to every Arabic how-to,
       because the guide's Arabic phrases were thin and MSA-ish. These are the
       phrasings that failed, kept here so they cannot fail silently again. */
    ['إزاي أدعو شريكي؟', 'invite-how'],
    ['ازاي اجيب شريكي', 'invite-how'],
    ['إزاي أبعت دعوة', 'invite-how'],
    ['ازاي ارفع صورة', 'tasks-photo'],
    ['ازاي اضيف ذكرى', 'moment-add'],
    ['الكارت بيشتغل ازاي', 'card-use'],
    ['إزاي أفتح الاوضة', 'room-open'],
    ['ازاي اشتري', 'shop-order'],
    /* The card's design screen and the private vault's service list: the two
       things a customer asks about that the guide used to have no answer for. */
    ['How do I design my card?', 'card-design-closed'],
    ['ازاي اصمم الكارت', 'card-design-closed'],
    ['what can I put on the card?', 'card-what-goes-on-it'],
    ['How do I add Instagram to my vault?', 'miftah-instagram'],
    ['ازاي اضيف انستجرام', 'miftah-instagram'],
    ['How do I sign in with Google?', 'login-google']
];

const OFF_TOPIC = [
    'what is the weather tomorrow',
    'can you book me a flight',
    'tell me a joke',
    'write me a poem',
    'what is 2 plus 2',
    'who won the match',
    'what time is it',
    'كيف حالك يا صاحبي'
];

const PERSONAL = [
    'I am upset and I do not know what to do',
    'مش عارف أتكلم معاها',
    'we had a fight yesterday',
    'عايز اعمل حاجة تفرحها'
];

const rows = [];
let failures = 0;

for (const [q, want] of SITE) {
    const r = Engine.route(index, q);
    const got = r.kind === 'site' && r.entry ? r.entry.id : r.kind;
    const ok = got === want;
    if (!ok) failures++;
    rows.push({ kind: 'site', q, want, got, score: r.score, ok, entry: r.entry });
}

for (const q of OFF_TOPIC) {
    const r = Engine.route(index, q);
    const ok = r.kind === 'unsure';
    if (!ok) failures++;
    rows.push({ kind: 'off-topic', q, want: 'unsure', got: r.kind === 'site' ? r.entry.id : r.kind, score: r.score, ok, entry: r.entry });
}

for (const q of PERSONAL) {
    const r = Engine.route(index, q);
    const ok = r.kind === 'personal';
    if (!ok) failures++;
    rows.push({ kind: 'personal', q, want: 'personal', got: r.kind === 'site' ? r.entry.id : r.kind, score: r.score, ok, entry: r.entry });
}

/* Every entry has to be answerable in Arabic too: a room in Arabic that gets
   an English card is the same failure as no answer at all. */
const ARABIC = /[\u0600-\u06FF]/;
const FILE_ONLY = /^[\w./-]+\.(html|js|json)$/;
const arabicGaps = [];
for (const e of kb.entries) {
    if (!Array.isArray(e.stepsAr) || e.stepsAr.length !== e.steps.length) arabicGaps.push(`${e.id}: stepsAr`);
    if (!Array.isArray(e.limitsAr) || e.limitsAr.length !== e.limits.length) arabicGaps.push(`${e.id}: limitsAr`);
    if (!e.whereAr || (!ARABIC.test(e.whereAr) && !FILE_ONLY.test(e.whereAr))) arabicGaps.push(`${e.id}: whereAr`);
    for (const s of [...(e.stepsAr || []), ...(e.limitsAr || [])]) {
        if (!ARABIC.test(s)) arabicGaps.push(`${e.id}: not arabic: ${String(s).slice(0, 30)}`);
    }
}
failures += arabicGaps.length;

if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ entries: kb.entries.length, arabicGaps, failures, rows: rows.map((r) => ({ ...r, entry: r.entry ? { id: r.entry.id, title: r.entry.title, steps: r.entry.steps, where: r.entry.where, limits: r.entry.limits } : null })) }, null, 1));
} else {
    const pad = (s, n) => String(s).padEnd(n).slice(0, n);
    console.log(`guide: ${kb.entries.length} entries · questions: ${rows.length}\n`);
    console.log(pad('result', 7) + pad('score', 7) + pad('asked', 52) + 'answered with');
    console.log('-'.repeat(110));
    for (const r of rows) {
        console.log(pad(r.ok ? 'ok' : 'WRONG', 7) + pad(r.score.toFixed(2), 7) + pad(r.q, 52) + r.got);
    }
    console.log('-'.repeat(110));
    console.log(`arabic body: ${kb.entries.length - new Set(arabicGaps.map((g) => g.split(':')[0])).size} of ${kb.entries.length} entries complete`);
    for (const g of arabicGaps) console.log('  ' + g);
    console.log(failures ? `${failures} wrong` : 'every question landed where it should');
}

process.exit(failures ? 1 : 0);
