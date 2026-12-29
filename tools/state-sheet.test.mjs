/* حالة · the sheet of what the room knows, proved without a browser.

   What matters here: every line comes from a source the room already has, the
   relative times are right at the edges (just now, minutes, hours, yesterday,
   days), the waiting line names both sides correctly, an empty row always says
   where to put the thing, and the file cannot write anywhere.

   Run: node --test tools/state-sheet.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('state-sheet.js');
/* the words come from room-words.js now: the sheet asks for them by name */
const WORDS = read('room-words.js');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = Date.parse('2026-12-26T12:00:00Z');

function makePage() {
    const nodes = {};
    const page = {
        readyState: 'complete',
        listeners: {},
        addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
        dispatch(t, e) { (this.listeners[t] || []).forEach((fn) => fn(e)); },
        getElementById(id) {
            if (!nodes[id]) nodes[id] = { id, textContent: '', innerHTML: '' };
            return nodes[id];
        },
        querySelector() { return null; },
        setInterval() { return 0; },
        setTimeout() { return 0; },
        console
    };
    page.window = page;
    page.document = page;
    return page;
}

function load(page) {
    const ctx = vm.createContext(page);
    vm.runInContext(WORDS, ctx);
    vm.runInContext(SRC, ctx);
    return page;
}

function row(sheet, key) {
    return sheet.rows.filter((r) => r.key === key)[0];
}

test('the relative times hold at the edges', () => {
    const page = load(makePage());
    const when = page.StateSheet.when;
    assert.equal(when(0, NOW), 'never');
    assert.equal(when(NOW - 20 * 1000, NOW), 'just now');
    assert.equal(when(NOW - 7 * MIN, NOW), '7 min ago');
    assert.equal(when(NOW - 3 * HOUR, NOW), '3 h ago');
    assert.equal(when(NOW - DAY - HOUR, NOW), 'yesterday');
    assert.equal(when(NOW - 4 * DAY, NOW), '4 days ago');
    assert.equal(when(NOW + 5000, NOW), 'just now', 'a clock ahead of us is not in the future');
});

test('an empty room says where to put the thing, never a blank row', () => {
    const page = load(makePage());
    const s = page.StateSheet.compute({
        now: NOW,
        today: { done: 0, total: 5, items: [{ a: false, b: false }] },
        presence: { side: 'A', A: null, B: null },
        moments: 0
    });
    assert.equal(row(s, 'you').value, 'not recorded yet');
    assert.equal(row(s, 'them').value, 'they have not been here yet');
    assert.equal(row(s, 'today').value, 'Nothing done yet · open TODAY TASK');
    assert.equal(row(s, 'kept').value, 'Nothing kept yet · add the first in Together');
    s.rows.forEach((r) => {
        assert.ok(r.value && r.value.length > 3, 'no blank rows: ' + r.key);
        assert.ok(r.src && r.src.length > 3, 'every row says where it came from: ' + r.key);
        assert.ok(!/^from /.test(r.src), 'and says it in the customer\'s words, not as telemetry: ' + r.src);
    });
});

test('waiting names the side that owes the answer', () => {
    const page = load(makePage());
    const s = page.StateSheet.compute({
        now: NOW,
        today: { done: 2, total: 5, items: [{ a: true, b: false }, { a: false, b: true }, { a: false, b: false }] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW - HOUR } },
        moments: 3
    });
    assert.equal(row(s, 'waiting').value, '1 thing on them · 1 thing on you');
    assert.equal(row(s, 'today').value, '2 of 5 done · 1 by you · 1 by them');
    assert.equal(row(s, 'kept').value, '3 moments kept');
    assert.equal(row(s, 'them').value, '1 h ago');
});

test('a finished day says so instead of counting what is left', () => {
    const page = load(makePage());
    const s = page.StateSheet.compute({
        now: NOW,
        today: { done: 5, total: 5, items: [] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW } },
        moments: 1
    });
    assert.equal(row(s, 'waiting').value, 'Nothing · the day is done');
});

test('their side of the day is never reported as absence', () => {
    const page = load(makePage());
    const s = page.StateSheet.compute({
        now: NOW,
        today: { done: 1, total: 5, items: [{ a: false, b: true }] },
        presence: { side: 'A', A: { at: NOW }, B: null },
        moments: 0
    });
    assert.equal(row(s, 'them').value, 'not seen in the room · something done today');
});

test('the sheet paints rows, and the head says how fresh it is', () => {
    const page = makePage();
    page.ZekraCompanion = { today: () => ({ day: '2026-12-26', done: 1, total: 5, items: [{ a: true, b: false }] }) };
    page.ZekraPresence = { state: () => ({ side: 'A', A: { at: Date.now() - 4 * MIN }, B: null }), on: () => {} };
    load(page);
    const s = page.StateSheet.refresh();
    const html = page.getElementById('of-knows-list').innerHTML;
    assert.ok(html.indexOf('data-row="you"') !== -1, 'the rows render');
    assert.ok(html.indexOf('of-knows-src') !== -1, 'with their sources');
    assert.ok(page.getElementById('of-knows-when').textContent.indexOf('as of') === 0, 'the head carries the freshness');
    assert.equal(s.rows.length, 5);
});

test('it reads and never writes', () => {
    assert.ok(!/localStorage/.test(SRC), 'no storage');
    assert.ok(!/\.set\(|\.update\(|\.remove\(/.test(SRC), 'nothing written to the database');
    assert.ok(!/firebase/i.test(SRC), 'no database handle at all');
    assert.ok(!/heart|💗|❤️|🤍/i.test(SRC), 'no hearts standing in for a fact');
});

test('the sheet is on the served page, above the chapters', () => {
    ['vault.html', 'demo.html'].forEach((f) => {
        const html = read(f);
        assert.ok(html.indexOf('id="of-sec-knows"') !== -1, f + ' carries the sheet');
        assert.ok(html.indexOf('id="of-knows-list"') !== -1, f + ' carries the list');
        assert.ok(html.indexOf('state-sheet.js') !== -1, f + ' loads the module');
        assert.ok(html.indexOf('id="of-sec-knows"') < html.indexOf('id="of-sec-state"'), f + ' it comes before the chapters');
        assert.ok(!/of-chapter-title">[^<]*حالة/.test(html), f + ' the title is English only');
        const head = html.slice(html.indexOf('id="of-sec-knows"'), html.indexOf('id="of-knows-list"'));
        assert.ok(head.indexOf('class="of-chapter-title">What the room knows') !== -1, f + ' an English title in the card style');
        assert.ok(head.indexOf('class="of-knows-ar" dir="rtl">حالة') !== -1, f + ' with the Arabic directly under it');
        assert.ok(head.indexOf('of-chapter-title') < head.indexOf('of-knows-ar'), f + ' title first, Arabic beneath');
        assert.ok(html.indexOf('id="of-sec-knows"') > html.indexOf('class="of-doors"'), f + ' and after the doors');
    });
});
