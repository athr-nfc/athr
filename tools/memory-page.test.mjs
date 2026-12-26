/* ذاكرة · what the plant keeps, proved without a browser.

   The page is only worth anything if it cannot show one partner what the other
   keeps privately. These tests hold that: two sections with the audience written
   on every row, take-it-back only on a row that is the person's own, no read of
   the other side anywhere in the file, and a plain sentence at the top that says
   what the page does and does not show.

   Run: node --test tools/memory-page.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('memory-page.js');

function page() {
    const nodes = {};
    const p = {
        readyState: 'complete',
        listeners: {},
        addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
        getElementById(id) { if (!nodes[id]) nodes[id] = { id, textContent: '', innerHTML: '' }; return nodes[id]; },
        querySelector() { return null; },
        setInterval() { return 0; },
        setTimeout() { return 0; },
        confirm() { return true; },
        console
    };
    p.window = p; p.document = p;
    return p;
}

function load(p) { const ctx = vm.createContext(p); vm.runInContext(SRC, ctx); return p; }

test('two sections, and the audience is written on every row', () => {
    const p = load(page());
    const s = p.MemoryPage.compute({ moments: 4, name: 'Nour', knowme: { answers: { a: 1, b: 2 } }, dq: { at: 1 } });
    assert.equal(s.shared.length, 2);
    assert.equal(s.mine.length, 2);
    s.shared.forEach((r) => assert.equal(r.who, 'both of you can see this', r.key));
    s.mine.forEach((r) => assert.equal(r.who, 'only you can see this', r.key));
    assert.equal(s.counts.shared, 2, 'both shared rows hold something here');
    assert.equal(s.counts.mine, 2);
    assert.equal(s.head, '2 shared · 2 yours alone');
});

test('the head never claims more than the rows below it show', () => {
    const p = load(page());
    const empty = p.MemoryPage.compute({ moments: 0, name: '', knowme: null, dq: null });
    assert.equal(empty.counts.shared, 0, 'nothing is kept, so nothing is counted');
    assert.equal(empty.counts.mine, 0);
    assert.equal(empty.head, 'Nothing kept yet', 'and it says it in words, not 0 shared');
    const sharedOnly = p.MemoryPage.compute({ moments: 3, name: '', knowme: null, dq: null });
    assert.equal(sharedOnly.head, '1 shared', 'only the side that has something');
    const mineOnly = p.MemoryPage.compute({ moments: 0, name: '', knowme: { answers: { a: 1 } }, dq: null });
    assert.equal(mineOnly.head, '1 yours alone');
    const both = p.MemoryPage.compute({ moments: 1, name: 'Nour', knowme: { answers: { a: 1 } }, dq: { at: 1 } });
    assert.equal(both.head, '2 shared · 2 yours alone');
    assert.ok(both.counts.shared <= both.shared.length && both.counts.mine <= both.mine.length, 'never more than the rows');
});

test('an empty page says where to put the thing', () => {
    const p = load(page());
    const s = p.MemoryPage.compute({ moments: 0, name: '', knowme: null, dq: null });
    assert.equal(s.shared[0].value, 'Nothing kept yet · add the first in Together');
    assert.equal(s.shared[1].value, 'Not named yet · set it in the plant settings');
    assert.equal(s.mine[0].value, 'Nothing kept yet · open Know Me to answer');
    assert.equal(s.mine[1].value, 'Not answered yet · open TODAY TASK');
});

test('take it back sits only on the row that is the person\'s own to remove', () => {
    const p = load(page());
    const s = p.MemoryPage.compute({ moments: 2, name: 'Nour', knowme: { answers: { a: 1 } }, dq: { at: 1 } });
    assert.equal(s.mine.filter((r) => r.canRemove).length, 1, 'one row can be taken back');
    assert.equal(s.mine.filter((r) => r.canRemove)[0].key, 'knowme');
    s.shared.forEach((r) => assert.ok(!r.canRemove, 'a shared row is never removed from here: ' + r.key));
    assert.equal(p.MemoryPage.compute({ moments: 0, name: '', knowme: null, dq: null }).mine[0].canRemove, false, 'nothing to take back when nothing is kept');
});

test('it never asks for the other partner\'s private side', () => {
    assert.ok(!/otherSide/.test(SRC), 'no reference to the other side at all');
    const reads = [...SRC.matchAll(/ref\(([^)]*)\)/g)].map((m) => m[1]);
    reads.forEach((r) => assert.ok(!/\/B\b/.test(r), 'no hard-coded B read: ' + r));
    assert.ok(SRC.indexOf("'knowme/' + v + '/' + mineSide") !== -1, 'the Know Me read is the caller\'s own side');
});

test('the page says on its face what it shows and what it does not', () => {
    ['vault.html', 'demo.html'].forEach((f) => {
        const html = read(f);
        assert.ok(html.indexOf('id="zk-mem"') !== -1, f + ' carries the page');
        assert.ok(html.indexOf('Both of you can see this') !== -1, f + ' names the shared pile');
        assert.ok(html.indexOf('Only you can see this') !== -1, f + ' names the private pile');
        assert.ok(/Anything that is only yours stays behind your own side/.test(html), f + ' says it in the lead');
        assert.ok(html.indexOf('memory-page.js') !== -1, f + ' loads the module');
    });
});
