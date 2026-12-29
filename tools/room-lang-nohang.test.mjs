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

class Txt {
    constructor(v) { this.nodeType = 3; this.nodeValue = String(v); }
    get textContent() { return this.nodeValue; }
}

class El {
    constructor(tag, id, text) {
        this.tagName = String(tag).toUpperCase();
        this.id = id || '';
        this.attrs = {};
        this.childNodes = text === undefined ? [] : [String(text)];
        this.nodeType = 1;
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
    appendChild(el) { el.parent = this; el.parentNode = this; this.childNodes.push(el); return el; }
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
function makeStorage(initial) {
    const data = Object.assign({ zk_lang_on: '1' }, initial || {});
    return {
        data,
        getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
        setItem: (k, v) => { data[k] = String(v); },
        removeItem: (k) => { delete data[k]; }
    };
}

function boot(storage) {
    writes = 0;
    storage = storage || makeStorage();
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
    const stageLine = new El('span', '', 'Stage 2 of 7 · Sprout');
    const lightLine = new El('span', '', '9 light');
    const hintLine = new El('p', '', '7 more light to Leafy');
    const notesHint = new El('p', '', '5 more sweet notes to Sprout.');
    const storyHint = new El('p', '', "Jana hasn't written a story yet ✨");
    const momentsHint = new El('p', '', 'Add your first memory');
    const momentsSub = new El('p', '', 'Upload a photo or video from Settings');
    const momentsBtn = new El('button', '', 'Add photos');
    const counter = new El('p', '', 'Every day counts');
    const splitHint = new El('p');
    splitHint.appendChild(new El('i'));
    splitHint.appendChild(new Txt(' Photos \u00b7 Tap to flip'));
    const knowMe = new El('p', '', 'Let the plant get to know you');
    const knowMeLine = new El('p', '', 'Fifty questions, five small groups, and any of them can be skipped.');
    const bloom = new El('p', '', 'Full bloom \u00b7 3 light.');
    const storyBtn = new El('button', '', 'Write your story');
    /* the rule note exactly as the markup holds it: newlines and indentation
       inside the node, which is why the exact key alone would miss it */
    const ruleNote = new El('p', '', '\n                            Light grows the plant: +3 per task you tick \u00b7 +5 for a day you show up \u00b7 +1 for opening the room \u00b7 nothing for touching it\n                        ');
    const tuck = new El('button', '', 'Tuck');
    [todayLabel, stageLine, lightLine, hintLine, notesHint, storyHint, momentsHint, momentsSub, momentsBtn, counter, storyBtn, ruleNote, tuck,
     splitHint, knowMe, knowMeLine, bloom]
        .forEach((el) => today.appendChild(el));

    /* what the couple typed: the same words as a table entry, and it must not
       be touched */
    const note = new El('div', 'new-note-content');
    const noteText = new El('span', '', 'Save');
    note.appendChild(noteText);

    app.appendChild(modal); app.appendChild(today); app.appendChild(note);
    body.appendChild(app);

    const docListeners = [];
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
        addEventListener(type, fn) { docListeners.push({ type, fn }); },
        removeEventListener() { },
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
        localStorage: storage,
        location: { search: '' },
        MutationObserver,
        setTimeout, clearTimeout, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
        JSON, Object, Array, String, Number, Boolean, Date, Math, RegExp, Promise, Error, WeakMap
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8'), ctx, { filename: 'room-lang.js' });
    const click = (el) => {
        const ev = { target: el, preventDefault() { }, stopPropagation() { } };
        docListeners.filter((l) => l.type === 'click').forEach((l) => l.fn(ev));
    };
    return { sandbox, document, song, save, todayLabel, noteText, head, storage, click,
        stageLine, lightLine, hintLine, notesHint, storyHint, momentsHint, momentsSub, momentsBtn, counter, storyBtn, ruleNote, tuck,
        splitHint, knowMe, knowMeLine, bloom };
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
    /* both languages are on it, and the one the room is in is the filled one:
       a switch that only shows the other language does not say where you are */
    assert.equal(btn.textContent, 'عEN', 'it carries both languages');
    const halves = btn.querySelectorAll('.zk-lang-opt');
    assert.equal(halves.length, 2, 'two halves');
    assert.equal(halves[0].getAttribute('data-lang'), 'ar');
    assert.equal(halves[1].getAttribute('data-lang'), 'en');
    assert.equal(halves[0].getAttribute('aria-pressed'), 'true', 'Arabic is the one in use');
    assert.equal(halves[1].getAttribute('aria-pressed'), 'false');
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
    assert.ok(/observe\(false\);\s*\n\s*try \{ mountSwitch\(\); apply\(current\(\)\); \} finally \{ observe\(true\); \}/.test(src),
        'apply runs with the observer off, and it goes back on afterwards');
    assert.ok(/characterData: true/.test(src), 'text changes inside a node are observed too, not only added children');
});

test('the scope is the chrome, and the couple\'s own surfaces are excluded', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    assert.ok(/var SCOPE = \['body'\]/.test(src), 'the walk is the page, so a late card is not missed');
    assert.ok(/data-zk-user/.test(src) && /#new-note-content/.test(src), 'and what it refuses to walk');
});


test('the strings the room assembles at runtime are built, not matched', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.stageLine.textContent, 'مرحلة ٢ من ٧، برعم', 'the stage line, from its parts');
    assert.equal(f.lightLine.textContent, 'الإضاءة: ٩', 'the light count');
    assert.equal(f.hintLine.textContent, 'فاضل ٧ إضاءة وتبقى أوراق.', 'the hint keeps the number and names the stage');
    assert.equal(f.notesHint.textContent, 'فاضل ٥ كلام حلو وتبقى برعم.', 'and the notes hint');
    assert.equal(f.storyHint.textContent, 'Jana لسه من غير قصة ✨', 'the story hint keeps the name, with no gender assumed');
});

