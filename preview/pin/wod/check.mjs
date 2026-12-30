#!/usr/bin/env node
/* ATHAR · the check that keeps the guide honest

   The guide (wod/knowledge.json) describes what the site does. It is only
   worth anything while it still matches the code, so every entry names the
   literal strings its controls leave in the repo, and this script fails when
   one of them is gone.

   What it refuses:
     - an entry that describes a control that no longer exists
     - an entry with no steps, no limits, or no way to check it
     - two entries with the same id
     - a guide that names the plant's character (the room names her, not us)

   Run: node wod/check.mjs
   Exit 0 = the guide still describes this repo. Exit 1 = it does not. */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const kbPath = join(here, 'knowledge.json');

const problems = [];
const notes = [];

function fail(where, message) {
    problems.push(`${where}: ${message}`);
}

if (!existsSync(kbPath)) {
    console.error('wod/check: knowledge.json is missing');
    process.exit(1);
}

let kb;
try {
    kb = JSON.parse(readFileSync(kbPath, 'utf8'));
} catch (err) {
    console.error('wod/check: knowledge.json is not valid JSON —', err.message);
    process.exit(1);
}

const entries = Array.isArray(kb.entries) ? kb.entries : [];
if (!entries.length) fail('knowledge.json', 'has no entries');

const areas = kb.areas || {};
const seen = new Map();
const files = new Map();      /* file -> text, read once */

function textOf(file) {
    if (files.has(file)) return files.get(file);
    const p = join(root, file);
    let text = null;
    if (existsSync(p)) {
        try { text = readFileSync(p, 'utf8'); } catch (err) { text = null; }
    }
    files.set(file, text);
    return text;
}

const BANNED_NAMES = [/\bWOD\b/, /\bWod\b/, /ودّ/, /ود\b/];

for (const entry of entries) {
    const id = entry.id || '(no id)';
    const where = `entry ${id}`;

    if (!entry.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id)) fail(where, 'id must be kebab-case');
    if (seen.has(entry.id)) fail(where, `duplicate id (also in ${seen.get(entry.id)})`);
    seen.set(entry.id, id);

    if (!entry.title) fail(where, 'has no title');
    if (!entry.ar) fail(where, 'has no Arabic line');
    if (!entry.area || !areas[entry.area]) fail(where, `area "${entry.area}" is not in areas`);
    if (!Array.isArray(entry.phrases) || entry.phrases.length < 2) fail(where, 'needs at least two phrases');
    if (!entry.where) fail(where, 'has no "where"');
    if (!Array.isArray(entry.steps) || entry.steps.length < 1) fail(where, 'has no steps');
    if (!Array.isArray(entry.limits) || entry.limits.length < 1) fail(where, 'has no limits (say what it does not do)');

    const blob = [entry.title, entry.ar, entry.where, ...(entry.steps || []), ...(entry.limits || []), ...(entry.phrases || [])].join(' ');
    for (const name of BANNED_NAMES) {
        if (name.test(blob)) fail(where, 'names the plant character; the room names her, the guide must not');
    }

    if (!Array.isArray(entry.checks) || entry.checks.length < 1) {
        fail(where, 'has no checks, so nothing would notice when it goes stale');
    } else {
        for (const check of entry.checks) {
            if (!check.file) { fail(where, 'a check has no file'); continue; }
            if (!Array.isArray(check.has) || !check.has.length) { fail(where, `check on ${check.file} lists nothing to look for`); continue; }
            const text = textOf(check.file);
            if (text == null) { fail(where, `${check.file} does not exist`); continue; }
            for (const needle of check.has) {
                if (!text.includes(needle)) fail(where, `${check.file} no longer contains ${JSON.stringify(needle)}`);
            }
        }
    }

    if (Array.isArray(entry.sources)) {
        for (const s of entry.sources) {
            if (!textOf(s)) fail(where, `source ${s} does not exist`);
        }
    }
}

/* The questions a person actually asks, each of which must still land on a
   real entry. Kept here as well as in the test so the check fails if an entry
   is renamed without its questions following. */
const QUESTIONS = [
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
    ['How do I design my card?', 'card-design-closed'],
    ['How do I add Instagram to my vault?', 'miftah-instagram'],
    ['How do I sign in with Google?', 'login-google']
];
for (const [q, id] of QUESTIONS) {
    if (!seen.has(id)) fail('questions', `"${q}" points at ${id}, which is not an entry`);
}

const coverage = Object.keys(areas).map((a) => {
    const n = entries.filter((e) => e.area === a).length;
    if (!n) notes.push(`area "${a}" has no entries`);
    return [a, n];
});

console.log(`wod/check: ${entries.length} entries across ${coverage.filter((c) => c[1]).length} areas`);
console.log(coverage.map(([a, n]) => `  ${a.padEnd(11)} ${n}`).join('\n'));
if (notes.length) console.log(notes.map((n) => `  note: ${n}`).join('\n'));

if (problems.length) {
    console.error(`\nwod/check: ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
    for (const p of problems) console.error('  - ' + p);
    console.error('\nFix the guide, or fix the entry that describes a control the site no longer has.');
    process.exit(1);
}

console.log('wod/check: the guide still matches this repo');
