#!/usr/bin/env node
/* ==========================================================================
   The sketchbook's versions, proved headlessly.

       node tools/journal-versions/run.mjs

   No browser, no network, no real database. The shipped journal-versions.js
   is loaded into a sandbox with a Realtime Database stand-in (the same one the
   safety check uses), a test vault with two partners, and a page that already
   has text on it - the state every real vault is in on the day this ships.

   Every scenario then looks at what the stand-in database actually holds, and
   the published rules in database.rules.json are read out of the file and
   evaluated as written, so "a version can be created or deleted but never
   rewritten" is checked against the rule text itself rather than a promise
   in a comment.

   What this does NOT prove: that the Firebase server applies those rules the
   way the emulator would (no emulator here), and that the real page paints a
   restored version (that is the page's own listener, which this file does not
   run). Both are said plainly in the PR.
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');

const VAULT = 'qa-journal-versions';
const PAGE = 1;
const PAGE_PATH = `users/${VAULT}/journal/page_${PAGE}`;
const VERSIONS_PATH = `users/${VAULT}/journal_versions/page_${PAGE}`;

/* --- a page that is already written in ---------------------------------- */

const EXISTING = {
    type: 'شقة جديدة، وقهوة على البلكونة',
    draw: '',
    font: 'f-cur',
    updatedAt: Date.UTC(2026, 11, 20, 18, 4, 0),
    lastEditor: 'B',
    lastEditorTabId: 'tab_old_1'
};

const fixtures = {
    [`users/${VAULT}/settings/dualAuth`]: { a_u: 'Omar', b_u: 'Layla' },
    [`users/${VAULT}/settings/authEmails`]: { a: 'u_omar@zekra.app', b: 'u_layla@zekra.app' },
    [PAGE_PATH]: EXISTING,
    [`cards/${VAULT}/journal/page_${PAGE}`]: EXISTING
};

/* --- a page's furniture, enough for the module to start ----------------- */

function makeDom() {
    const registry = new Map();

    function element(tag) {
        const e = {
            tagName: tag,
            children: [],
            style: {},
            className: '',
            innerHTML: '',
            textContent: '',
            title: '',
            type: '',
            _id: '',
            classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
            setAttribute() {},
            getAttribute() { return null; },
            appendChild(c) { this.children.push(c); if (c && c._id) registry.set(c._id, c); return c; },
            insertBefore(c) { this.children.push(c); if (c && c._id) registry.set(c._id, c); return c; },
            addEventListener() {},
            removeEventListener() {},
            querySelector() { return null; },
            querySelectorAll() { return []; },
            focus() {}
        };
        Object.defineProperty(e, 'id', {
            get() { return this._id; },
            set(v) { this._id = v; registry.set(v, this); }
        });
        return e;
    }

    const header = element('div');
    const syncStatus = element('span');
    syncStatus.id = 'journal-sync-status';
    syncStatus.parentNode = header;
    header.appendChild(syncStatus);

    const pageNum = element('span');
    pageNum.id = 'journal-page-num';
    pageNum.textContent = 'Page ' + PAGE;

    registry.set('journal-sync-status', syncStatus);
    registry.set('journal-page-num', pageNum);

    const body = element('body');
    body.appendChild = function (c) { this.children.push(c); return c; };

    return {
        registry,
        document: {
            readyState: 'complete',
            body,
            getElementById(id) { return registry.get(id) || null; },
            createElement: element,
            querySelector() { return null; },
            addEventListener() {}
        }
    };
}

/* --- the sandbox -------------------------------------------------------- */