test('the rest of the screen: story, moments, counter, the tuck button', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.momentsHint.textContent, 'ضيفوا أول ذكرى');
    assert.equal(f.momentsSub.textContent, 'ارفعوا صورة أو فيديو من الإعدادات');
    assert.equal(f.momentsBtn.textContent, 'ضيفوا صور');
    assert.equal(f.counter.textContent, 'كل يوم بيتحسب');
    assert.equal(f.tuck.textContent, 'خبّيها');
});

test('a runtime line stays put on the next pass, and comes back exactly', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    writes = 0;
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0, 'the built Arabic cannot be rebuilt into something else');
    f.sandbox.RoomLang.apply('en');
    assert.equal(f.stageLine.textContent, 'Stage 2 of 7 · Sprout');
    assert.equal(f.hintLine.textContent, '7 more light to Leafy');
    assert.equal(f.storyHint.textContent, "Jana hasn't written a story yet ✨");
});

test('the switch works both ways, and survives a reload in each direction', () => {
    const storage = makeStorage();
    const first = boot(storage);
    assert.equal(first.document.documentElement.getAttribute('data-zk-lang'), 'en', 'a fresh room is English');
    const btn = first.document.getElementById('zk-lang-switch');
    assert.ok(btn, 'the switch is mounted');

    first.click(btn);
    assert.equal(first.document.documentElement.getAttribute('data-zk-lang'), 'ar', 'one tap flips to Arabic');
    assert.equal(storage.data.zk_lang, 'ar', 'and zk_lang reads ar');
    assert.equal(storage.data['zk_lang__A'], 'ar', 'per room and side too');

    const afterReload = boot(storage);
    assert.equal(afterReload.document.documentElement.getAttribute('data-zk-lang'), 'ar', 'Arabic survives the reload');

    const btn2 = afterReload.document.getElementById('zk-lang-switch');
    afterReload.click(btn2);
    assert.equal(afterReload.document.documentElement.getAttribute('data-zk-lang'), 'en', 'one tap flips back to English');
    assert.equal(storage.data.zk_lang, 'en', 'and zk_lang reads en');

    const afterReload2 = boot(storage);
    assert.equal(afterReload2.document.documentElement.getAttribute('data-zk-lang'), 'en', 'English survives the reload');
});


test('the rule note, as the markup holds it, still finds its Arabic', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.ok(/الإضاءة بتكبّر النبتة/.test(f.ruleNote.textContent), 'the paragraph, with its newlines and indentation');
    assert.equal(f.storyBtn.textContent, 'اكتب قصتكم');
    writes = 0;
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0, 'and it settles');
});


