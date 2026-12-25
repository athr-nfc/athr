/* Runs the real code out of vault.html against a real DOM (jsdom), with the
   network stubbed. Nothing here touches Firebase or the live site.
   node tests/escape.test.mjs */
import fs from 'fs';
import { JSDOM } from 'jsdom';

const file = new URL('../vault.html', import.meta.url);
const html = fs.readFileSync(file, 'utf8');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
    if (cond) { pass++; console.log('PASS  ' + name); }
    else { fail++; console.log('FAIL  ' + name + (extra ? '  -> ' + extra : '')); }
}

/* ---------- pull one function out of the page, verbatim ---------- */
function sliceBalanced(start) {
    let i = html.indexOf(start);
    if (i < 0) throw new Error('not found: ' + start);
    let j = i, depth = 0, seen = false;
    while (j < html.length) {
        const c = html[j];
        if (c === '/' && html[j + 1] === '/') { const n = html.indexOf('\n', j); j = n < 0 ? html.length : n; continue; }
        if (c === '/' && html[j + 1] === '*') { const n = html.indexOf('*/', j + 2); j = n < 0 ? html.length : n + 2; continue; }
        if (c === '"' || c === "'") { const q = c; j++; while (j < html.length) { if (html[j] === '\\') { j += 2; continue; } if (html[j] === q) { j++; break; } j++; } continue; }
        if (c === '`') {
            j++;
            while (j < html.length) {
                if (html[j] === '\\') { j += 2; continue; }
                if (html[j] === '`') { j++; break; }
                if (html[j] === '$' && html[j + 1] === '{') { j += 2; let d = 1; while (j < html.length && d > 0) { if (html[j] === '{') d++; else if (html[j] === '}') d--; j++; } continue; }
                j++;
            }
            continue;
        }
        if (c === '{') { depth++; seen = true; }
        else if (c === '}') { depth--; if (seen && depth === 0) { return html.slice(i, j + 1); } }
        j++;
    }
    throw new Error('unbalanced: ' + start);
}
function fn(start) { const t = sliceBalanced(start); return t; }