const dom = makeDom();
const sandbox = {
    console,
    setTimeout, clearTimeout, setInterval, clearInterval,
    Promise, JSON, Date, Math, Object, Array, String, Number, Boolean, Error,
    encodeURIComponent, decodeURIComponent, isNaN, parseInt, parseFloat,
    document: dom.document
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.navigator = { vibrate() {} };
const ctx = vm.createContext(sandbox);

vm.runInContext(fs.readFileSync(path.join(root, 'tools/safety-check/mock-firebase.js'), 'utf8'), ctx, { filename: 'mock-firebase.js' });
vm.runInContext('ZKMock.create(' + JSON.stringify(fixtures) + ', "ok")', ctx);
vm.runInContext('window.firebaseData = window.firebase.database()', ctx);

vm.runInContext(`
    window.SanctuaryEngine = { getActiveUID: function () { return ${JSON.stringify(VAULT)}; } };
    window.currentUser = ${JSON.stringify(VAULT)};
    window.currentSide = 'A';
    window.__zkPartnerNames = { a: 'Omar', b: 'Layla' };
    window.vaultState = { parentA_name: 'Omar', parentB_name: 'Layla' };
`, ctx);

vm.runInContext(fs.readFileSync(path.join(root, 'journal-versions.js'), 'utf8'), ctx, { filename: 'journal-versions.js' });

/* --- helpers ------------------------------------------------------------ */

const tick = () => new Promise(r => setTimeout(r, 5));

function get(p) {
    const parts = String(p).split('/').filter(Boolean);
    let cur = vm.runInContext('window.__mock.store', ctx);
    for (const part of parts) {
        if (cur === null || typeof cur !== 'object' || !Object.prototype.hasOwnProperty.call(cur, part)) return null;
        cur = cur[part];
    }
    return cur === undefined ? null : JSON.parse(JSON.stringify(cur));
}

function rows() {
    const bucket = get(VERSIONS_PATH) || {};
    return Object.keys(bucket).sort().map(k => Object.assign({ key: k }, bucket[k]));
}

function newestFirst() {
    return rows().sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
}

function save(payload, side) {
    return vm.runInContext(
        'window.zkJournalVersions.savePayload(' + JSON.stringify(VAULT) + ', ' + PAGE + ', ' + JSON.stringify(payload) + ')',
        ctx
    ).then(() => tick());
}

function payloadFor(text, side, extra) {
    return Object.assign({
        type: text, draw: '', font: 'f-cur', updatedAt: Date.now(),
        lastEditor: side, lastEditorTabId: 'tab_' + side + '_' + Math.random().toString(36).slice(2, 6)
    }, extra || {});
}

let failed = 0, ran = 0;
function check(name, ok, detail) {
    ran++;
    if (!ok) failed++;
    console.log((ok ? 'PASS  ' : 'FAIL  ') + name);
    if (detail) console.log('      ' + detail);
}

/* --- 1. the text already on the page becomes the first version ---------- */

const before = get(PAGE_PATH);
const seeded = await vm.runInContext('window.zkJournalVersions.seedIfNeeded(' + JSON.stringify(VAULT) + ', ' + PAGE + ')', ctx);
await tick();

const afterSeed = get(PAGE_PATH);
const seedRows = rows();
check('existing text is filed as the first version',
    seeded === true && seedRows.length === 1 && seedRows[0].key === '0000000000000_seed',
    `rows: ${seedRows.map(r => r.key).join(', ') || 'none'}`);
check('the page itself is not rewritten by seeding',
    JSON.stringify(before) === JSON.stringify(afterSeed),
    'page record byte-identical before and after');
check('the first version carries the author and the time',
    seedRows[0] && seedRows[0].name === 'Layla' && seedRows[0].by === 'B' && seedRows[0].at === EXISTING.updatedAt && seedRows[0].kind === 'seed',
    seedRows[0] ? `${seedRows[0].name} (${seedRows[0].by}), kind=${seedRows[0].kind}, at=${seedRows[0].at}` : 'no row');
check('the first version holds the text that was there',
    seedRows[0] && seedRows[0].type === EXISTING.type,
    seedRows[0] ? JSON.stringify(seedRows[0].type).slice(0, 60) : 'no row');

/* a second partner opening the same page cannot file a second copy */
const again = await vm.runInContext('window.zkJournalVersions.seedIfNeeded(' + JSON.stringify(VAULT) + ', ' + PAGE + ')', ctx);
await tick();
check('seeding twice leaves one first version', again === false && rows().length === 1,
    `rows after a second seed: ${rows().length}`);

/* --- 2. each partner saves --------------------------------------------- */

vm.runInContext("window.currentSide = 'A'", ctx);
await save(payloadFor('قهوة الصبح مع بعض', 'A'));
let list = newestFirst();
check('a save by one partner is stored with their name',
    list[0].name === 'Omar' && list[0].by === 'A' && list[0].kind === 'save' && list[0].type === 'قهوة الصبح مع بعض',
    `${list[0].name} · ${list[0].kind} · ${JSON.stringify(list[0].type).slice(0, 40)}`);
check('the page shows what they saved',
    (get(PAGE_PATH) || {}).type === 'قهوة الصبح مع بعض',
    JSON.stringify((get(PAGE_PATH) || {}).type));

vm.runInContext("window.currentSide = 'B'", ctx);
await save(payloadFor('وأنا كتبت حاجة تانية', 'B'));
list = newestFirst();
check('a save by the other partner is stored with their name',
    list[0].name === 'Layla' && list[0].by === 'B' && list[0].type === 'وأنا كتبت حاجة تانية',
    `${list[0].name} · ${list[0].kind}`);
check('the first partner\'s words are still in the list',
    list.some(r => r.type === 'قهوة الصبح مع بعض'),
    list.map(r => r.name + ':' + (r.type || '').slice(0, 12)).join(' | '));
check('three versions now: the original, then one each',
    list.length === 3 && list.map(r => r.kind).sort().join(',') === 'save,save,seed',
    `${list.length} rows: ${list.map(r => r.kind).join(',')}`);

/* --- 3. both save at the same moment ----------------------------------- */

vm.runInContext("window.currentSide = 'A'", ctx);
const a = save(payloadFor('كلام من عمر في نفس اللحظة', 'A'));
vm.runInContext("window.currentSide = 'B'", ctx);
const b = save(payloadFor('وكلام من ليلى في نفس اللحظة', 'B'));
await Promise.all([a, b]);
await tick();

list = newestFirst();
check('two saves at the same moment both keep their copy',
    list.some(r => r.type === 'كلام من عمر في نفس اللحظة') && list.some(r => r.type === 'وكلام من ليلى في نفس اللحظة'),
    list.slice(0, 4).map(r => r.name + ':' + (r.type || '').slice(0, 14)).join(' | '));
check('the page holds one of the two, and the other is not lost',
    ['كلام من عمر في نفس اللحظة', 'وكلام من ليلى في نفس اللحظة'].includes((get(PAGE_PATH) || {}).type),
    'page: ' + (get(PAGE_PATH) || {}).type);

/* --- 4. restoring an older version ------------------------------------- */

const wanted = newestFirst().filter(r => r.type === 'قهوة الصبح مع بعض')[0];
const rowsBeforeRestore = rows().length;
vm.runInContext("window.currentSide = 'B'", ctx);
await vm.runInContext('window.zkJournalVersions.restore(' + JSON.stringify(wanted.key) + ')', ctx);
await tick();
await tick();

const page = get(PAGE_PATH) || {};
list = newestFirst();
check('restore puts the old text back on the page',
    page.type === 'قهوة الصبح مع بعض',
    JSON.stringify(page.type));
check('restore keeps everything that was there before it',
    rows().length === rowsBeforeRestore + 1 && list.some(r => r.type === 'كلام من عمر في نفس اللحظة') && list.some(r => r.type === 'وكلام من ليلى في نفس اللحظة'),
    `${rowsBeforeRestore} → ${rows().length} versions`);
check('the restore is recorded, with who did it and what it came from',
    list[0].kind === 'restore' && list[0].by === 'B' && list[0].from === wanted.key && list[0].name === 'Layla',
    `${list[0].kind} by ${list[0].name} from ${String(list[0].from).slice(0, 18)}…`);
check('the page record keeps the shape the room already reads',
    JSON.stringify(Object.keys(page).sort()) === JSON.stringify(['draw', 'font', 'lastEditor', 'lastEditorTabId', 'type', 'updatedAt']),
    Object.keys(page).sort().join(','));
check('a restore does not claim to be the page\'s own tab',
    /^zkjv_restore_/.test(String(page.lastEditorTabId || '')),
    String(page.lastEditorTabId));

/* --- 5. the cap --------------------------------------------------------- */

const CAP = vm.runInContext('window.zkJournalVersions.cap', ctx);
for (let i = 0; i < CAP + 8; i++) {
    vm.runInContext("window.currentSide = '" + (i % 2 ? 'A' : 'B') + "'", ctx);
    await save(payloadFor('سطر رقم ' + i, i % 2 ? 'A' : 'B'));
}
await tick();
const capped = rows();
check('a page keeps at most ' + CAP + ' versions', capped.length <= CAP, `${capped.length} versions after ${CAP + 8} more saves`);
check('the newest saves are the ones kept',
    newestFirst().slice(0, 3).every(r => /^سطر رقم /.test(r.type || '')),
    newestFirst().slice(0, 3).map(r => r.type).join(' | '));
check('the cap drops from the oldest end, not the newest',
    !newestFirst().some(r => r.type === 'قهوة الصبح مع بعض'),
    'the earliest text has aged out of a 40-version page');

/* --- 6. a save that changes nothing stores nothing --------------------- */

const countBefore = rows().length;
const same = payloadFor('سطر رقم ' + (CAP + 7), 'A');
await save(same);
check('saving the same content again does not add a version', rows().length === countBefore,
    `${countBefore} → ${rows().length}`);

const emptyCount = rows().length;
await save(payloadFor('', 'A'));
check('a blank page writes the page but no version', rows().length === emptyCount,
    `${emptyCount} → ${rows().length}`);

/* --- 7. nothing is written outside the page and its versions ----------- */

const writes = vm.runInContext('window.__mock.writes.map(w => w.path)', ctx);
const stray = writes.filter(p => p !== '' && p !== '/' && !new RegExp('^users/' + VAULT + '/journal(_versions)?/').test(p));
check('every write stays inside this vault\'s journal', stray.length === 0,
    stray.length ? stray.slice(0, 5).join(', ') : `${writes.length} writes, all under users/${VAULT}/journal`);

/* --- 8. the published rules, read out of the file ---------------------- */

const rules = JSON.parse(fs.readFileSync(path.join(root, 'database.rules.json'), 'utf8')).rules;
const rowRules = rules.users['$folder'].journal_versions['$page']['$key'];
const writeRule = rowRules['.write'];
const validateRule = rowRules['.validate'];

function evalRule(src, ctx2) {
    const leaf = { val() { return undefined; }, child() { return leaf; } };
    const rootStub = { child() { return leaf; } };
    const fn = new Function('auth', 'root', 'data', 'newData', 'return (' + src + ');');
    return !!fn(ctx2.auth, rootStub, ctx2.data, ctx2.newData);
}
const PARTNER = { auth: { token: { email: 'u_omar@zekra.app' } } };
const MASTER = { auth: { token: { email: 'admin_zekra_9454@zekra.com' } } };
const present = { exists: () => true, val: () => 'x', child: () => present, hasChildren: () => true };
const absent = { exists: () => false, val: () => null, child: () => absent, hasChildren: () => false };

check('a partner may create a version',
    evalRule(writeRule, { ...PARTNER, data: absent, newData: present }) === true, 'data absent, newData present');
check('a partner may not rewrite a version that exists',
    evalRule(writeRule, { ...PARTNER, data: present, newData: present }) === false, 'data present, newData present');
check('a partner may drop an old version (the cap needs it)',
    evalRule(writeRule, { ...PARTNER, data: present, newData: absent }) === true, 'data present, newData absent');
check('the master keeps full access to a version row',
    evalRule(writeRule, { ...MASTER, data: present, newData: present }) === true, 'master overwrite allowed');

function rowCtx(row) {
    const at = (k) => {
        const v = row[k];
        if (v === undefined) return absent;
        return {
            exists: () => true, val: () => v,
            isNumber: () => typeof v === 'number',
            isString: () => typeof v === 'string',
            child: (c) => at(c)
        };
    };
    return {
        auth: PARTNER.auth, data: absent,
        newData: {
            exists: () => true, hasChildren: (keys) => keys.every(k => row[k] !== undefined),
            child: (c) => at(c), isNumber: () => false, isString: () => false, val: () => null
        }
    };
}
const goodRow = { at: Date.now(), kind: 'save', by: 'A', name: 'Omar', type: 'hi', draw: '', font: 'f-cur' };
check('the rule accepts a real version row', evalRule(validateRule, rowCtx(goodRow)) === true, JSON.stringify(goodRow).slice(0, 60));
check('the rule refuses a row with no author', evalRule(validateRule, rowCtx({ ...goodRow, name: undefined })) === false, 'name missing');
check('the rule refuses an invented kind', evalRule(validateRule, rowCtx({ ...goodRow, kind: 'whatever' })) === false, "kind 'whatever'");
check('the rule refuses a huge page of text', evalRule(validateRule, rowCtx({ ...goodRow, type: 'x'.repeat(25000) })) === false, '25000 characters');

/* --- the tally ---------------------------------------------------------- */

console.log('');
console.log(failed === 0 ? `all ${ran} checks passed` : `${failed} of ${ran} checks failed`);
process.exit(failed === 0 ? 0 : 1);