test('a label the room rewrites is translated again, not left English', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.stageLine.textContent, 'مرحلة ٢ من ٧، برعم');
    /* the room renders again with a new count: this is what the live page does */
    f.stageLine.textContent = 'Stage 3 of 7 · Leafy';
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.stageLine.textContent, 'مرحلة ٣ من ٧، أوراق', 'the new English is translated too');
    f.stageLine.textContent = 'Stage 3 of 7 · Leafy';
    f.lightLine.textContent = '16 light';
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.lightLine.textContent, 'الإضاءة: ١٦');
});

test('a label split by an icon is translated in the text node', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.splitHint.textContent.trim(), 'صور · دوس تقلب', 'the text after the icon');
    assert.equal(f.splitHint.children.length, 1, 'and the icon is still there');
    writes = 0;
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0, 'and it settles');
    f.sandbox.RoomLang.apply('en');
    assert.equal(f.splitHint.textContent.trim(), 'Photos · Tap to flip');
});

test('the Know Me block, and the last stage line', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    assert.equal(f.knowMe.textContent, 'خلّي النبتة تعرفك');
    assert.equal(f.knowMeLine.textContent, 'خمسين سؤال، في خمس مجموعات صغيرة، وأي واحد فيهم ينفع تتخطاه.');
    assert.equal(f.bloom.textContent, 'مزهرة خالص، الإضاءة: ٣.');
    writes = 0;
    f.sandbox.RoomLang.apply('ar');
    assert.equal(writes, 0);
});

test('the house rule: no number starts an Arabic sentence, and no kashida glues a word', () => {
    const f = boot();
    const samples = [
        'Stage 2 of 7 · Sprout', '9 light', '7 more light to Leafy.', '5 more sweet notes to Sprout.',
        'Full bloom · 3 light.', 'Started · 3 of 50', 'Group 2 of 5', 'Question 4 of 10',
        'The plant knows you now · 3 of 50', '12 leaves', '4 blooms'
    ];
    samples.forEach((sample) => {
        const out = f.sandbox.RoomLang.patternFor(sample);
        assert.ok(out, 'every runtime line has a pattern: ' + sample);
        assert.ok(!/^[0-9\u0660-\u0669]/.test(out), 'a number never starts the sentence: ' + out);
        assert.ok(!/[0-9]/.test(out), 'no Western digit inside Arabic: ' + out);
        assert.ok(out.indexOf('\u0640') === -1, 'no kashida gluing a word: ' + out);
        assert.ok(!/[\u0660-\u0669]\s*\u00b7|\u00b7\s*[\u0660-\u0669]/.test(out),
            'a middle dot never sits next to a digit - at small size it reads as a zero: ' + out);
    });
});


test('a card rendered after the pass is still translated - the live failure', () => {
    const f = boot();
    /* the room paints, then a module fills its card in later */
    const late = new El('div', 'zk-late-card');
    const lateLabel = new El('p', '', 'Write a Love Note');
    const lateCount = new El('p', '', '1 of 5 done');
    late.appendChild(lateLabel); late.appendChild(lateCount);
    f.document.getElementById('app-v').appendChild(late);

    f.sandbox.RoomLang.apply('ar');
    assert.equal(lateLabel.textContent, 'اكتب جواب حب', 'a node added after boot is translated on the next pass');
    assert.equal(lateCount.textContent, 'خلصت ١ من ٥');
});

test('the observer watches the page, so a late card triggers a pass', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    assert.ok(/mo\.observe\(target, \{ childList: true, subtree: true, characterData: true \}\)/.test(src),
        'the observer is attached to the body, not to containers that can be replaced');
    assert.ok(/document\.body \|\| document\.documentElement/.test(src), 'and to whatever body is there now');
});

test('the room is told the language once, so its own modules paint Arabic', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    assert.ok(/function announce\(lang\)/.test(src), 'there is one place that tells the room');
    assert.ok(/announce\(current\(\)\)/.test(src), 'and it runs on a cold load, not only on a switch');
    assert.ok(/athar:lang/.test(src), 'the modules that listen for it are woken');
    assert.ok(/announce\.last === lang/.test(src), 'once per change, so a listener cannot start a loop');
});

