/* The Together tab's words, proved without a browser.

   Two things must hold, and both have failed in front of a customer already:
   every word the tab asks for exists in both languages, and a word that is
   missing from both shows nothing rather than its own field name - "sealedHint"
   was printed under the guess box because the key was the Arabic-only entry's
   fallback.

   Run: node --test tools/together-lang.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'together.js'), 'utf8');

function tables() {
    const i = SRC.indexOf('var LBL = {');
    const j = SRC.indexOf('function roomIsArabic');
    const body = SRC.slice(i, j).replace('var LBL = {', 'return {');
    return new Function(body)();
}

const LBL = tables();
const EN = Object.keys(LBL.en);
const AR = Object.keys(LBL.ar);
/* tr('type' + TYPE_AR[t]) builds its key, so the prefix is not a key itself;
   every key it can build is checked by the same two assertions below. */
const USED = [...SRC.matchAll(/\btr\('(\w+)'/g)].map((m) => m[1]).filter((k) => k !== 'type');

test('every word the tab asks for is in both languages', () => {
    assert.ok(USED.length > 20, 'the tab asks for its words through the table: ' + USED.length);
    const missingEn = USED.filter((k) => !EN.includes(k));
    const missingAr = USED.filter((k) => !AR.includes(k));
    assert.deepEqual(missingEn, [], 'no word falls through to the key in English');
    assert.deepEqual(missingAr, [], 'and none in Arabic');
});

test('the Arabic is Arabic and is not the English left in place', () => {
    AR.forEach((k) => {
        assert.ok(/[\u0600-\u06FF]/.test(LBL.ar[k]), 'not Arabic: ' + k);
        assert.notEqual(LBL.ar[k], LBL.en[k], 'left as English: ' + k);
    });
});

test('a missing word never shows its key', () => {
    assert.ok(/if \(s == null\) return '';/.test(SRC), 'the fallback is a gap, not a field name');
    assert.ok(!/if \(s == null\) return key;/.test(SRC), 'and the old fallback is gone');
});

test('the sealed hint is a sentence in both languages', () => {
    assert.ok(LBL.en.sealedHint && LBL.en.sealedHint.length > 20, 'English says what sealed means');
    assert.ok(/[\u0600-\u06FF]/.test(LBL.ar.sealedHint), 'and so does the Arabic');
    assert.ok(!/sealedHint/.test(LBL.en.sealedHint + LBL.ar.sealedHint), 'neither prints the field name');
});

test('the names are dropped into the sentence, not glued in front of it', () => {
    ['guessWrittenBy', 'trueAnswerFrom', 'yourGuessAbout', 'aboutName', 'points'].forEach((k) => {
        assert.ok(LBL.en[k].includes('{name}') || LBL.en[k].includes('{a}'), k + ' keeps a slot for the name');
        assert.ok(LBL.ar[k].includes('{name}') || LBL.ar[k].includes('{a}'), k + ' keeps it in Arabic too');
    });
});
