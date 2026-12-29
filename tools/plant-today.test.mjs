/* The plant's day, proved without a browser and without a database.

   Four things are exercised here:

   1. Each of the two shapes shows the same truth: how many are done, how many
      are waiting, a finished state, and where the reward line goes.
   2. The reward line appears when something is finished and never on the first
      paint of a page - a reload must not nag.
   3. Presence: two phones holding the same database agree on when anyone was
      last here.
   4. The mood follows that shared record, which is the whole point of moving it
      out of localStorage.

   Run: node --test tools/plant-today.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* ------------------------------------------------------------------ a page

   Just enough of a page for these files: elements by id or selector, an
   innerHTML that registers the class names inside it so querySelector can find
   them again (the shapes only ever ask for their own children by class), a
   document element that can carry lang/dir, listeners, localStorage, and timers
   that never fire on their own so a test is deterministic. */
function makeElement(id) {
    const node = {
        id: id || '',
        hidden: false,
        textContent: '',
        title: '',
        type: '',
        style: {
            setProperty() { },
            removeProperty() { },
            getPropertyValue() { return ''; }
        },
        _attrs: {},
        _html: '',
        _children: {},
        classList: {
            _classes: {},
            toggle(name, on) { if (on) this.add(name); else this.remove(name); },
            add(...names) { names.forEach((n) => { this._classes[n] = true; }); },
            remove(...names) { names.forEach((n) => { delete this._classes[n]; }); },
            contains(name) { return !!this._classes[name]; }
        },
        setAttribute(k, v) { this._attrs[k] = String(v); },
        getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; },
        removeAttribute(k) { delete this._attrs[k]; },
        addEventListener() { },
        removeEventListener() { },
        insertAdjacentHTML() { },
        appendChild(child) {
            if (!child) return child;
            if (child.id) this._children['#' + child.id] = child;
            String(child.className || '').split(/\s+/).filter(Boolean).forEach((cls) => {
                if (!this._children['.' + cls]) this._children['.' + cls] = child;
            });
            return child;
        },
        removeChild() { },
        contains() { return false; },
        closest() { return null; },
        scrollIntoView() { },
        querySelectorAll() { return []; },
        querySelector(sel) { return this._children[sel] || null; },
        offsetWidth: 0,
        getBoundingClientRect() { return { width: 300, height: 200, top: 0, left: 0 }; }
    };
    Object.defineProperty(node, 'innerHTML', {
        get() { return node._html; },
        set(html) {
            node._html = String(html);
            node._children = {};
            const re = /class="([^"]+)"/g;
            let m;
            while ((m = re.exec(node._html))) {
                m[1].split(/\s+/).forEach((cls) => {
                    if (cls && !node._children['.' + cls]) node._children['.' + cls] = makeElement(cls);
                });
            }
        }
    });
    return node;
}