test('the cards the sweep found, and the counts inside them', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    const cases = [
        ["Partner's Vibe", 'إحساس الشريك'],
        ['Random', 'عشوائي'],
        ['New Plan', 'خطة جديدة'],
        ['Our Special Place', 'مكاننا'],
        ['Add the day it started ♡', 'ضيف اليوم اللي بدأ فيه ♡'],
        ['Edit First Date', 'عدّل أول يوم'],
        ['we fight, we fix, we stay', 'بنتخانق، بنصلّح، بنفضل'],
        ['Athr Official NFC Keepsake', 'أثر · تذكار NFC رسمي'],
        ['Five for today', 'خمسة النهارده']
    ];
    cases.forEach(([en, ar]) => {
        const el = new El('p', '', en);
        f.document.getElementById('app-v').appendChild(el);
        f.sandbox.RoomLang.apply('ar');
        assert.equal(el.textContent, ar, en);
    });
    assert.equal(f.sandbox.RoomLang.patternFor('126 questions · 7 types'), 'الأسئلة: ١٢٦ — الأنواع: ٧');
    assert.equal(f.sandbox.RoomLang.patternFor('About نورا'), 'عن نورا');
    assert.equal(f.sandbox.RoomLang.patternFor('2 of 5 done'), 'خلصت ٢ من ٥');
});

test('a translated node carries the direction its text needs, and gives it back', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    /* every node the module wrote is an RTL node now, so the room's own
       [dir="rtl"] rules (the Cairo font among them) apply to it */
    assert.equal(f.save.getAttribute('dir'), 'rtl', 'the label that was translated is marked right-to-left');
    assert.equal(f.save.getAttribute('lang'), 'ar');
    assert.equal(f.stageLine.getAttribute('dir'), 'rtl', 'and so is a line built from pieces');
    assert.equal(f.splitHint.getAttribute('dir'), 'rtl', 'and the element holding a translated text node');

    f.sandbox.RoomLang.apply('en');
    assert.equal(f.save.getAttribute('dir'), null, 'English puts it back');
    assert.equal(f.save.getAttribute('lang'), null);
    assert.equal(f.splitHint.getAttribute('dir'), null);
});

test('a node already inside a right-to-left parent is not touched twice', () => {
    const f = boot();
    const holder = new El('div');
    holder.setAttribute('dir', 'rtl');
    const inner = new El('p', '', 'Save');
    holder.appendChild(inner);
    f.document.getElementById('app-v').appendChild(holder);
    f.sandbox.RoomLang.apply('ar');
    assert.equal(inner.textContent, 'احفظ');
    assert.equal(inner.getAttribute('dir'), null, 'the parent already says it; the child is left alone');
});

test('a room that finished painting before the module started still gets translated', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    /* the observer only sees changes after it is attached; an old room paints
       once, before this file's start-up, so the pass has to run at the moments
       a page stops changing as well */
    assert.ok(/\[250, 1000, 2500\]\.forEach/.test(src), 'the pass runs again after the room settles');
    assert.ok(/addEventListener\('load'/.test(src), 'and when the page has finished loading');
    assert.ok(/visibilitychange/.test(src), 'and when the tab comes back');
    assert.ok(/addEventListener\('click'/.test(src), 'and after a tap that builds a sheet');
});

test('a pass with nothing to do does not walk the page', () => {
    const f = boot();
    f.sandbox.RoomLang.apply('ar');
    let walks = 0;
    const body = f.document.body;
    const real = body.querySelectorAll.bind(body);
    body.querySelectorAll = (sel) => { walks++; return real(sel); };
    f.sandbox.RoomLang.pass(true);      // a forced pass: the page may have changed
    const afterFirst = walks;
    assert.ok(afterFirst > 0, 'the first pass walks');
    f.sandbox.RoomLang.pass();          // nothing changed since
    assert.equal(walks, afterFirst, 'and a pass with nothing to do does not walk at all');
});

test('a run of taps is one pass, not one per tap', () => {
    const src = fs.readFileSync(path.join(ROOT, 'room-lang.js'), 'utf8');
    assert.ok(/var tapTimer = null/.test(src), 'the tap pass is coalesced');
    assert.ok(/if \(tapTimer\) return;/.test(src), 'a second tap inside the window does not schedule another');
    assert.ok(/if \(!force && !dirty\) return;/.test(src), 'and a pass with nothing to do returns before walking');
    assert.ok(/lastPassMs/.test(src), 'the cost of the last pass is readable, so it can be measured on a real room');
});
