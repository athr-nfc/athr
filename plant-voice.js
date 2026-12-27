/* ==========================================================================
   ATHAR · the plant speaks first

   The plant could answer, but it never started anything: it waited behind a
   card until someone opened it, and the line at the top of its sheet was
   picked from a list by the hour of the day. This file gives it something to
   say on its own, and it does that with no model anywhere - every line is
   chosen by a condition read from the couple's own record, so a line is only
   ever said when it is true.

   What it may look at, and nothing else:
     together/<vault>/day/<day>/done   what either of them did that day
     dq/<vault>/<day>/<side>           whether each of them answered the day's
                                       question (the rules already let one
                                       side read the other only once that
                                       other has answered)
     the day, on this device            for "a new day", "silence", "streak"

   What it may say: the written lines in LINES below, in the room's language.
   It never quotes anybody, never invents a number, and never claims a thing
   it did not read. When no condition holds it says nothing at all and the
   plant keeps the line it always had.

   What it remembers lives on the device: which line it said today, what the
   person answered, and which lines it used this week. No new database path,
   so no rule had to change.
   ========================================================================== */
(function () {
    'use strict';

    /* ---------- what it says ---------- */

    var LINES = {
        /* a new day, and nothing done in it yet */
        newday: {
            ask: true,
            ar: 'يوم جديد. أنا لسه صاحية. نبدأ بسؤال واحد؟',
            en: 'A new day. I am up. Shall we start with one question?',
            chips: [
                { k: 'yes', ar: 'أيوه، يلا', en: 'Yes, let\'s' },
                { k: 'later', ar: 'مش دلوقتي', en: 'Not now' }
            ]
        },
        /* days with nothing in them, counted from the record */
        silence: {
            ask: true,
            ar: '{n} أيام مفيش حاجة هنا. مش زعلانة، بس وحشتوني. نبدأ بحاجة صغيرة؟',
            en: '{n} days with nothing here. I am not upset, I just miss you. Start with something small?',
            chips: [
                { k: 'yes', ar: 'يلا', en: 'Alright' },
                { k: 'later', ar: 'مش دلوقتي', en: 'Not now' }
            ]
        },
        /* he answered the day's question, this side has not */
        openq: {
            ask: true,
            ar: 'هو رد على سؤال النهاردة وانت لسه. مش هقولك رد إيه. أفتحلك السؤال؟',
            en: 'He answered today\'s question and you have not. I will not tell you what he said. Shall I open it?',
            chips: [
                { k: 'yes', ar: 'تمام، هجاوب', en: 'Alright, I will' },
                { k: 'later', ar: 'مش دلوقتي', en: 'Not now' }
            ]
        },
        /* a run of days about to end */
        streak: {
            ask: true,
            ar: '{n} أيام على التوالي. النهاردة لسه ما بدأتش. مش هزعل لو انكسرت، بس حبيت أقولك.',
            en: '{n} days in a row. Today is still open. I will not sulk if it breaks, I just wanted to say it.',
            chips: [
                { k: 'yes', ar: 'يلا نبدأ', en: 'Let\'s start' },
                { k: 'later', ar: 'مش النهاردة', en: 'Not today' }
            ]
        },
        /* the two answers are actually the same */
        same: {
            ask: false,
            ar: 'انتوا الاتنين قلتوا نفس الحاجة النهاردة. لاحظتها.',
            en: 'You both said the same thing today. I noticed.'
        }
    };

    /* what she says back, once the person answers her */
    var REPLY = {
        yes: { ar: 'تمام. يلا بينا.', en: 'Alright, let\'s.' },
        later: { ar: 'ماشي. مش هسأل تاني النهاردة.', en: 'Okay. I will not ask again today.' },
        text: { ar: 'سمعتك. هسيبها معايا.', en: 'I heard you. I will keep it.' }
    };

    var DAY_WORD = { 3: 'تلات', 4: 'أربع', 5: 'خمسة', 6: 'ستة', 7: 'سبعة', 8: 'تمان', 9: 'تسع', 10: 'عشر' };

    var CHIPS_UI = {
        ar: { write: 'اكتب حاجة', placeholder: 'اكتب اللي في دماغك', send: 'ابعت' },
        en: { write: 'Write something', placeholder: 'Say it in your own words', send: 'Send' }
    };

    /* ---------- small helpers, same sources the plant already uses ---------- */

    var cur = null;          /* the line for today: {id, ar, en, ask, chips, n} */
    var facts = null;        /* what was read, for the shots and for honesty */
    var sensing = false;

    function $(id) { return document.getElementById(id); }

    function vaultId() {
        var vid = null;
        try { if (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) vid = SanctuaryEngine.getActiveUID(); } catch (e) { }
        if (!vid) { try { vid = window.currentUser || null; } catch (e) { } }
        if (!vid || vid === 'undefined' || vid === 'null' || vid === 'guest') return '';
        return String(vid);
    }
    function mySide() {
        try {
            if (window.currentSide === 'A' || window.currentSide === 'B') return window.currentSide;
            return localStorage.getItem('zekra_partner_side') === 'B' ? 'B' : 'A';
        } catch (e) { return 'A'; }
    }
    function otherSide() { return mySide() === 'A' ? 'B' : 'A'; }
    function db() {
        try {
            if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return null;
            return firebase.database();
        } catch (e) { return null; }
    }
    function dayKey(d) {
        d = d || new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function dayBefore(n) {
        var d = new Date();
        d.setHours(12, 0, 0, 0);
        d.setDate(d.getDate() - n);
        return dayKey(d);
    }
    function lang() {
        /* the same order the plant itself uses: the person's own choice for
           the profile, then the language the room is actually showing. Two
           different answers on one screen would be the mix this room is
           supposed to never have. */
        try {
            var mine = localStorage.getItem('zk_knowme_lang_' + (vaultId() || 'vault') + '_' + mySide());
            if (mine === 'ar' || mine === 'en') return mine;
        } catch (e) { }
        try {
            var tab = document.getElementById('zk-tab-btn-space');
            var txt = tab ? tab.textContent : '';
            if (/[\u0600-\u06FF]/.test(txt)) return 'ar';
            if (txt && /[A-Za-z]/.test(txt)) return 'en';
        } catch (e) { }
        try {
            var l = String(document.documentElement.getAttribute('lang') || '').toLowerCase();
            if (l.indexOf('ar') === 0) return 'ar';
            if (l.indexOf('en') === 0) return 'en';
            var s2 = localStorage.getItem('zekra_lang');
            if (s2 === 'ar' || s2 === 'en') return s2;
        } catch (e) { }
        return 'ar';
    }

    function key(k) { return 'zk_voice_' + (vaultId() || 'vault') + '_' + mySide() + '_' + k; }
    function get(k, d) {
        try { var v = JSON.parse(localStorage.getItem(key(k)) || 'null'); return v == null ? d : v; } catch (e) { return d; }
    }
    function set(k, v) {
        try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) { }
    }

    function read(path) {
        var d = db();
        if (!d) return Promise.resolve(null);
        return d.ref(path).once('value').then(function (s) { return s && s.val(); })
            .catch(function () { return null; });
    }

    /* ---------- what is actually true right now ---------- */

    function sense() {
        if (sensing) return Promise.resolve(facts);
        sensing = true;
        var v = vaultId();
        if (!v) { sensing = false; return Promise.resolve(null); }
        var today = dayKey();
        var me = mySide(), them = otherSide();
        /* four reads, and each one is a fact the rules already let this side
           have: the days, the rounds they finished, and today's question. */
        return Promise.all([
            read('together/' + v + '/day'),
            read('together/' + v + '/history'),
            read('dq/' + v + '/' + today + '/' + me),
            read('dq/' + v + '/' + today + '/' + them)
        ]).then(function (r) {
            var days = r[0] || null;
            var hist = r[1] || null;
            var mineRow = r[2] || null;
            var hisRow = r[3] || null;
            var mineSaid = !!(mineRow && typeof mineRow.t === 'string' && mineRow.t.trim());
            /* a read that succeeds means the node is there: the rules only let
               one side see the other's answer once that answer exists */
            var hisSaid = !!(hisRow && typeof hisRow.t === 'string' && hisRow.t.trim());

            var f = {
                today: today, mine: mineSaid, his: hisSaid,
                doneToday: false, streak: 0, silence: 0, same: false, known: false
            };

            /* a day they did something in: a slot marked done, or a round they
               finished. Anything else is not evidence of a day, and this is
               what keeps her from counting silence that never happened. */
            var act = {};
            function anyDone(row) {
                if (!row || !row.done) return false;
                return Object.keys(row.done).some(function (slot) {
                    var s = row.done[slot] || {};
                    return s.A === true || s.B === true;
                });
            }
            if (days) {
                Object.keys(days).forEach(function (k) { if (anyDone(days[k])) act[k] = true; });
                f.doneToday = anyDone(days[today]);
            }
            if (hist) {
                Object.keys(hist).forEach(function (k) {
                    var at = hist[k] && hist[k].at;
                    if (typeof at === 'number') act[dayKey(new Date(at))] = true;
                });
            }
            if (mineSaid || hisSaid) act[today] = true;
            f.known = Object.keys(act).length > 0;

            if (f.known) {
                var i;
                for (i = 1; i <= 10; i++) { if (act[dayBefore(i)]) f.streak++; else break; }
                if (!act[today]) {
                    for (i = 1; i <= 7; i++) { if (act[dayBefore(i)]) break; f.silence++; }
                }
            }

            if (mineSaid && hisSaid && mineRow.t !== 'open' && hisRow.t !== 'open') {
                var a = String(mineRow.v == null ? '' : mineRow.v).trim();
                var b = String(hisRow.v == null ? '' : hisRow.v).trim();
                f.same = !!a && a === b && mineRow.t === hisRow.t;
            }

            facts = f;
            sensing = false;
            return f;
        }).catch(function () { sensing = false; return null; });
    }

    /* ---------- which line, if any ---------- */

    function usedThisWeek() {
        var r = get('recent', []);
        var floor = dayBefore(6);
        return r.filter(function (x) { return x && x.day && x.day >= floor; });
    }
    function remember(id, day) {
        var r = usedThisWeek().filter(function (x) { return x.id !== id; });
        r.unshift({ id: id, day: day });
        set('recent', r.slice(0, 12));
    }

    function choose(f) {
        if (!f) return null;
        var used = {};
        usedThisWeek().forEach(function (x) { used[x.id] = true; });
        var order = ['openq', 'streak', 'silence', 'newday', 'same'];
        for (var i = 0; i < order.length; i++) {
            var id = order[i];
            if (used[id]) continue;
            var ok = false;
            if (id === 'openq') ok = f.his && !f.mine;
            else if (id === 'streak') ok = f.known && f.streak >= 5 && !f.doneToday && !f.mine;
            else if (id === 'silence') ok = f.known && f.silence >= 3;
            else if (id === 'newday') ok = !f.doneToday && !f.mine && !f.his;
            else if (id === 'same') ok = f.same;
            if (!ok) continue;
            var src = LINES[id];
            var n = id === 'streak' ? f.streak : (id === 'silence' ? f.silence : 0);
            return {
                id: id,
                n: n,
                ask: !!src.ask,
                chips: src.chips || null,
                ar: fill(src.ar, n, 'ar'),
                en: fill(src.en, n, 'en')
            };
        }
        return null;
    }

    function fill(s, n, l) {
        if (!n) return s;
        var word = l === 'ar' ? (DAY_WORD[n] || String(n)) : String(n);
        return s.replace('{n}', word);
    }

    /* ---------- the line for right now ---------- */

    function todayRecord() {
        var s = get('said', null);
        return (s && s.day === dayKey()) ? s : null;
    }
    function answerRecord() {
        var a = get('answered', null);
        return (a && a.day === dayKey()) ? a : null;
    }

    /* what plant.js puts in the plant's own line: empty means "keep yours" */
    function line() {
        if (!cur) return '';
        return lang() === 'en' ? cur.en : cur.ar;
    }

    function refresh() {
        var said = todayRecord();
        if (said && LINES[said.id]) {
            var src = LINES[said.id];
            cur = { id: said.id, n: said.n, ask: !!src.ask, chips: src.chips || null, ar: fill(src.ar, said.n, 'ar'), en: fill(src.en, said.n, 'en') };
            sync();
            return Promise.resolve(cur);
        }
        return sense().then(function (f) {
            var pick = choose(f);
            if (!pick) { cur = null; sync(); return null; }
            cur = pick;
            set('said', { day: dayKey(), id: pick.id, n: pick.n });
            remember(pick.id, dayKey());
            sync();
            return cur;
        });
    }

    /* ---------- answering her ---------- */

    function answer(k, text) {
        if (!cur) return;
        set('answered', { day: dayKey(), id: cur.id, k: k, text: String(text || '').slice(0, 300) });
        sync();
    }

    /* ---------- putting it on the sheet ---------- */

    var styleIn = false;
    function ensureStyle() {
        if (styleIn || $('zk-voice-style')) return;
        styleIn = true;
        var st = document.createElement('style');
        st.id = 'zk-voice-style';
        st.textContent =
            '.zk-voice{margin:2px 0 14px}' +
            '.zk-voice-chips{display:flex;flex-wrap:wrap;gap:8px}' +
            '.zk-voice-chips .zk-btn-cream,.zk-voice-chips .zk-btn-rose{flex:1 1 auto;min-height:40px}' +
            '.zk-voice-write{display:flex;gap:8px;margin-top:8px}' +
            '.zk-voice-write input{flex:1 1 auto;min-width:0;font-family:"Quicksand",sans-serif;font-size:13px;padding:10px 12px;border-radius:12px;border:1px solid rgba(182,134,148,.32);background:#FFFDF9;color:#3A2D28}' +
            '.zk-voice-write input:focus{outline:none;border-color:rgba(217,107,138,.55)}' +
            '.zk-voice .zk-plant-say{margin:0}';
        document.head.appendChild(st);
    }

    /* her own block, then the sheet's line: the two have to change together
       or the line would stay the old greeting under the new buttons */
    function sync() {
        paint();
        try { if (window.PLANT_PAINT) window.PLANT_PAINT(); } catch (e) { }
    }

    function el(tag, cls, txt) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (txt != null) e.textContent = txt;
        return e;
    }

    function paint() {
        var body = $('zk-plant-body');
        if (!body || !cur) { var old = $('zk-voice'); if (old && old.parentNode) old.parentNode.removeChild(old); return; }
        /* the sheet may be showing another screen by now: the line belongs to
           the hub, and only to the hub */
        if (!body.querySelector('.zk-plant-head')) return;
        ensureStyle();
        var box = $('zk-voice');
        if (!box) {
            box = el('div', 'zk-voice');
            box.id = 'zk-voice';
            var head = body.querySelector('.zk-plant-head');
            var host = head ? head.parentNode : body;
            if (head && head.nextSibling) host.insertBefore(box, head.nextSibling);
            else host.appendChild(box);
        }
        var rtl = lang() !== 'en';
        box.setAttribute('dir', rtl ? 'rtl' : 'ltr');
        box.innerHTML = '';

        var ans = answerRecord();
        if (ans && ans.id === cur.id) {
            var rep = REPLY[ans.k] || REPLY.text;
            box.appendChild(el('p', 'zk-plant-say', rtl ? rep.ar : rep.en));
            return;
        }
        if (!cur.ask || !cur.chips) return;

        var row = el('div', 'zk-voice-chips');
        cur.chips.forEach(function (c, i) {
            var b = el('button', i === 0 ? 'zk-btn-rose' : 'zk-btn-cream', rtl ? c.ar : c.en);
            b.type = 'button';
            b.addEventListener('click', function () { answer(c.k, ''); });
            row.appendChild(b);
        });
        var w = el('button', 'zk-btn-cream', rtl ? CHIPS_UI.ar.write : CHIPS_UI.en.write);
        w.type = 'button';
        w.addEventListener('click', function () { showWrite(box, rtl); });
        row.appendChild(w);
        box.appendChild(row);
    }

    function showWrite(box, rtl) {
        if ($('zk-voice-write')) { $('zk-voice-text').focus(); return; }
        var ui = rtl ? CHIPS_UI.ar : CHIPS_UI.en;
        var wrap = el('div', 'zk-voice-write');
        wrap.id = 'zk-voice-write';
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.id = 'zk-voice-text';
        inp.maxLength = 200;
        inp.placeholder = ui.placeholder;
        var send = el('button', 'zk-btn-rose', ui.send);
        send.type = 'button';
        var go = function () {
            var t = String(inp.value || '').trim();
            if (!t) { inp.focus(); return; }
            answer('text', t);
        };
        send.addEventListener('click', go);
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
        wrap.appendChild(inp);
        wrap.appendChild(send);
        box.appendChild(wrap);
        inp.focus();
    }

    /* ---------- boot ---------- */

    window.ATHAR_PLANT_VOICE = {
        line: line,
        refresh: refresh,
        mount: function () { paint(); },
        sense: sense,
        facts: function () { return facts; },
        /* the shots and the tests read this instead of guessing */
        current: function () { return cur; },
        reset: function () { try { localStorage.removeItem(key('said')); localStorage.removeItem(key('answered')); localStorage.removeItem(key('recent')); } catch (e) { } cur = null; }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { refresh(); });
    } else {
        setTimeout(refresh, 0);
    }
})();
