/* The feel state, proved without a browser and without a database.

   The room is allowed to say how it feels between the two of them only if every
   word is backed by a number it already keeps. These tests hold that: the five
   states and the order they win in, the chips carrying the numbers, the card and
   the door saying the same thing, and no write path anywhere in the file.

   Run: node --test tools/feel-state.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('feel-state.js');
/* the words come from room-words.js now: the panel asks for them by name */
const WORDS = read('room-words.js');

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-26T12:00:00Z');

/* ------------------------------------------------------------------ a page

   Just enough for this file: elements by id, one selector for the door, no
   timers that fire, no storage, no database. */
function makePage() {
    const nodes = {};
    function el(id) {
        return {
            id: id,
            textContent: '',
            innerHTML: '',
            attrs: {},
            setAttribute(k, v) { this.attrs[k] = v; },
            getAttribute(k) { return this.attrs[k]; }
        };
    }
    const page = {
        readyState: 'complete',
        listeners: {},
        addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
        dispatch(t, e) { (this.listeners[t] || []).forEach((fn) => fn(e)); },
        getElementById(id) {
            if (!nodes[id]) nodes[id] = el(id);
            return nodes[id];
        },
        querySelector(sel) { return sel.indexOf('of-door') !== -1 ? page.getElementById('door-state') : null; },
        setInterval() { return 0; },
        setTimeout() { return 0; },
        console
    };
    page.window = page;
    page.document = page;
    return page;
}

function loadFeel(page) {
    const ctx = vm.createContext(page);
    vm.runInContext(WORDS, ctx);
    vm.runInContext(SRC, ctx);
    return page;
}

/* ------------------------------------------------------------------ states */

test('a room where nothing has happened says so, and asks for nothing', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({ now: NOW, today: { done: 0, total: 5, items: [] }, presence: { side: 'A', A: { at: NOW }, B: null }, moments: 0 });
    assert.equal(s.key, 'new');
    assert.equal(s.name, 'A quiet start');
});

test('both of them here today is the warm one, and it wins', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({
        now: NOW,
        today: { done: 1, total: 5, items: [{ a: true, b: true }] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW - 3600 * 1000 } },
        moments: 4
    });
    assert.equal(s.key, 'together');
    assert.equal(s.name, 'Both here today');
    assert.ok(s.chips.indexOf('both here today') !== -1, 'the reason is on the card');
});

test('two days without them is quiet, and the number of days is said out loud', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({
        now: NOW,
        today: { done: 3, total: 5, items: [] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW - 3 * DAY } },
        moments: 2
    });
    assert.equal(s.key, 'quiet');
    assert.equal(s.name, 'Quiet for 3 days');
    assert.ok(/last time they were here was 3 days ago/.test(s.why), s.why);
});

test('they were here yesterday and I have done something: waiting on them', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({
        now: NOW,
        today: { done: 2, total: 5, items: [{ a: true, b: false }, { a: true, b: false }] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW - DAY } },
        moments: 1
    });
    assert.equal(s.key, 'waiting');
    assert.equal(s.name, 'Waiting on them');
});

test('they were here yesterday and nothing is done: you are first today', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({
        now: NOW,
        today: { done: 0, total: 5, items: [{ a: false, b: false }] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW - DAY } },
        moments: 0
    });
    assert.equal(s.key, 'you-first');
    assert.equal(s.name, 'You are first today');
});

test('the chips carry the numbers the cards below already show', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({
        now: NOW,
        today: { done: 3, total: 5, items: [{ a: true, b: false }, { a: true, b: true }, { a: true, b: false }] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW } },
        moments: 7
    });
    assert.ok(s.chips.indexOf('3 of 5 done today') !== -1, 'the day');
    assert.ok(s.chips.indexOf('3 by you · 1 by them') !== -1, 'who did what');
    assert.ok(s.chips.indexOf('7 moments kept') !== -1, 'what is kept');
    assert.deepEqual(s.numbers, { done: 3, total: 5, mine: 3, theirs: 1, moments: 7, theirDays: 0 });
});

test('their side of the day counts as being here, even without a presence row', () => {
    const page = loadFeel(makePage());
    const s = page.FeelState.compute({
        now: NOW,
        today: { done: 2, total: 5, items: [{ a: true, b: false }, { a: false, b: true }] },
        presence: { side: 'A', A: { at: NOW }, B: { at: NOW - DAY } },
        moments: 0
    });
    assert.equal(s.key, 'together', 'never "waiting on them" when their side is done');
    assert.ok(s.chips.indexOf('they did something today') !== -1, s.chips.join(' | '));
});

/* ------------------------------------------------------------------ the card */

test('the card and the door say the same thing, in the same words', () => {
    const page = makePage();
    page.ZekraCompanion = { today: () => ({ day: '2026-12-26', done: 2, total: 5, items: [{ a: true, b: false }, { a: true, b: false }] }) };
    page.ZekraPresence = { state: () => ({ side: 'A', A: { at: Date.now() }, B: { at: Date.now() } }), on: () => {} };
    page.ZKToday = null;
    loadFeel(page);
    const s = page.FeelState.refresh();
    assert.equal(page.getElementById('of-feel-name').textContent, s.name);
    assert.equal(page.getElementById('door-state').textContent, s.name, 'the door repeats it');
    assert.equal(page.getElementById('of-feel').getAttribute('data-tone'), s.key, 'the tone is the state');
    assert.ok(page.getElementById('of-feel-chips').innerHTML.indexOf('of-feel-chip') !== -1, 'the chips render');
    assert.ok(page.getElementById('of-feel-why').textContent.length > 10, 'the reason is written out');
});

test('it reads and never writes: no storage, no database, no rules', () => {
    assert.ok(!/localStorage\.setItem/.test(SRC), 'nothing is stored');
    assert.ok(!/\.set\(|\.update\(|\.remove\(/.test(SRC), 'nothing is written to the database');
    assert.ok(!/firebase/i.test(SRC), 'it does not even hold a database handle');
});

test('the state is on the served page, above the four doors', () => {
    ['vault.html', 'demo.html'].forEach((f) => {
        const html = read(f);
        assert.ok(html.indexOf('id="of-feel"') !== -1, f + ' carries the card');
        assert.ok(html.indexOf('id="of-feel-name"') !== -1, f + ' carries the name');
        assert.ok(html.indexOf('feel-state.js') !== -1, f + ' loads the module');
        assert.ok(html.indexOf('id="of-feel"') < html.indexOf('class="of-doors"'), f + ' it sits above the doors');
    });
});
