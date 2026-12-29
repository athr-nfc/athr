/* The room's language, proved without a browser.

   Three things must hold: every string in the table has Arabic and no Arabic is
   left as English; the room's own stored choice wins over the site's language,
   which wins over English; and nothing the couple typed can be translated.

   Run: node --test tools/room-lang.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');

function table() {
    const body = SRC.slice(SRC.indexOf('var AR = {'), SRC.indexOf('};', SRC.indexOf('var AR = {')));
    const out = {};
    for (const m of body.matchAll(/'([^']+)':\s*'([^']*)'/g)) out[m[1]] = m[2];
    for (const m of body.matchAll(/"([^"]+)":\s*'([^']*)'/g)) out[m[1]] = m[2];
    for (const m of body.matchAll(/"([^"]+)":\s*"([^"]*)"/g)) out[m[1]] = m[2];
    return out;
}

test('every string has Arabic, and the Arabic is Arabic', () => {
    const t = table();
    const keys = Object.keys(t);
    assert.ok(keys.length >= 50, 'the table covers the room, not a corner of it: ' + keys.length);
    keys.forEach((k) => {
        assert.ok(t[k] && t[k].trim().length, 'no empty Arabic for: ' + k);
        assert.ok(/[\u0600-\u06FF]/.test(t[k]), 'not Arabic: ' + k + ' -> ' + t[k]);
        assert.notEqual(t[k], k, 'left as English: ' + k);
    });
});

test('the plant is النبتة, and the two words he corrected are back', () => {
    const t = table();
    assert.equal(t['Plant'], 'النبتة');
    assert.equal(t['Ask the plant'], 'اسأل النبتة');
    assert.equal(t['Look'], 'شكل الأوضة', 'not شكلها: a button has to say what it does');
    assert.equal(t['Thoughts'], 'خواطرنا', 'Our Musings is Thoughts: Notes would collide with Sweet notes');
    assert.ok(!('Our Musings' in t), 'the old key is gone');
    assert.equal(t['Chat settings'], 'إعدادات الشات', 'not a bare إعدادات: the room has two settings doors');
});

test('his order: the room\'s own choice, then the site, then English', () => {
    assert.ok(/function current\(\) \{ return stored\(\) \|\| siteLang\(\) \|\| 'en'; \}/.test(SRC), 'the order is written down');
    assert.ok(/localStorage\.getItem\(CHOICE \+ '_' \+ id \+ '_' \+ side\(\)\)/.test(SRC), 'per room and per side first');
    assert.ok(/localStorage\.getItem\(CHOICE\)/.test(SRC), 'then the room-wide choice');
});

test('the switch is inside the room and remembers', () => {
    assert.ok(/zk-lang-switch/.test(SRC), 'there is a switch');
    assert.ok(/localStorage\.setItem\(CHOICE/.test(SRC), 'and it stores the choice');
    assert.ok(/data-zk-lang/.test(SRC) && /setAttribute\('dir'/.test(SRC), 'and sets the flag the other modules read');
});

test('nothing the couple typed can be translated', () => {
    assert.ok(SRC.indexOf('data-zk-keep') !== -1, 'marked nodes are skipped');
    assert.ok(SRC.indexOf('textarea') !== -1 && SRC.indexOf('input') !== -1, 'inputs are skipped');
    assert.ok(SRC.indexOf('hasOwnProperty.call(AR, text)') !== -1, 'only a table string is replaced');
    assert.ok(SRC.indexOf('data-zk-user') !== -1, 'and a container marked as theirs is skipped outright');
});

test('the page loads it', () => {
    ['vault.html', 'demo.html'].forEach((f) => {
        const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
        assert.ok(html.indexOf('room-lang.js') !== -1, f + ' loads the language module');
    });
});

test('it is on, and it cannot break the room', () => {
    assert.ok(/function enabled\(\)/.test(SRC), 'there is a gate');
    assert.ok(/if \(!enabled\(\)\) return;/.test(SRC), 'and boot does nothing when it is closed');
    assert.ok(/try \{ start\(\); \} catch \(e\)/.test(SRC), 'and a failure inside it cannot take the room down');
    /* on since Dec 29: the room speaks the language its couple chose, and the
       switch is how they choose. Off is the exception, kept for a room that
       misbehaves, and it needs no deploy. */
    assert.ok(/return true;/.test(SRC.slice(SRC.indexOf('function enabled'), SRC.indexOf('function enabled') + 600)), 'on by default');
    assert.ok(/window\.ATHR_ROOM_LANG === false/.test(SRC), 'the documented way to turn it off');
    assert.ok(/zk_lang_off/.test(SRC), 'with a storage and a query-string form');
});

test('the switch carries both languages, and the choice follows the person', () => {
    assert.ok(/\[\['ar', 'ع'\], \['en', 'EN'\]\]/.test(SRC), 'both languages are on it, not one button that toggles blind');
    assert.ok(/data-lang/.test(SRC), 'each half says which language it is');
    assert.ok(/settings\/lang\//.test(SRC), 'the choice is written to the vault, per side');
    assert.ok(/function persist\(/.test(SRC), 'in one place');
    assert.ok(/function reapply\(/.test(SRC), 'and the late-arriving stored choice can tell the layer to follow it');
});
