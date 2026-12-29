/* The words of the room's small panels, proved without a browser.

   feel-state, state-sheet, memory-page and our-feeling build their lines out of
   numbers and names, so the exact-match table in room-lang.js can never reach
   them. They ask room-words.js instead, and this test keeps that table whole:
   every word they ask for exists in both languages, the Arabic is Arabic, and a
   word that is missing from both shows nothing rather than its own key.

   Run: node --test tools/room-words.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'room-words.js'), 'utf8');

function tables() {
    const i = SRC.indexOf('var T = {');
    const j = SRC.indexOf('/* The room decides');
    return new Function(SRC.slice(i, j).replace('var T = {', 'return {') + '')();
}
const T = tables();
const EN = Object.keys(T.en);
const AR = Object.keys(T.ar);

const MODULES = ['feel-state.js', 'state-sheet.js', 'memory-page.js', 'our-feeling.js', 'journal-versions.js', 'vault-safety.js'];

function asked() {
    const out = new Set();
    MODULES.forEach((f) => {
        const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
        for (const m of s.matchAll(/\b(?:t|plural)\(([^)]*)\)/g)) {
            for (const k of m[1].matchAll(/'([a-z]+\.[A-Za-z]+)'/g)) out.add(k[1]);
        }
    });
    return [...out];
}

test('both languages carry the same words', () => {
    assert.ok(EN.length > 60, 'the table covers four panels: ' + EN.length);
    assert.deepEqual(EN.filter((k) => !AR.includes(k)), [], 'no word is English only');
    assert.deepEqual(AR.filter((k) => !EN.includes(k)), [], 'and none is Arabic only');
});

test('every word the panels ask for is there', () => {
    const used = asked();
    assert.ok(used.length > 60, 'the panels ask by name: ' + used.length);
    assert.deepEqual(used.filter((k) => !EN.includes(k) || !AR.includes(k)), []);
});

test('the Arabic is Arabic and is not the English left in place', () => {
    AR.forEach((k) => {
        assert.ok(/[\u0600-\u06FF]/.test(T.ar[k]), 'not Arabic: ' + k);
        assert.notEqual(T.ar[k], T.en[k], 'left as English: ' + k);
    });
});

test('a missing word never shows its key', () => {
    assert.ok(/if \(s == null\) return '';/.test(SRC), 'the fallback is a gap, not a field name');
});

test('Arabic counts in Arabic numerals', () => {
    assert.ok(/AR_DIGITS/.test(SRC), 'the digits are converted');
    assert.ok(/lang\(\) === 'ar'/.test(SRC), 'only for Arabic');
});

test('the panels are told when the room changes language', () => {
    MODULES.forEach((f) => {
        const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
        assert.ok(/athar:lang/.test(s), f + ' listens for the language change');
    });
    const html = fs.readFileSync(path.join(ROOT, 'vault.html'), 'utf8');
    assert.ok(html.indexOf('room-words.js') !== -1, 'the room loads it');
});