const helperBlock = (() => {
    const m = html.match(/<script>\s*\(function \(\) \{\s*var ESC_MAP[\s\S]*?<\/script>/);
    if (!m) throw new Error('helper block not found');
    return m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
})();

const dom = new JSDOM('<!doctype html><html><body><div id="users-tree-container"></div><div id="recon-msg-list"></div><input id="recon-input"><p id="recon-status" style="display:none"></p></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://athr-nfc.github.io/athr/vault.html' });
const win = dom.window;
win.eval(helperBlock);
const zkEsc = win.zkEsc, zkSanitizeHtml = win.zkSanitizeHtml;

/* ---------- 1. the escape helper ---------- */
const payload = '<img src=x onerror="alert(1)">';
ok('zkEsc escapes an image tag', zkEsc(payload) === '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;', zkEsc(payload));
ok('zkEsc escapes both quotes', zkEsc(`a"b'c`) === 'a&quot;b&#39;c', zkEsc(`a"b'c`));
ok('zkEsc leaves Arabic alone', zkEsc('يوسف وجودي') === 'يوسف وجودي');
ok('zkEsc turns null into empty', zkEsc(null) === '' && zkEsc(undefined) === '');

/* ---------- 2. the story sanitizer ---------- */
const dirty = '<b>hello</b><img src=x onerror="alert(1)"><script>alert(2)</scr' + 'ipt><span style="color:red">red</span><a href="javascript:alert(3)">x</a>';
const clean = zkSanitizeHtml(dirty);
ok('sanitizer keeps <b>', /<b>hello<\/b>/.test(clean), clean);
ok('sanitizer removes the image and its handler', !/<img/i.test(clean) && !/onerror/i.test(clean), clean);
ok('sanitizer removes script content', !/alert\(2\)/.test(clean), clean);
ok('sanitizer keeps a plain colour style', /color:red/.test(clean), clean);
ok('sanitizer drops a javascript: link', !/javascript:/i.test(clean), clean);
ok('sanitizer drops on* attributes anywhere', !/\son[a-z]+\s*=/i.test(zkSanitizeHtml('<div onclick="x()">a</div>')), zkSanitizeHtml('<div onclick="x()">a</div>'));
ok('sanitizer keeps the editor markup', /<span class="uppercase/.test(zkSanitizeHtml('<span class="uppercase text-pink-500">A</span>')));
console.log(`\n${pass} passed, ${fail} failed (part 1)`);

/* ================= part 2: the page's own functions ================= */
const evil = '<img src=x onerror="alert(1)">';
let captured = null;

function snapOf(obj) { return { val: () => obj, forEach: (fn) => Object.keys(obj || {}).forEach(k => fn({ key: k, val: () => obj[k] })) }; }

/* ---- the console's vault list ---- */
win.firebase = { apps: [{}], auth: () => ({ currentUser: { email: 'admin_zekra_9454@zekra.com' } }) };
win.firebaseData = {
    ref(path) {
        return {
            once: async () => {
                if (path === 'users') return snapOf({ 'vaultA': { settings: { dualAuth: { a_u: evil, b_u: evil, a_pv: 'x' }, vaultName: evil } } });
                return snapOf({});
            }
        };
    },
    goOffline() { }, goOnline() { }
};
win.SanctuaryEngine = { MASTER_EMAIL: 'admin_zekra_9454@zekra.com', loadMasterConfig: async () => { }, syncAllVaultsToLookup: async () => { } };
win.getPresenceStatus = async () => 'offline';
win.getDeviceCount = async () => 0;
win.getLastSeen = async () => 'never';
win.eval('window.toggleUserTree=function(){};window.openSuperAdminPanel=function(){};window.deleteUserAccount=function(){};window.copyToClipboard=function(){};window.viewUserSide=function(){};window.editUserSide=function(){};window.zkCardEnsureAndCopy=function(){};');
win.eval(fn('window.loadMasterUsers = function() {'));
await win.loadMasterUsers();
await new Promise(r => setTimeout(r, 1200));
const tree = win.document.getElementById('users-tree-container').innerHTML;
ok('console: hostile name does not become an element', !/<img/i.test(tree), tree.slice(0, 200));
ok('console: hostile name is shown as text', /&lt;img/.test(tree), 'no escaped text found');
const probe = win.document.createElement('div');
probe.innerHTML = tree;
const badAttrs = [...probe.querySelectorAll('*')].filter(el => [...el.attributes].some(a => /^on/i.test(a.name)));
ok('console: no event-handler attribute survives', badAttrs.length === 0 && probe.querySelectorAll('img').length === 0, badAttrs.length + ' element(s) with a handler');
ok('console: the vault row still renders', /data-vault-row=/.test(tree) && /Parent A/.test(tree), 'len=' + tree.length + ' head=' + tree.slice(0, 120));

/* ---- the reconciliation board ---- */
win.currentUser = 'yousif';
win.currentRole = 'master';
win.currentSide = 'A';
win.currentDisplayName = 'Yousif';
win.ref = (db, path) => ({ path });
win.onValue = (r, cb) => { captured = { path: r.path, cb }; };
win.eval('var currentUser=window.currentUser, currentRole=window.currentRole, currentSide=window.currentSide, currentDisplayName=window.currentDisplayName;');
win.eval(fn('window.zkReconSay = function (msg) {'));
win.eval(fn('function zkReconFolder() {'));
win.eval(fn('function zkReconPath() {'));
win.eval(fn('function listenReconciliation() {'));
win.eval('listenReconciliation()');
ok('board: with no vault open the board says so', /Open a vault first/.test(win.document.getElementById('recon-msg-list').innerHTML));
win.sessionStorage.setItem('zekra_master_view_uid', 'vaultA');
win.eval('listenReconciliation()');
ok('board: with a vault open, the path is that vault folder', captured.path === 'users/vaultA/reconciliation_board', captured.path);
captured.cb({ val: () => ({ m1: { t: evil, u: evil, displayName: evil, ts: 1 } }) });
const board = win.document.getElementById('recon-msg-list').innerHTML;
ok('board: a message with markup is shown as text', !/<img/i.test(board) && /&lt;img/.test(board), board);

/* ---- sending a message that is refused ---- */
win.sessionStorage.setItem('zekra_master_view_uid', 'vaultA');
win.firebaseData = { ref: () => ({}) };
let pushedPath = null;
win.push = (r, data) => { pushedPath = r.path; return Promise.reject(new Error('permission_denied')); };
win.eval('var push=window.push;');
win.eval(fn('window.sendReconMsg = function () {'));
const input = win.document.getElementById('recon-input');
input.value = 'hello there';
win.eval('sendReconMsg()');
await new Promise(r => setTimeout(r, 50));
ok('send: the master writes to the vault folder', pushedPath === 'users/vaultA/reconciliation_board', pushedPath);
ok('send: a refused message keeps its words in the box', input.value === 'hello there', input.value);
const status = win.document.getElementById('recon-status');
ok('send: the refusal is shown on the board', status.style.display === 'block' && /Not saved/.test(status.textContent), status.textContent);

/* ---- a cloud save that is refused, then one that lands ---- */
let rejectWrites = true;
win.firebase = { apps: [{}], database: Object.assign(() => ({ ref: (p) => ({ update: async () => { if (rejectWrites) throw new Error('permission_denied'); }, set: async () => { } }) }), { ServerValue: { TIMESTAMP: 1 } }) };
win.SanctuaryEngine = { getActiveUID: () => 'vaultA', ensureAuth: async () => { } };
win.currentUser = 'yousif';
win._syncingFromCloud = false;
win.__zkVaultLoaded = true;
win.__zkLastSent = {};
win.vaultState = { n: 'our room' };
win.__zkDiffPayload = (prev, next) => ({ n: next.n });
win.buildUI = () => { };
const pushToCloud = win.eval('(function(){' + fn('const pushToCloud = async () => {') + '; return pushToCloud; })()');
const bad = await pushToCloud();
ok('save: a refused write reports itself', bad && bad.ok === false && bad.reason === 'error', JSON.stringify(bad && { ok: bad.ok, reason: bad.reason }));
const banner = win.document.getElementById('zk-save-banner');
ok('save: the screen says it is not saved', banner && banner.style.display === 'block' && /Not saved/.test(banner.textContent), banner && banner.textContent);
ok('save: the change is kept for the next open', !!win.zkUnsaved.read('vaultA') && win.zkUnsaved.read('vaultA').n === 'our room', JSON.stringify(win.zkUnsaved.read('vaultA')));
rejectWrites = false;
const good = await pushToCloud();
ok('save: a write that lands reports success', good && good.ok === true, JSON.stringify(good && { ok: good.ok, changed: good.changed }));
ok('save: success clears what was waiting', win.zkUnsaved.read('vaultA') === null);
ok('save: success takes the banner away', banner.style.display === 'none', banner.style.display);

/* ---- the note writer ---- */
win.firebaseData = { ref: () => ({ push: () => ({ key: 'k1' }), set: async () => { throw new Error('permission_denied'); } }) };
win.zkSaveState.pending = false;
const safeFbWrite = win.eval('(function(){' + fn('async function safeFbWrite(cardId, subPath, payload, method') + '; return safeFbWrite; })()');
const noteKey = await safeFbWrite('vaultA', 'notes', { text: 'a note' }, 'push');
ok('note: a refused save does not pretend it has a key', noteKey === null, String(noteKey));
ok('note: the refusal is on screen', win.zkSaveState.pending === true);

console.log(`\n${pass} passed, ${fail} failed (total)`);
process.exit(fail ? 1 : 0);