function makePage(opts = {}) {
    const elements = {};
    const bySelector = {};
    const listeners = {};
    const storage = {};
    const sandbox = {
        console, JSON, Math, Date, Promise, Object, Array, String, Number, Boolean,
        Error, RegExp, isFinite, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
        setTimeout: () => 0,
        clearTimeout: () => { },
        setInterval: () => 0,
        clearInterval: () => { },
        CustomEvent: class CustomEvent {
            constructor(type, init) { this.type = type; this.detail = init && init.detail; }
        }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.localStorage = {
        getItem(k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
        setItem(k, v) { storage[k] = String(v); },
        removeItem(k) { delete storage[k]; }
    };
    sandbox.document = {
        readyState: 'complete',
        documentElement: {
            _attrs: Object.assign({ 'data-zk-lang': 'en' }, opts.attrs || {}),
            getAttribute(k) { return this._attrs[k] === undefined ? null : this._attrs[k]; },
            setAttribute(k, v) { this._attrs[k] = String(v); }
        },
        getElementById(id) {
            if (opts.missing && opts.missing.indexOf(id) !== -1) return null;
            if (!elements[id]) elements[id] = makeElement(id);
            return elements[id];
        },
        querySelector(sel) {
            if (opts.missing && opts.missing.indexOf(sel) !== -1) return null;
            if (!bySelector[sel]) bySelector[sel] = makeElement(sel);
            return bySelector[sel];
        },
        querySelectorAll() { return []; },
        createElement(tag) { return makeElement(tag); },
        addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
        removeEventListener() { },
        dispatchEvent(ev) { (listeners[ev.type] || []).slice().forEach((fn) => fn(ev)); return true; }
    };
    sandbox.addEventListener = sandbox.document.addEventListener;
    sandbox.matchMedia = () => ({ matches: false, addEventListener() { } });
    sandbox.MutationObserver = class { observe() { } disconnect() { } };
    /* The growth card has a parent in a real page. The card shape inserts itself
       right after it, so the mock records that insertion. */
    const afterGrowth = {
        insertBefore(node) { sandbox.__inserted.push(node); return node; }
    };
    const docQuery = sandbox.document.querySelector;
    sandbox.document.querySelector = (sel) => {
        const node = docQuery(sel);
        if (node && !node.parentNode) node.parentNode = afterGrowth;
        return node;
    };
    sandbox.__inserted = [];
    sandbox.__elements = elements;
    sandbox.__bySelector = bySelector;
    sandbox.__storage = storage;
    sandbox.__fire = (type, detail) => sandbox.document.dispatchEvent({ type, detail });
    return sandbox;
}

function load(sandbox, file) {
    vm.createContext(sandbox);
    vm.runInContext(read(file), sandbox, { filename: file });
    return sandbox;
}

/* ------------------------------------------------------------------ a status */

function status(done, items) {
    return {
        day: '2026-12-26',
        total: 5,
        done,
        remaining: 5 - done,
        both: items.filter((i) => i.a && i.b).length,
        items: items.map((i, n) => ({ key: 'k' + n, a: !!i.a, b: !!i.b }))
    };
}

const FIVE = [{ a: 1, b: 1 }, { a: 1, b: 1 }, { a: 1, b: 0 }, { a: 1, b: 1 }, { a: 1, b: 0 }];
const THREE = [{ a: 1, b: 1 }, { a: 1, b: 0 }, { a: 1, b: 0 }, { a: 0, b: 0 }, { a: 0, b: 0 }];
const NONE = [{}, {}, {}, {}, {}];

function plantPage(placement, currentStatus, opts) {
    /* the card belongs to the TODAY TASK tab now; unless a test asks for that
       slot, the page has none and the card falls back to the growth card */
    const page = makePage({ missing: (opts && opts.slot) ? [] : ['zk-today-mount'] });
    page.ZK_TODAY_PLACEMENT = placement;
    page.ZekraCompanion = { today: () => currentStatus.value, open() { page.__opened = true; } };
    page.SanctuaryEngine = { getActiveUID: () => 'instinct test' };
    page.currentUser = 'instinct test';
    load(page, 'plant-today.js');
    return page;
}

/* --------------------------------------------------------------- the two shapes */

function growthCard(page) { return page.__bySelector['.zk-room-growth']; }

test('the card sits between the growth card and the buttons, and says what is waiting', () => {
    const page = plantPage('card', { value: status(3, THREE) });
    assert.equal(page.__inserted.length, 1, 'one addition, and it is a sibling of the growth card');
    const host = page.__inserted[0];
    assert.equal(host.className, 'zk-today-card');
    assert.equal(host.hidden, false);
    assert.equal(host.querySelector('.zk-today-card-eyebrow').textContent, 'TODAY TASK');
    assert.equal(host.querySelector('.zk-today-card-count').textContent, '2', 'two are still waiting');
    assert.equal(host.querySelector('.zk-today-card-line').textContent, 'Two things are waiting for you today 🌱');
    assert.equal(host.querySelector('.zk-today-card-open').textContent, 'Open today');

    /* the order he asked for: the count first, then the line, then the dots,
       then the meter and the way in */
    const html = host._html;
    const at = (cls) => html.indexOf(cls);
    assert.ok(at('zk-today-card-count') < at('zk-today-card-line'), 'the count comes before the line');
    assert.ok(at('zk-today-card-line') < at('zk-today-card-dots'), 'the line comes before the dots');
    assert.ok(at('zk-today-card-dots') < at('zk-today-card-track'), 'the dots come before the meter');
    assert.ok(at('zk-today-card-track') < at('zk-today-card-open'), 'the way in comes last');
    const dots = host.querySelector('.zk-today-card-dots').innerHTML;
    assert.equal((dots.match(/zk-today-card-dot /g) || []).length, 5, 'one dot for each of the five');
    assert.ok(dots.indexOf('is-both') !== -1 && dots.indexOf('is-mine') !== -1 && dots.indexOf('is-none') !== -1,
        'a dot says whether both did it, one did it, or nobody yet');
    assert.match(host.getAttribute('aria-label'), /Two things are waiting/);
});

test('the card mounts into the TODAY TASK slot when the page has one', () => {
    const page = plantPage('card', { value: status(3, THREE) }, { slot: true });
    const slot = page.document.getElementById('zk-today-mount');
    const host = slot.querySelector('.zk-today-card');
    assert.ok(host, 'the card is built inside the TODAY TASK slot');
    assert.equal(page.__inserted.length, 0, 'and nothing is added beside the growth card');
    assert.equal(host.querySelector('.zk-today-card-count').textContent, '2');
});

test('the card reads as finished at five of five', () => {
    const page = plantPage('card', { value: status(5, FIVE) });
    const host = page.__inserted[0];
    assert.equal(host.classList.contains('is-done'), true);
    assert.equal(host.querySelector('.zk-today-card-count').textContent, '✓');
    assert.equal(host.querySelector('.zk-today-card-line').textContent, 'Today is done · 5 of 5 🤍');
});

test('the bar is a band on the growth card itself, flush with its bottom edge', () => {
    const page = plantPage('bar', { value: status(3, THREE) });
    const card = growthCard(page);
    assert.equal(card.classList.contains('zk-growth-has-bar'), true, 'the card becomes the anchor');
    assert.equal(page.__inserted.length, 0, 'nothing is inserted beside the card: the bar lives inside it');
    const host = card.querySelector('.zk-today-bar');
    assert.ok(host, 'the band is appended to the growth card');
    assert.equal(host.hidden, false);
    assert.equal(host.querySelector('.zk-today-bar-eyebrow').textContent, 'TODAY TASK');
    assert.equal(host.querySelector('.zk-today-bar-count').textContent, '2', 'two are still waiting');
    assert.equal(host.querySelector('.zk-today-bar-line').textContent, 'Two things are waiting for you today 🌱');
    const html = host._html;
    const at = (cls) => html.indexOf(cls);
    assert.ok(at('zk-today-bar-eyebrow') < at('zk-today-bar-main'), 'the label comes first');
    assert.ok(at('zk-today-bar-main') < at('zk-today-bar-track'), 'the meter comes after the count and the line');
    const dots = host.querySelector('.zk-today-bar-dots').innerHTML;
    assert.equal((dots.match(/zk-today-bar-dot /g) || []).length, 5);
    assert.match(host.getAttribute('title'), /Two things are waiting/);
});

test('the bar turns green and checks itself when the day is done', () => {
    const page = plantPage('bar', { value: status(5, FIVE) });
    const host = growthCard(page).querySelector('.zk-today-bar');
    assert.equal(host.classList.contains('is-done'), true);
    assert.equal(host.querySelector('.zk-today-bar-count').textContent, '✓');
    assert.equal(host.querySelector('.zk-today-bar-line').textContent, 'Today is done · 5 of 5 🤍');
});

test('both shapes stay hidden until the room knows the count, instead of guessing', () => {
    ['card', 'bar'].forEach((placement) => {
        const page = plantPage(placement, { value: null });
        const host = placement === 'card'
            ? page.__inserted[0]
            : growthCard(page).querySelector('.zk-today-bar');
        assert.equal(host.hidden, true, placement + ' stays hidden');
    });
});

test('a tap opens the day, and the card is reachable from the keyboard too', () => {
    const page = plantPage('card', { value: status(3, THREE) });
    const host = page.__inserted[0];
    assert.equal(host.getAttribute('role'), 'button');
    assert.equal(host.getAttribute('tabindex'), '0');
    assert.equal(page.ZKTodayStrip.placement, 'card');
    const bar = plantPage('bar', { value: status(3, THREE) });
    assert.equal(bar.ZKTodayStrip.placement, 'bar');
});

test('the pot carries the count, and stops once the day is done', () => {
    const page = plantPage('card', { value: status(2, THREE) });
    const badge = page.document.getElementById('zk-pet-today-badge');
    assert.equal(badge.hidden, false, 'something is waiting, so the pot says so');
    assert.equal(badge.textContent, '3', 'three things left');
    assert.match(badge.getAttribute('title'), /3 things waiting today/);

    const done = plantPage('card', { value: status(5, FIVE) });
    const quiet = done.document.getElementById('zk-pet-today-badge');
    assert.equal(quiet.hidden, true, 'the day is done, so it goes quiet');
    assert.equal(quiet.textContent, '');
});

/* -------------------------------------------------------------- the reward */

test('the reward line appears where the shape can speak, and a reload does not repeat it', () => {
    /* card: a line under the meter, then it goes away on its own */
    const current = { value: status(2, THREE) };
    const card = plantPage('card', current);
    const host = card.__inserted[0];
    const reward = host.querySelector('.zk-today-card-reward');
    assert.equal(reward.hidden, true, 'nothing on the first paint');
    current.value = status(3, THREE);
    card.ZKTodayStrip.refresh();
    assert.equal(reward.hidden, false);
    assert.equal(reward.textContent, 'Nice. That one counts for the plant.');

    /* bar: the band speaks in its own line, then goes back to the count */
    const current2 = { value: status(2, THREE) };
    const bar = plantPage('bar', current2);
    const band = growthCard(bar).querySelector('.zk-today-bar');
    assert.equal(band.classList.contains('is-saying'), false);
    current2.value = status(3, THREE);
    bar.ZKTodayStrip.refresh();
    assert.equal(band.classList.contains('is-saying'), true);
    assert.equal(band.querySelector('.zk-today-bar-line').textContent, 'Nice. That one counts for the plant.');

    /* the same day on a fresh page: the count is already known, so it is quiet */
    const again = plantPage('card', { value: status(3, THREE) });
    assert.equal(again.__inserted[0].querySelector('.zk-today-card-reward').hidden, true,
        'a reload does not repeat the line');
});

test('the Arabic line follows how many are waiting, not how many are done', () => {
    /* one page per state: a rising count would (correctly) put the reward line
       there instead, and this test is about the waiting line itself */
    const cases = [
        [status(0, NONE), '٥ مهام مستنياكم النهارده 🌱'],   /* the room counts in its own numerals */
        [status(4, FIVE), 'مهمة واحدة مستنياكم النهارده 🌱'],
        [status(3, THREE), 'مهمتين مستنياكم النهارده 🌱']
    ];
    cases.forEach(([st, expected]) => {
        const page = plantPage('card', { value: st });
        page.document.documentElement.setAttribute('data-zk-lang', 'ar');
        page.ZKTodayStrip.refresh();
        const host = page.__inserted[0];
        assert.equal(host.querySelector('.zk-today-card-line').textContent, expected);
    });
});

/* ------------------------------------------------------------- the presence

   A stand-in for the Realtime Database: refs, on/set/once, and a store both
   "phones" can share. */
function makeDatabase(store, options = {}) {
    const listeners = [];
    const parts = (p) => String(p || '').split('/').filter(Boolean);
    const get = (p) => parts(p).reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), store);
    const set = (p, v) => {
        const segs = parts(p);
        let node = store;
        for (const k of segs.slice(0, -1)) {
            if (!node[k] || typeof node[k] !== 'object') node[k] = {};
            node = node[k];
        }
        node[segs[segs.length - 1]] = v;
        listeners.slice().forEach((l) => { if (l.path === l.root || l.path.indexOf(l.root) === 0) l.cb({ val: () => get(l.path) }); });
    };
    return {
        ref(p) {
            return {
                on(event, cb, eb) {
                    if (options.denyRead) { if (eb) eb({ code: 'PERMISSION_DENIED' }); return; }
                    listeners.push({ path: p, root: parts(p)[0] + '/' + parts(p)[1], cb });
                    cb({ val: () => get(p) });
                },
                set(value) {
                    if (options.denyWrite) return Promise.reject({ code: 'PERMISSION_DENIED' });
                    set(p, value);
                    return Promise.resolve();
                },
                once() { return Promise.resolve({ val: () => get(p) }); }
            };
        }
    };
}

