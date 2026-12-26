/* The hang, proved without a browser.

   Switching the room's language on froze the page: apply() wrote text, the
   observer saw the write, the observer called apply(), which wrote again. Two
   things fed it - an unconditional write to the switch button on every pass,
   and a lookup that a written value could not satisfy.

   This runs the real room-lang.js against a small DOM of our own and counts
   every text write. The second pass must write nothing at all: that is what
   "idempotent" means here, and it is the property whose absence hung the page.

   Run: node --test tools/room-lang-nohang.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

/* ---------------------------------------------------------------- mini DOM */
let writes = 0;

class El {
    constructor(tag, id, text) {
        this.tagName = String(tag).toUpperCase();
        this.id = id || '';
        this.attrs = {};
        this.childNodes = text === undefined ? [] : [String(text)];
        this.parent = null;
    }
    get children() { return this.childNodes.filter((n) => n instanceof El); }
    get textContent() { return this.childNodes.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set textContent(v) {
        /* every assignment counts, not only one that changes the text: in a
           browser setting textContent replaces the child nodes, so the
           observer fires even when the string is identical - which is exactly
           how an unconditional write becomes a loop */
        writes++;
        this.childNodes = [String(v)];
    }
    appendChild(el) { el.parent = this; this.childNodes.push(el); return el; }
    addEventListener() { }
    removeEventListener() { }
    set type(v) { this._type = v; }
    get type() { return this._type || ''; }
    set className(v) { this.attrs['class'] = v; }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    removeAttribute(k) { delete this.attrs[k]; }
    matches(sel) { return matchesGroup(this, sel); }
    closest(sel) {
        let n = this;
        while (n) { if (n.matches && n.matches(sel)) return n; n = n.parent; }
        return null;
    }
    querySelectorAll(sel) {
        const out = [];
        const walk = (node) => {
            node.children.forEach((c) => { if (matchesGroup(c, sel)) out.push(c); walk(c); });
        };
        walk(this);
        return out;
    }
}

function parseSimple(part) {
    part = part.trim();
    const out = { tag: null, id: null, attrs: [] };
    const m = part.match(/^([a-zA-Z][a-zA-Z0-9]*)?((?:[#\[][^\]]*\]?)*)$/);
    if (!m) return out;
    if (m[1]) out.tag = m[1].toUpperCase();
    const rest = m[2] || '';
    const idm = rest.match(/#([A-Za-z0-9_-]+)/);
    if (idm) out.id = idm[1];
    const attrRe = /\[([A-Za-z0-9_-]+)(?:([\^]?=)"([^"]*)")?\]/g;
    let a;
    while ((a = attrRe.exec(rest))) out.attrs.push({ name: a[1], op: a[2] || null, value: a[3] });
    return out;
}

function matchesSimple(el, part) {
    const s = parseSimple(part);
    if (s.tag && el.tagName !== s.tag) return false;
    if (s.id && el.id !== s.id) return false;
    for (const a of s.attrs) {
        const v = el.getAttribute(a.name);
        if (v === null) return false;
        if (a.op === '=' && v !== a.value) return false;
        if (a.op === '^=' && String(v).indexOf(a.value) !== 0) return false;
    }
    return true;
}

function matchesGroup(el, sel) {
    return String(sel).split(',').some((part) => {
        /* a descendant selector is not modelled here: say "no match" rather than
           "match everything", so the module's fallback path is the one tested */
        if (/\s/.test(part.trim())) return false;
        return matchesSimple(el, part);
    });
}

/* ------------------------------------------------------------------ fixture */
function boot() {
    writes = 0;
    const html = new El('html');
    const body = new El('body');
    html.appendChild(body);

    const app = new El('div', 'app-v');
    const modal = new El('div', 'zk-corner-modal');
    const head = new El('div', 'zk-modal-head');
    modal.appendChild(head);
    const song = new El('span', '', 'Our Song 🎵');
    const save = new El('button', '', 'Save');
    modal.appendChild(song); modal.appendChild(save);

    const today = new El('div', 'zk-today-mount');
    const todayLabel = new El('p', '', 'Daily question');
    today.appendChild(todayLabel);

    /* what the couple typed: the same words as a table entry, and it must not
       be touched */
    const note = new El('div', 'new-note-content');
    const noteText = new El('span', '', 'Save');
    note.appendChild(noteText);

    app.appendChild(modal); app.appendChild(today); app.appendChild(note);
    body.appendChild(app);

    const byId = (id) => {
        const found = body.querySelectorAll('#' + id);
        return found.length ? found[0] : null;
    };
    const document = {
        readyState: 'complete',
        documentElement: html,
        body,
        getElementById: byId,
        querySelectorAll: (sel) => body.querySelectorAll(sel),
        querySelector: (sel) => body.querySelectorAll(sel)[0] || null,
        createElement: (tag) => new El(tag),
        addEventListener() { },
        dispatchEvent() { }
    };
    const listeners = [];
    class MutationObserver {
        constructor(fn) { this.fn = fn; }
        observe() { listeners.push(this); }
        disconnect() { const i = listeners.indexOf(this); if (i >= 0) listeners.splice(i, 1); }
    }
    const sandbox = {
        console: { log() { }, warn() { }, error() { } },
        document,
        localStorage: { getItem: (k) => (k === 'zk_lang_on' ? '1' : null), setItem() { }, removeItem() { } },
        location: { search: '' },
        MutationObserver,
        setTimeout, clearTimeout, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
        JSON, Object, Array, String, Number, Boolean, Date, Math, RegExp, Promise, Error
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8'), ctx, { filename: 'room-lang.js' });
    return { sandbox, document, song, save, todayLabel, noteText, head };
}

test('the first pass translates the room chrome', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.song.textContent, 'أغنيتنا 🎵', 'the card title, emoji kept');
    assert.equal(f.save.textContent, 'احفظ', 'a plain label');
    assert.equal(f.todayLabel.textContent, 'سؤال النهاردة', 'the today card');
    assert.equal(f.noteText.textContent, 'Save', 'what the couple typed is untouched');
});

test('the second pass writes nothing - the property whose absence hung the page', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    const afterFirst = writes;
    assert.ok(afterFirst > 0, 'the first pass did write');
    writes = 0;
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0, 'a second pass over already-translated text is a no-op');
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0, 'and a third');
    assert.equal(f.sandbox.RoomLang.apply, f.sandbox.RoomLang.apply, 'apply is stable');
});

test('the switch is written only when it differs', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    const btn = f.document.getElementById('zk-lang-switch');
    assert.ok(btn, 'the switch was mounted');
    assert.equal(btn.textContent, 'EN', 'it offers English when the room is Arabic');
    writes = 0;
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0, 'no write to the switch either');
});

test('back to English restores the original text exactly', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    f.sandbox.RoomLang.apply('en');
    assert.equal(f.song.textContent, 'Our Song 🎵');
    assert.equal(f.save.textContent, 'Save');
    assert.equal(f.todayLabel.textContent, 'Daily question');
    writes = 0;
    f.sandbox.RoomLang.apply('en');
    assert.equal(writes, 0, 'and English over English is a no-op too');
});

test('the observer is disconnected while the module writes', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    assert.ok(/function observe\(on\)/.test(src), 'there is one place that connects and disconnects');
    assert.ok(/observe\(false\);\s*\n\s*try \{ apply\(current\(\)\); \} finally \{ observe\(true\); \}/.test(src),
        'apply runs with the observer off, and it goes back on afterwards');
    assert.ok(/characterData: true/.test(src), 'text changes inside a node are observed too, not only added children');
});

test('the scope is the chrome, and the couple\'s own surfaces are excluded', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    assert.ok(/var SCOPE = \['#zk-corner-modal', '#zk-today-mount', '#app-v'\]/.test(src), 'the containers it walks');
    assert.ok(/data-zk-user/.test(src) && /#new-note-content/.test(src), 'and what it refuses to walk');
});
