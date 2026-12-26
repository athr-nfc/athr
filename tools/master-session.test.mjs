/* The two engine rules, run against the shipped file with a fake database.
   Run: node --test tools/master-session.test.mjs

   1. A master session must not write a device row into a room. The couple sees
      those rows on their own Account page, address included.
   2. A name in the sign-in index must not be taken from the room that holds it
      by a room that holds nothing.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

function storeApi(store) {
    function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
    function parts(p) { return String(p || '').split('/').filter(Boolean); }
    function get(p) {
        let cur = store;
        for (const k of parts(p)) { if (cur == null || typeof cur !== 'object') return null; cur = cur[k]; }
        return cur === undefined ? null : cur;
    }
    function setAt(p, value) {
        const ks = parts(p);
        if (!ks.length) { Object.keys(store).forEach(k => delete store[k]); Object.assign(store, clone(value) || {}); return; }
        let cur = store;
        for (let i = 0; i < ks.length - 1; i++) { if (typeof cur[ks[i]] !== 'object' || cur[ks[i]] === null) cur[ks[i]] = {}; cur = cur[ks[i]]; }
        if (value === null || value === undefined) delete cur[ks[ks.length - 1]];
        else cur[ks[ks.length - 1]] = clone(value);
    }
    const writes = [];
    function ref(p) {
        const self = {
            key: parts(p).pop() || '',
            once: () => (store.__refuse && store.__refuse.indexOf(p) >= 0)
                ? Promise.reject(Object.assign(new Error('permission denied'), { code: 'PERMISSION_DENIED' }))
                : Promise.resolve({ val: () => clone(get(p)) || null, forEach(fn) { const o = get(p) || {}; Object.keys(o).forEach(k => fn({ key: k, val: () => o[k] })); } }),
            set: (v) => { writes.push({ path: p, value: clone(v) }); setAt(p, v); return Promise.resolve(); },
            update: (obj) => { writes.push({ path: p, value: clone(obj) }); Object.keys(obj || {}).forEach(k => setAt(p ? p + '/' + k : k, obj[k])); return Promise.resolve(); },
            remove: () => { writes.push({ path: p, value: null }); setAt(p, null); return Promise.resolve(); },
            push: (v) => { const id = '-p' + (writes.length + 1); writes.push({ path: p + '/' + id, value: clone(v) }); if (v !== undefined) setAt(p + '/' + id, v); return { key: id, set: (x) => { writes.push({ path: p + '/' + id, value: clone(x) }); setAt(p + '/' + id, x); return Promise.resolve(); }, catch() { } }; },
            limitToLast: () => ref(p),
            on() { }, off() { }, orderByChild: () => ref(p)
        };
        return self;
    }
    return { ref, writes, get };
}

function boot(store, currentUser) {
    const db = storeApi(store);
    const sandbox = {
        console: { log() { }, warn() { }, error() { }, debug() { }, info() { } },
        setTimeout, clearTimeout, setInterval, clearInterval, Promise, JSON, Date, Math, Object, Array,
        String, Number, Boolean, Error, encodeURIComponent, decodeURIComponent, isNaN, parseInt, parseFloat,
        URLSearchParams, TextEncoder, TextDecoder
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 10) Chrome/120 Mobile' };
    sandbox.location = { href: 'https://athr-nfc.github.io/athr/vault.html', search: '', hash: '', pathname: '/athr/vault.html', hostname: 'athr-nfc.github.io', protocol: 'https:', origin: 'https://athr-nfc.github.io' };
    const mkStorage = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
    sandbox.localStorage = mkStorage();
    sandbox.sessionStorage = mkStorage();
    sandbox.document = {
        getElementById: () => null,
        querySelector: () => null, querySelectorAll: () => [],
        createElement: () => ({ style: {}, setAttribute() { }, appendChild() { }, addEventListener() { }, innerHTML: '', classList: { add() { }, remove() { }, toggle() { } } }),
        addEventListener() { }, body: { appendChild() { } }, head: { appendChild() { } }, documentElement: { setAttribute() { }, getAttribute: () => null }
    };
    sandbox.crypto = { getRandomValues: (a) => a };
    sandbox.firebase = {
        database: () => ({ ref: db.ref, goOffline() { }, goOnline() { } }),
        auth: () => ({
            currentUser,
            setPersistence: () => Promise.resolve(),
            signInWithEmailAndPassword: () => Promise.reject(new Error('no sign-in in a test'))
        }),
        initializeApp: () => sandbox.firebase
    };
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(root, 'lookup-sync.js'), 'utf8'), ctx, { filename: 'lookup-sync.js' });
    vm.runInContext(fs.readFileSync(path.join(root, 'sanctuary-engine.js'), 'utf8'), ctx, { filename: 'sanctuary-engine.js' });
    return { ctx, db, sandbox };
}

function room(a, b, devices) {
    const sessions = {};
    for (let i = 0; i < (devices || 0); i++) sessions['dev' + i] = { at: 1, lastSeen: 2, side: 'A', device: 'iPhone', platform: 'iOS', email: 'x@zekra.app' };
    return { settings: { dualAuth: { a_u: a, b_u: b, a_pv: 'v', b_pv: 'v' }, authEmails: { a: 'a@zekra.app', b: 'b@zekra.app' } }, sessions };
}

test('a master session writes no device row into a room that is not his', async () => {
    const store = { users: { Radwan: room('Youssef', 'Jana', 1) } };
    const { ctx, db } = boot(store, { email: 'admin_zekra_9454@zekra.com', uid: 'm1' });
    const wrote = await vm.runInContext('SanctuaryEngine.recordSession("Radwan","A")', ctx);
    assert.equal(wrote, false);
    const sessions = (db.get('users/Radwan/sessions') || {});
    assert.equal(Object.keys(sessions).length, 1, 'only the row that was already there');
});

test('a partner session still writes its device row', async () => {
    const store = { users: { Radwan: room('Youssef', 'Jana', 0) } };
    const { ctx, db } = boot(store, { email: 'youssefradwan@zekra.app', uid: 'u1' });
    const wrote = await vm.runInContext('SanctuaryEngine.recordSession("Radwan","A")', ctx);
    assert.equal(wrote, true);
    assert.equal(Object.keys(db.get('users/Radwan/sessions') || {}).length, 1);
});

test('a master session DOES write its row in the master own room', async () => {
    /* his own room lists his address, so his own phone must appear in his own
       device list - a man looking at his devices and not seeing his phone is a
       new bug we would have created while fixing an old one */
    const own = room('Yossif', 'Jody', 0);
    own.settings.authEmails = { a: 'yossif@zekra.app', b: 'jody@zekra.app', google: 'admin_zekra_9454@zekra.com' };
    const store = { users: { jojoo: own } };
    const { ctx, db } = boot(store, { email: 'admin_zekra_9454@zekra.com', uid: 'm1' });
    const wrote = await vm.runInContext('SanctuaryEngine.recordSession("jojoo","A")', ctx);
    assert.equal(wrote, true);
    const rows = db.get('users/jojoo/sessions') || {};
    assert.equal(Object.keys(rows).length, 1);
    assert.equal(Object.values(rows)[0].email, 'admin_zekra_9454@zekra.com');
});