function presencePage(store, opts = {}) {
    const page = makePage();
    page.SanctuaryEngine = { getActiveUID: () => 'instinct test' };
    page.currentUser = 'instinct test';
    page.currentSide = opts.side || 'A';
    const database = opts.database || makeDatabase(store, opts);
    page.firebase = { apps: [{}], database: () => database };
    page.firebase.database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' } };
    load(page, 'zk-presence.js');
    return { page, database };
}

test('a person marks themselves once, and both phones read the same last time', () => {
    const store = {};
    const database = makeDatabase(store, {});
    const a = presencePage(store, { side: 'A', database });
    a.page.ZekraPresence.markSelf('instinct test');
    assert.ok(store.presence && store.presence['instinct test'] && store.presence['instinct test'].A,
        'the row is written under presence/<vault>/<side>');
    assert.ok(Number(store.presence['instinct test'].A.local) > 0, 'a real time is kept beside the server stamp');

    const b = presencePage(store, { side: 'B', database });
    b.page.ZekraPresence.markSelf('instinct test');

    assert.equal(a.page.ZekraPresence.lastAt('instinct test'), b.page.ZekraPresence.lastAt('instinct test'),
        'the two seats of the room read the same number');
    assert.equal(a.page.ZekraPresence.otherWasThere('instinct test'), true, 'B was here today');
    assert.equal(b.page.ZekraPresence.otherWasThere('instinct test'), true, 'A was here today');
});

