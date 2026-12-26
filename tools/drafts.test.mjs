/* A draft that survives the refresh, proved without a browser.

   The room's editors only save when a button is pressed, so a refresh between
   the first keystroke and that button used to lose everything. These tests run
   the real drafts.js against a small fake page: type, wait, "refresh" (a fresh
   module with the same storage), and the words are back; save, and the draft is
   gone so a stale one can never overwrite newer text. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../drafts.js', import.meta.url), 'utf8');

function fakePage(storage) {
    const els = [];
    const documentElement = { getAttribute: () => 'en' };
    const body = { appendChild() {} };
    function makeEl(attrs, kind) {
        const el = {
            kind,
            attrs: { ...attrs },
            value: attrs.value || '',
            innerHTML: attrs.innerHTML || '',
            isContentEditable: kind === 'editable',
            handlers: {},
            style: {},
            setAttribute(k, v) { this.attrs[k] = v; },
            getAttribute(k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
            addEventListener(type, fn) { (this.handlers[type] = this.handlers[type] || []).push(fn); },
            fire(type) { (this.handlers[type] || []).forEach((fn) => fn({ target: this })); },
            focus() { this.fire('focus'); },
        };
        els.push(el);
        return el;
    }
    const document = {
        readyState: 'complete',
        documentElement,
        body,
        createElement: () => ({ style: {}, setAttribute() {}, textContent: '' }),
        querySelectorAll: (sel) => els.filter((e) => sel === '[data-zk-draft]' && e.attrs['data-zk-draft']),
        addEventListener() {},
    };
    const window = { currentUser: 'room1' };
    const ctx = { window, document, localStorage: storage, setTimeout, clearTimeout, console, JSON, String, Date };
    window.window = window;
    vm.createContext(ctx);
    return { ctx, window, document, els, makeEl };
}

function load(page) {
    vm.runInContext(SRC, page.ctx);
    return page.window.ZKDrafts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function storage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
        _map: map,
    };
}

test('what they typed is still there after a refresh', async () => {
    const store = storage();
    const first = fakePage(store);
    const field = first.makeEl({ 'data-zk-draft': 'story' }, 'editable');
    const drafts = load(first);
    drafts.boot();
    field.innerHTML = 'Our story, written slowly on a small phone.';
    field.fire('input');
    await sleep(1400);

    const saved = store.getItem(drafts.keyFor('story'));
    assert.ok(saved && JSON.parse(saved).v.indexOf('written slowly') !== -1, 'the draft reached storage');

    /* the refresh: a new page, the same storage, an empty field */
    const second = fakePage(store);
    const again = second.makeEl({ 'data-zk-draft': 'story' }, 'editable');
    const drafts2 = load(second);
    drafts2.boot();
    assert.equal(again.innerHTML, 'Our story, written slowly on a small phone.', 'the words came back by themselves');
});

test('the draft is cleared when the real save lands, and a refresh then shows nothing', async () => {
    const store = storage();
    const first = fakePage(store);
    const field = first.makeEl({ 'data-zk-draft': 'note' }, 'text');
    const drafts = load(first);
    drafts.boot();
    field.value = 'A note that is about to be sent.';
    field.fire('input');
    await sleep(1400);
    assert.ok(store.getItem(drafts.keyFor('note')), 'a draft exists while it is unsaved');

    drafts.clear('note');                    /* the room's save succeeded */
    assert.equal(store.getItem(drafts.keyFor('note')), null, 'the draft is gone once it is saved');

    const second = fakePage(store);
    const again = second.makeEl({ 'data-zk-draft': 'note' }, 'text');
    load(second).boot();
    assert.equal(again.value, '', 'nothing is restored, so a stale draft cannot overwrite newer text');
});

test('clearing the field clears the draft, so an empty box never comes back full', async () => {
    const store = storage();
    const page = fakePage(store);
    const field = page.makeEl({ 'data-zk-draft': 'plan' }, 'text');
    const drafts = load(page);
    drafts.boot();
    field.value = 'Trip to Dahab';
    field.fire('input');
    await sleep(1400);
    field.value = '';
    field.fire('input');
    await sleep(1400);
    assert.equal(store.getItem(drafts.keyFor('plan')), null, 'an empty field keeps no draft');
});

test('the draft is per room, so two vaults on one phone never share words', async () => {
    const store = storage();
    const a = fakePage(store);
    const draftsA = load(a);
    a.window.currentUser = 'roomA';
    draftsA.save('story', 'for room A');
    const keyA = draftsA.keyFor('story');

    const b = fakePage(store);
    const draftsB = load(b);
    b.window.currentUser = 'roomB';
    draftsB.save('story', 'for room B');
    const keyB = draftsB.keyFor('story');

    assert.notEqual(keyA, keyB, 'different rooms, different keys');
    assert.equal(JSON.parse(store.getItem(keyA)).v, 'for room A');
    assert.equal(JSON.parse(store.getItem(keyB)).v, 'for room B');
});

test('the room marks every field that keeps a draft', () => {
    const html = readFileSync(new URL('../vault.html', import.meta.url), 'utf8');
    ['story', 'note', 'letter', 'plan'].forEach((k) => {
        assert.ok(html.indexOf('data-zk-draft="' + k + '"') !== -1, k + ' field is marked');
        assert.ok(html.indexOf("ZKDrafts.clear('" + k + "')") !== -1, k + ' draft is cleared after its save');
    });
    assert.ok(html.indexOf('drafts.js') !== -1, 'the page loads the module');
});