test('a master session writes nothing when the room address list cannot be read', async () => {
    const store = { users: { Radwan: room('Youssef', 'Jana', 1) }, __refuse: ['users/Radwan/settings/authEmails'] };
    const { ctx, db } = boot(store, { email: 'admin_zekra_9454@zekra.com', uid: 'm1' });
    const wrote = await vm.runInContext('SanctuaryEngine.recordSession("Radwan","A")', ctx);
    assert.equal(wrote, false);
    assert.equal(Object.keys(db.get('users/Radwan/sessions') || {}).length, 1, 'only the row already there');
});

test('the console sync cannot take a name from the room that holds it', async () => {
    const store = {
        users: { Radwan: room('Youssef', 'Jana', 7), janjona: room('Janjona', 'Youssef', 0) },
        admin_recovery: { partner_lookup: { youssef: { folder: 'janjona', side: 'B', name: 'Youssef' } } }
    };
    const { ctx, db } = boot(store, { email: 'admin_zekra_9454@zekra.com', uid: 'm1' });
    await vm.runInContext('SanctuaryEngine.syncAllVaultsToLookup()', ctx);
    const row = db.get('admin_recovery/partner_lookup/youssef');
    assert.equal(row.folder, 'janjona', 'unchanged: the room that holds it keeps it');
    const report = vm.runInContext('SanctuaryEngine.lookupSync', ctx);
    assert.ok(report && report.conflicts.length >= 1, 'the clash is reported');
    assert.ok(report.conflicts.some(c => c.key === 'youssef'));
});

test('after a person moves the name, the empty room cannot take it back', async () => {
    const store = {
        users: { Radwan: room('Youssef', 'Jana', 7), janjona: room('Janjona', 'Youssef', 0) },
        admin_recovery: { partner_lookup: { youssef: { folder: 'Radwan', side: 'A', name: 'Youssef' } } }
    };
    const { ctx, db } = boot(store, { email: 'admin_zekra_9454@zekra.com', uid: 'm1' });
    await vm.runInContext('SanctuaryEngine.syncAllVaultsToLookup()', ctx);
    assert.equal(db.get('admin_recovery/partner_lookup/youssef').folder, 'Radwan');
});

test('a name nobody holds is still indexed, and a dead room frees its keys', async () => {
    const store = {
        users: { omar: room('Omar', 'Layla', 2) },
        admin_recovery: { partner_lookup: { omar: { folder: 'deletedroom', side: 'A', name: 'Omar' } } }
    };
    const { ctx, db } = boot(store, { email: 'admin_zekra_9454@zekra.com', uid: 'm1' });
    await vm.runInContext('SanctuaryEngine.syncAllVaultsToLookup()', ctx);
    assert.equal(db.get('admin_recovery/partner_lookup/omar').folder, 'omar');
    assert.equal(db.get('admin_recovery/partner_lookup/layla').folder, 'omar');
});