test('the other one was here today is false when their last visit was yesterday', () => {
    const yesterday = Date.now() - 26 * 3600 * 1000;
    const store = { presence: { 'instinct test': { B: { at: yesterday, local: yesterday } } } };
    const a = presencePage(store, { side: 'A' });
    assert.equal(a.page.ZekraPresence.otherWasThere('instinct test'), false);
    assert.equal(a.page.ZekraPresence.lastAt('instinct test'), yesterday, 'the time is still known');
});

test('a refused write leaves the room working on its own record', async () => {
    const store = {};
    const a = presencePage(store, { side: 'A', denyWrite: true, denyRead: true });
    a.page.ZekraPresence.markSelf('instinct test');
    await Promise.resolve();
    assert.equal(a.page.ZekraPresence.state().live, false, 'the room knows the shared copy is not there');
    const kept = a.page.__storage['zk_presence_v1_instinct test'];
    assert.ok(Number(kept ? JSON.parse(kept).A : 0) > 0, 'the local record is still kept, so the mood still works');
    assert.equal(a.page.ZekraPresence.lastAt('instinct test') > 0, true);
});

/* ----------------------------------------------------------------- the mood

   The plant's mood, loaded for real, with the shared record underneath it. */
function moodPage(presenceLastAt) {
    const page = makePage();
    page.ZKPlant = {
        counts: () => ({ sunny: 0, hanging: 0 }),
        stateFor: () => ({ stage: 0 }),
        setFace() { }, syncMeter() { }, setResting() { }, setGrowth() { }
    };
    page.ZekraPresence = {
        lastAt: () => presenceLastAt,
        otherWasThere: () => false,
        markSelf() { },
        state: () => ({ A: null, B: null, live: true })
    };
    page.SanctuaryEngine = { getActiveUID: () => 'instinct test' };
    load(page, 'plant-streak.js');
    return page;
}

test('the mood follows the shared record, so two phones agree', () => {
    const now = Date.now();
    const yesterday = now - 30 * 3600 * 1000;

    const bothToday = moodPage(now);
    assert.ok(bothToday.ZKPlantMood, 'the mood module loaded');
    assert.equal(bothToday.ZKPlantMood.mood().name, 'happy', 'someone was here today');

    const quiet = moodPage(yesterday);
    assert.equal(quiet.ZKPlantMood.mood().name, 'sleepy', 'nobody has been here today');
});
