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
/* the words come from room-words.js now: the page asks for them by name */
const WORDS = read('room-words.js');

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

function load(p) { const ctx = vm.createContext(p); vm.runInContext(WORDS, ctx);
    vm.runInContext(SRC, ctx); return p; }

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

test('the rule that keeps a privacy line readable is written down', () => {
    const css = read('our-feeling.css');
    assert.ok(/RULE · A LINE THAT SAYS WHO CAN SEE SOMETHING NEVER SITS ON A PHOTOGRAPH/.test(css), 'the rule is in the stylesheet');
    assert.ok(/Measure it on the rendered page, sampling the pixels/.test(css), 'and says how to check it');
    const src = css.slice(css.indexOf('.of-knows-src {'), css.indexOf('}', css.indexOf('.of-knows-src {')));
    assert.ok(src.indexOf('#6B574E') !== -1, 'the sheet caption uses the readable colour');
    assert.ok(src.indexOf('#857063') === -1, 'and not the faint one');
});

test('the memory card is opaque, so the privacy line never sits on the photograph', () => {
    const css = read('our-feeling.css');
    const card = css.slice(css.indexOf('.zk-mem-card {'), css.indexOf('}', css.indexOf('.zk-mem-card {')));
    assert.ok(card.indexOf('#FFFDF9') !== -1, 'the card is a solid colour');
    assert.ok(card.indexOf('rgba(255, 253, 249, 0.95)') === -1, 'not a translucent one');
    ['vault.html', 'demo.html'].forEach((f) => {
        const html = read(f);
        const block = html.slice(html.indexOf('class="zk-mem-card"'), html.indexOf('id="zk-mem-mine"'));
        assert.ok(block.indexOf('zk-mem-lead') !== -1, f + ': the lead sits inside the opaque card, not over the room');
    });
});

/* A guard for the mistake that cost a re-cut: a patch cut against a stale copy
   of vault.html silently reverted the video-wait work that had just landed. */
test('the video-wait work is still in the page', () => {
    const html = read('vault.html');
    ['zkVideoPoster', 'ZK_VIDEO_BACKOFF', 'zk-video-wait'].forEach((id) => {
        assert.ok(html.indexOf(id) !== -1, 'vault.html still carries ' + id);
    });
});

test('the room\'s name is read from where it is actually published', () => {
    const src = read('memory-page.js');
    assert.ok(src.indexOf('ZKPlantName.get') === -1, 'the string is never asked for a method');
    assert.ok(/String\(window\.ZKPlantName \|\| ''\)/.test(src), 'the published string is read');
    assert.ok(src.indexOf("zk-room-plant-name") !== -1, 'with the room\'s heading as the second source');
});

test('a named room shows its name, an unnamed one says where to set it', () => {
    const p = load(page());
    const named = p.MemoryPage.compute({ moments: 0, name: 'نور', knowme: null, dq: null });
    assert.equal(named.shared[1].value, 'نور');
    assert.equal(named.shared[1].filled, true);
    const unnamed = p.MemoryPage.compute({ moments: 0, name: '', knowme: null, dq: null });
    assert.equal(unnamed.shared[1].value, 'Not named yet · set it in the plant settings');
    assert.equal(unnamed.shared[1].filled, false);
});
