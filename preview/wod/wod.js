/* ==========================================================================
   ATHAR · the sheet you ask, and the launcher that opens it

   What this file does, in order:

   1. It puts one small entry point on every page: a mark in the room's header
      and a floating pill elsewhere. Never a fifth tab.
   2. It reads the question, asks wod-engine.js which written entry it is
      about, and shows that entry's steps, where they live, and what they do
      not do. The entry's id is printed under the answer, small.
   3. When the engine is not sure, it says so and offers the support form that
      already exists. When the question is a personal one rather than a
      how-to, it opens the plant's own flows instead of answering with advice
      it cannot stand behind.

   There is no model here and no network call beyond the knowledge file. The
   knowledge file is fetched once, cached on the phone, and used again when
   the network is gone.
   ========================================================================== */
(function () {
    'use strict';

    var KB_KEY = 'wod_kb_v1';
    var ICON = {
        chat: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a7.5 7.5 0 0 1-7.5 7.5H9l-4 2.5v-4.2A7.5 7.5 0 0 1 12.5 4.5 7.5 7.5 0 0 1 20 12z"/><circle cx="9.6" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="12.6" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="15.6" cy="12" r=".9" fill="currentColor" stroke="none"/></svg>',
        close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    };

    var COPY = {
        launcher: 'Ask the plant',
        launcherAr: 'اسأل النبتة',
        title: 'Ask the plant',
        titleAr: 'اسأل النبتة',
        close: 'Close',
        placeholder: 'How do I invite my partner?',
        placeholderAr: 'اكتب سؤالك هنا',
        ask: 'Ask',
        askAr: 'اسأل',
        unsure: 'I am not sure about that one.',
        unsureAr: 'مش متأكد من ده، ومش هخمّن.',
        unsureLead: 'It is not in the written guide to this site, so I will not guess.',
        support: 'Send it to support instead',
        personalLead: 'That is not a how-to. One of these is better than anything I could say:',
        personalAr: 'مش دي حاجة شرح، دي حاجة تتحكي.',
        openConflict: 'Say what is wrong',
        openWall: 'Ask to talk',
        openSuggest: 'One small thing to make them happy',
        where: 'Where',
        whereAr: 'فين',
        limits: 'What it does not do',
        limitsAr: 'اللي مش بيعمله',
        source: 'guide entry',
        sourceAr: 'من القائمة',
        closeTo: 'Close to',
        closeToAr: 'قريب من',
        supportAr: 'ابعت للدعم بدل كده',
        nothing: 'Nothing you type here is saved.',
        footer: 'Answers come from a written guide to this site. No model is used, and your question does not leave the phone.',
        footerAr: 'الإجابات من قائمة مكتوبة عن الموقع ده. مفيش موديل مستخدم، وسؤالك مش بيخرج من الموبايل.',
        examples: ['How do I invite my partner?', 'How does the plant grow?', 'Why is a feature not working?'],
        examplesAr: ['إزاي أدعو شريكي؟', 'النبتة بتكبر إزاي؟', 'ليه حاجة مش شغالة؟'],
        suggestions: 'You can ask',
        kbMissing: 'The guide did not load. Open the page again on a network once, and it will be kept on the phone.'
    };

    var state = { kb: null, index: null, ready: false, open: false };

    var ARABIC = /[\u0600-\u06FF]/;

    /* The room decides first, because a person reading an Arabic room should
       not get an English answer to an English word. After that the question
       itself decides: type Arabic, read Arabic, even in an English room. */
    function roomIsArabic() {
        try {
            var root = document.documentElement;
            if ((root.getAttribute('data-zk-lang') || '') === 'ar') return true;
            if ((root.getAttribute('lang') || '').toLowerCase().indexOf('ar') === 0) return true;
            if (window.ZK_I18N && window.ZK_I18N.lang === 'ar') return true;
        } catch (e) { /* no document: stays English */ }
        return false;
    }

    function wantsArabic(text) {
        return roomIsArabic() || ARABIC.test(String(text == null ? '' : text));
    }

    /* Where this file is, captured while the browser is still running it:
       document.currentScript is only set during execution, so reading it later
       (inside a fetch) would resolve against the page instead. */
    var SCRIPT_BASE = (function () {
        var s = document.currentScript;
        if (s && s.src) return s.src.replace(/[^/]*$/, '');
        var all = document.getElementsByTagName('script');
        for (var i = all.length - 1; i >= 0; i--) {
            if (all[i].src && /wod\.js(\?|$)/.test(all[i].src)) return all[i].src.replace(/[^/]*$/, '');
        }
        return 'wod/';
    })();

    function baseUrl() { return SCRIPT_BASE; }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    function loadKB() {
        var url = baseUrl() + 'knowledge.json';
        return fetch(url, { cache: 'no-cache' })
            .then(function (r) { return r.json(); })
            .then(function (kb) {
                state.kb = kb;
                try { localStorage.setItem(KB_KEY, JSON.stringify(kb)); } catch (e) { /* private mode */ }
                return kb;
            })
            .catch(function () {
                try {
                    var raw = localStorage.getItem(KB_KEY);
                    if (raw) { state.kb = JSON.parse(raw); return state.kb; }
                } catch (e) { /* nothing cached */ }
                return null;
            })
            .then(function (kb) {
                if (kb && window.WODEngine) {
                    state.index = window.WODEngine.build(kb.entries || []);
                    state.ready = true;
                }
                return kb;
            });
    }

    /* ---------- the sheet ---------- */

    var dom = {};

    function build() {
        if (dom.wrap) return;
        /* the sheet is built on the first tap, so the room has already said
           which language it is in: an Arabic room gets an Arabic sheet, not
           Arabic answers inside English chrome */
        var ar0 = roomIsArabic();

        var wrap = el('div', 'wod-wrap');
        wrap.hidden = true;

        var sheet = el('div', 'wod-sheet');
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-modal', 'true');
        sheet.setAttribute('aria-labelledby', 'wod-title');

        var head = el('header', 'wod-head');
        var titles = el('div', 'wod-titles');
        var h = el('h2', 'wod-title', ar0 ? COPY.titleAr : COPY.title);
        h.id = 'wod-title';
        if (ar0) { h.setAttribute('dir', 'rtl'); h.setAttribute('lang', 'ar'); }
        titles.appendChild(h);
        /* In an Arabic room the English subtitle would be translated by the
           room's own language pass into the same words as the title, so it is
           left out rather than printed twice. */
        if (!ar0) {
            var ar = el('p', 'wod-title-ar', COPY.titleAr);
            ar.setAttribute('dir', 'rtl');
            ar.setAttribute('lang', 'ar');
            titles.appendChild(ar);
        }

        var closeBtn = el('button', 'wod-close', '');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', COPY.close);
        closeBtn.innerHTML = ICON.close;
        closeBtn.addEventListener('click', hide);

        head.appendChild(titles);
        head.appendChild(closeBtn);

        var body = el('div', 'wod-body');

        var form = el('form', 'wod-form');
        var input = el('input', 'wod-input');
        input.type = 'text';
        input.autocomplete = 'off';
        input.setAttribute('placeholder', ar0 ? COPY.placeholderAr : COPY.placeholder);
        input.setAttribute('aria-label', ar0 ? COPY.placeholderAr : COPY.placeholder);
        if (ar0) { input.setAttribute('dir', 'rtl'); input.setAttribute('lang', 'ar'); }
        var send = el('button', 'wod-ask', ar0 ? COPY.askAr : COPY.ask);
        send.type = 'submit';
        form.appendChild(input);
        form.appendChild(send);

        var hint = el('p', 'wod-hint', COPY.placeholderAr);
        hint.setAttribute('dir', 'rtl');
        hint.setAttribute('lang', 'ar');

        var chips = el('div', 'wod-chips');
        (ar0 ? COPY.examplesAr : COPY.examples).forEach(function (q) {
            var c = el('button', 'wod-chip', q);
            c.type = 'button';
            c.addEventListener('click', function () { input.value = q; ask(q); });
            chips.appendChild(c);
        });

        var answer = el('div', 'wod-answer');
        answer.setAttribute('aria-live', 'polite');

        var foot = el('p', 'wod-foot', ar0 ? COPY.footerAr : COPY.footer);
        if (ar0) { foot.setAttribute('dir', 'rtl'); foot.setAttribute('lang', 'ar'); }

        body.appendChild(form);
        if (!ar0) body.appendChild(hint);
        body.appendChild(chips);
        body.appendChild(answer);
        body.appendChild(foot);

        sheet.appendChild(head);
        sheet.appendChild(body);
        wrap.appendChild(sheet);
        wrap.addEventListener('click', function (ev) { if (ev.target === wrap) hide(); });

        form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            ask(input.value);
        });

        document.body.appendChild(wrap);

        dom.wrap = wrap;
        dom.sheet = sheet;
        dom.input = input;
        dom.answer = answer;
        dom.chips = chips;

        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape' && state.open) hide();
        });
    }

    function show() {
        build();
        state.open = true;
        dom.wrap.hidden = false;
        setTimeout(function () { try { dom.input.focus(); } catch (e) { } }, 60);
        if (!state.ready) {
            loadKB().then(function (kb) {
                if (!kb) dom.answer.appendChild(el('p', 'wod-note is-bad', COPY.kbMissing));
            });
        }
    }

    function hide() {
        state.open = false;
        if (dom.wrap) dom.wrap.hidden = true;
    }

    /* ---------- the answer ---------- */

    function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

    function renderEntry(entry, arabic) {
        /* Arabic only when the entry actually carries it: a missing translation
           shows English rather than an empty card. */
        var ar = !!arabic && !!(entry.stepsAr && entry.stepsAr.length);
        var box = el('article', 'wod-card');
        if (ar) {
            box.setAttribute('dir', 'rtl');
            box.setAttribute('lang', 'ar');
        }

        var t = el('h3', 'wod-card-title', ar ? (entry.ar || entry.title) : entry.title);
        box.appendChild(t);

        if (entry.ar && !ar) {
            var a = el('p', 'wod-card-ar', entry.ar);
            a.setAttribute('dir', 'rtl');
            a.setAttribute('lang', 'ar');
            box.appendChild(a);
        }

        var steps = (ar ? entry.stepsAr : entry.steps) || [];
        var ol = el('ol', 'wod-steps');
        steps.forEach(function (s) {
            ol.appendChild(el('li', null, s));
        });
        box.appendChild(ol);

        var where = ar ? (entry.whereAr || entry.where) : entry.where;
        if (where) {
            var w = el('p', 'wod-where');
            w.appendChild(el('span', 'wod-label', (ar ? COPY.whereAr : COPY.where) + ': '));
            w.appendChild(el('span', null, where));
            box.appendChild(w);
        }

        var limits = (ar ? (entry.limitsAr || entry.limits) : entry.limits) || [];
        if (limits.length) {
            var lim = el('div', 'wod-limits');
            lim.appendChild(el('span', 'wod-label', ar ? COPY.limitsAr : COPY.limits));
            var ul = el('ul');
            limits.forEach(function (l) { ul.appendChild(el('li', null, l)); });
            lim.appendChild(ul);
            box.appendChild(lim);
        }

        var src = el('p', 'wod-source');
        src.appendChild(el('span', null, (ar ? COPY.sourceAr : COPY.source) + ' '));
        var code = el('code', null, entry.id);
        src.appendChild(code);
        box.appendChild(src);

        return box;
    }

    function renderUnsure(route, arabic) {
        var ar = !!arabic;
        var box = el('article', 'wod-card is-quiet');
        if (ar) {
            box.setAttribute('dir', 'rtl');
            box.setAttribute('lang', 'ar');
            box.appendChild(el('h3', 'wod-card-title', COPY.unsureAr));
            box.appendChild(el('p', 'wod-p', COPY.unsure));
            box.appendChild(el('p', 'wod-p', COPY.unsureLead));
        } else {
            box.appendChild(el('h3', 'wod-card-title', COPY.unsure));
            var a = el('p', 'wod-card-ar', COPY.unsureAr);
            a.setAttribute('dir', 'rtl');
            a.setAttribute('lang', 'ar');
            box.appendChild(a);
            box.appendChild(el('p', 'wod-p', COPY.unsureLead));
        }

        var row = el('div', 'wod-actions');
        var b = el('button', 'wod-btn', ar ? COPY.supportAr : COPY.support);
        b.type = 'button';
        b.addEventListener('click', function () {
            hide();
            if (typeof window.openSupport === 'function') {
                try { window.openSupport(); } catch (e) { /* the room owns its own form */ }
            }
        });
        row.appendChild(b);
        box.appendChild(row);

        if (route && route.ranked && route.ranked.length) {
            var near = el('div', 'wod-near');
            near.appendChild(el('span', 'wod-label', ar ? COPY.closeToAr : COPY.closeTo));
            route.ranked.slice(0, 3).forEach(function (r) {
                var c = el('button', 'wod-chip', ar && r.entry.ar ? r.entry.ar : r.entry.title);
                c.type = 'button';
                c.addEventListener('click', function () {
                    clear(dom.answer);
                    dom.answer.appendChild(renderEntry(r.entry, ar));
                });
                near.appendChild(c);
            });
            box.appendChild(near);
        }

        return box;
    }

    function renderPersonal() {
        var box = el('article', 'wod-card is-warm');
        box.appendChild(el('h3', 'wod-card-title', COPY.personalLead));
        var a = el('p', 'wod-card-ar', COPY.personalAr);
        a.setAttribute('dir', 'rtl');
        a.setAttribute('lang', 'ar');
        box.appendChild(a);

        var row = el('div', 'wod-actions');
        var P = window.Plant || null;

        function flow(label, fn) {
            if (!P) return;
            var b = el('button', 'wod-btn', label);
            b.type = 'button';
            b.addEventListener('click', function () {
                hide();
                try { fn(P); } catch (e) { /* the room is not open on this page */ }
            });
            row.appendChild(b);
        }

        flow(COPY.openConflict, function (P) { P.conflict(); });
        flow(COPY.openWall, function (P) { P.open('wall'); });
        flow(COPY.openSuggest, function (P) { P.open('suggest'); });

        if (row.childNodes.length) box.appendChild(row);
        else box.appendChild(el('p', 'wod-p', 'Open the room first, and the plant can take it from there.'));
        return box;
    }

    function ask(q) {
        var text = String(q || '').trim();
        if (!text) return;
        build();
        clear(dom.answer);
        if (!state.ready) {
            dom.answer.appendChild(el('p', 'wod-note', 'One moment.'));
            loadKB().then(function (kb) {
                if (!kb) { clear(dom.answer); dom.answer.appendChild(el('p', 'wod-note is-bad', COPY.kbMissing)); return; }
                ask(text);
            });
            return;
        }
        var route = window.WODEngine.route(state.index, text);
        var ar = wantsArabic(text);
        if (route.kind === 'site' && route.entry) dom.answer.appendChild(renderEntry(route.entry, ar));
        else if (route.kind === 'personal') dom.answer.appendChild(renderPersonal());
        else dom.answer.appendChild(renderUnsure(route, ar));
    }

    /* ---------- the launcher ---------- */

    function launcherButton(cls) {
        var b = el('button', cls, '');
        b.type = 'button';
        b.setAttribute('aria-label', COPY.launcher);
        b.title = COPY.launcher;
        b.innerHTML = ICON.chat;
        b.addEventListener('click', show);
        return b;
    }

    function mount() {
        var inRoom = !!document.getElementById('zk-corner-modal');

        var head = document.querySelector('#zk-corner-modal .zk-modal-head');
        if (inRoom && head && !head.querySelector('.wod-head-btn')) {
            var hb = launcherButton('wod-head-btn');
            var close = head.querySelector('#zk-btn-close-modal');
            if (close && close.parentNode === head) head.insertBefore(hb, close);
            else head.appendChild(hb);
        }

        if (!document.querySelector('.wod-fab')) {
            document.body.appendChild(launcherButton('wod-fab' + (inRoom ? ' is-room' : '')));
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();

    /* Preload quietly so the first question is instant. */
    if (typeof fetch === 'function') setTimeout(function () { loadKB(); }, 1200);

    window.WOD = { open: show, close: hide, ask: ask, copy: COPY };
})();
