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

   There is no model in the written answers. The model is asked only when the
   written guide is not sure, through the Worker in MODEL_URL, and it is sent
   nothing but the question you typed and the public guide entries closest to
   it. Know Me answers are never read from this file and never sent. The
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
        unsureLeadAr: 'مش موجود في دليل الموقع، ومش هخمّن.',
        support: 'Send it to support instead',
        personalLead: 'That is not a how-to. One of these is better than anything I could say:',
        personalAr: 'مش دي حاجة شرح، دي حاجة تتحكي.',
        openConflict: 'Say what is wrong',
        openConflictAr: 'قول اللي مضايقك',
        openWallAr: 'اطلب نتكلم',
        openSuggestAr: 'حاجة صغيرة تفرحها',
        openWall: 'Ask to talk',
        openSuggest: 'One small thing to make them happy',
        where: 'Where',
        whereAr: 'فين',
        limits: 'What it does not do',
        limitsAr: 'اللي مش بيعمله',
        source: 'From what we have written',
        sourceAr: 'من المكتوب عندنا',
        closeTo: 'Close to',
        closeToAr: 'قريب من',
        supportAr: 'ابعت للدعم بدل كده',
        nothing: 'Nothing you type here is saved.',
        footer: 'Answers come from a written guide to this site. When the guide is not sure, a model answers, and only the words you typed are sent.',
        footerAr: 'الإجابات من قائمة مكتوبة عن الموقع ده. لو القائمة مش متأكدة، موديل بيجاوب، واللي كتبته انت بس هو اللي بيتبعت.',
        modelTitle: 'An answer from the model',
        modelTitleAr: 'إجابة من الموديل',
        modelNote: 'Written by a model from the written guide to this site. Only what you typed was sent. Your Know Me answers are never sent.',
        modelNoteAr: 'مكتوبة بموديل من الدليل المكتوب عن الموقع. اللي كتبته انت بس هو اللي اتبعت. إجابات اعرفني مش بتتبعت أبداً.',
        modelWaiting: 'Asking the model...',
        modelWaitingAr: 'بسأل الموديل...',
        /* When the model does not answer at all. */
        modelFailed: 'The model did not answer just now. Send it to support instead.',
        modelFailedAr: 'الموديل ماردّش دلوقتي. ابعت للدعم بدل كده.',
        examples: ['How do I invite my partner?', 'How does the plant grow?', 'Why is a feature not working?'],
        examplesAr: ['إزاي أدعو شريكي؟', 'النبتة بتكبر إزاي؟', 'ليه حاجة مش شغالة؟'],
        suggestions: 'You can ask',
        kbMissing: 'The guide did not load. Open the page again on a network once, and it will be kept on the phone.'
    };

    var state = { kb: null, index: null, ready: false, open: false, last: '' };

    var ARABIC = /[\u0600-\u06FF]/;

    /* The room decides first, because a person reading an Arabic room should
       not get an English answer to an English word. After that the question
       itself decides: type Arabic, read Arabic, even in an English room. */
    function roomIsArabic() {
        try {
            var root = document.documentElement;
            var chosen = root.getAttribute('data-zk-lang');
            /* The room's own rule: Arabic unless it has been switched to
               English. Anything else put an English panel inside an Arabic
               room, which is the one thing he will not have. */
            if (chosen) return chosen !== 'en';
            if (window.ZK_I18N && window.ZK_I18N.lang) return window.ZK_I18N.lang !== 'en';
            var lang = (root.getAttribute('lang') || '').toLowerCase();
            if (lang.indexOf('ar') === 0) return true;
        } catch (e) { /* no document: the room is still Arabic */ }
        return true;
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
        state.ar = ar0;

        var wrap = el('div', 'wod-wrap');
        wrap.hidden = true;
        /* The panel reads in the language it speaks. Inside an Arabic room the
           page itself runs right to left, and an English panel inherited that:
           the heading sat on the right and the punctuation moved to the wrong
           end of the line - ".I am not sure about that one". One attribute on
           the panel fixes the whole sheet, in both languages, and no rule in
           wod.css sets a direction of its own to fight it. */
        wrap.setAttribute('dir', ar0 ? 'rtl' : 'ltr');
        wrap.setAttribute('lang', ar0 ? 'ar' : 'en');

        var sheet = el('div', 'wod-sheet');
        sheet.setAttribute('dir', ar0 ? 'rtl' : 'ltr');
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-modal', 'true');
        sheet.setAttribute('aria-labelledby', 'wod-title');

        var head = el('header', 'wod-head');
        var titles = el('div', 'wod-titles');
        var h = el('h2', 'wod-title', ar0 ? COPY.titleAr : COPY.title);
        h.id = 'wod-title';
        if (ar0) { h.setAttribute('dir', 'rtl'); h.setAttribute('lang', 'ar'); }
        titles.appendChild(h);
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

    /* The room has its own language switch, and a couple can use it with the
       sheet in front of them. The panel speaks one language, so when the room's
       language stops matching the one the sheet was built in, the sheet is built
       again from this same code: same heading, same button, same chips, same
       footer, same margins, only the language differs. The question that was on
       screen is asked again, so the answer arrives in the new language instead
       of sitting there in the old one. */
    function rebuild() {
        var open = !!state.open;
        var typed = (dom.input && dom.input.value) || '';
        var last = state.last || '';
        if (dom.wrap && dom.wrap.parentNode) dom.wrap.parentNode.removeChild(dom.wrap);
        dom = {};
        state.ar = null;
        build();
        if (typed && dom.input) dom.input.value = typed;
        if (open) {
            state.open = true;
            dom.wrap.hidden = false;
            try { dom.input.focus(); } catch (e) { /* the panel still works */ }
        }
        if (last) ask(last);
    }

    /* Watching the attribute the whole site already reads for this: whichever
       code flips the language, the panel notices. It only acts when the answer
       would differ, so it cannot spin. */
    function watchLang() {
        if (watchLang.done) return;
        watchLang.done = true;
        if (!window.MutationObserver) return;
        try {
            var mo = new MutationObserver(function () {
                if (!dom.wrap) return;
                if (roomIsArabic() === state.ar) return;
                rebuild();
            });
            mo.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ['data-zk-lang', 'lang', 'dir']
            });
        } catch (e) { /* the panel keeps the language it was built in */ }
    }

    /* ---------- where the guide falls short, for us and not for them ----------

       Every question the written guide cannot answer is a gap in the guide, and
       the gaps cannot be found by reading the code: the only evidence of which
       entry is missing is what people actually ask, and what they ask is the
       one thing that must not be kept. Know Me answers and personal questions
       are never sent anywhere, and a log of typed words would be that promise
       broken by the back door.

       So the row carries the shape of the question and never the question: the
       language it was asked in, how many words it was, and the entries it came
       closest to with their scores. That is enough to read "a lot of people ask
       about the card and land near card-use" and to know what to write next,
       and it says nothing about who asked or what they said. Personal routes
       never reach this at all. */

    function gapShape(route, text, arabic) {
        var words = String(text == null ? '' : text).trim().split(/\s+/).filter(Boolean).length;
        var near = ((route && route.ranked) || []).slice(0, 3).map(function (r) {
            return r.entry.id + ' ' + Number(r.score).toFixed(2);
        }).join(', ');
        return (arabic ? 'ar' : 'en') + ' · ' + words + ' words · near: ' + (near || 'nothing');
    }

    function logRow(title, component) {
        try {
            if (!window.zkError || typeof window.zkError.capture !== 'function') return;
            window.zkError.capture('guide', new Error(title), {
                component: component,
                title: title,
                severity: 'warning',
                /* a gap is not a person: no vault, no account, no words */
                noContext: true
            });
        } catch (e) { /* the answer matters more than the log */ }
    }

    function logGap(route, text, arabic) {
        logRow('guide gap: ' + gapShape(route, text, arabic), 'the guide');
    }

    function logModelMiss() {
        logRow('the model did not answer', 'the guide');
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
        /* Where the answer came from, in the couple's words. The entry's id is
           ours - it names a file in our guide - and it was printed under every
           answer as "من القائمة room-open", which is a name only we use. The
           card says "from what we have written" and nothing else. */
        src.appendChild(el('span', null, ar ? COPY.sourceAr : COPY.source));
        box.appendChild(src);

        return box;
    }

    function renderUnsure(route, arabic) {
        var ar = !!arabic;
        var box = el('article', 'wod-card is-quiet');
        if (ar) {
            box.setAttribute('dir', 'rtl');
            box.setAttribute('lang', 'ar');
            /* An Arabic room reads Arabic only: the English title and the
               English lead were sitting under the Arabic heading. */
            box.appendChild(el('h3', 'wod-card-title', COPY.unsureAr));
            box.appendChild(el('p', 'wod-p', COPY.unsureLeadAr));
        } else {
            box.appendChild(el('h3', 'wod-card-title', COPY.unsure));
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

    /* ---------- the model, only when the guide is not sure ---------- */

    /* The proxy. The key lives in the Worker, never here. */
    var MODEL_URL = 'https://athr-companion.yossifahmed94542.workers.dev';

    /* Only public guide entries travel as context. Nothing from the room,
       and never anything from Know Me. */
    function ctxFor(route) {
        var ranked = (route && route.ranked) || [];
        var out = [];
        ranked.slice(0, 3).forEach(function (r) {
            var e = r && r.entry;
            if (!e) return;
            var steps = (e.steps || []).slice(0, 3).join(' ');
            out.push('[' + e.id + '] ' + e.title + ' :: ' + steps + (e.where ? ' (where: ' + e.where + ')' : ''));
        });
        return out.join('\n').slice(0, 2400);
    }

    function renderModel(text, arabic) {
        var ar = !!arabic;
        var box = el('article', 'wod-card is-warm');
        box.appendChild(el('h3', 'wod-card-title', ar ? COPY.modelTitleAr : COPY.modelTitle));
        var p = el('p', 'wod-p', text);
        if (ar) { p.setAttribute('dir', 'rtl'); p.setAttribute('lang', 'ar'); }
        box.appendChild(p);
        var note = el('p', 'wod-source', ar ? COPY.modelNoteAr : COPY.modelNote);
        box.appendChild(note);
        return box;
    }

    function askModel(text, arabic, route) {
        if (typeof fetch !== 'function') return;
        var ar = !!arabic;
        /* The answer area this question was asked in. A reply that arrives after
           the sheet has been built again belongs to the old sheet, not to the
           one on screen, so it is written where it was asked and nowhere else. */
        var host = dom.answer;
        var waiting = el('p', 'wod-note', ar ? COPY.modelWaitingAr : COPY.modelWaiting);
        host.appendChild(waiting);
        function done() { if (waiting.parentNode) waiting.parentNode.removeChild(waiting); }
        /* The model is a fallback, so a fallback that says nothing leaves the
           person staring at "Asking the model..." with no answer and no way
           forward. It says so, and points at the support button that is already
           on the card above. */
        function failed() {
            /* the fallback that was supposed to cover the gap did not answer
               either, which is its own signal: the guide needs the entry more */
            logModelMiss();
            if (!host.isConnected) return;
            var p = el('p', 'wod-note', ar ? (COPY.modelFailedAr || COPY.supportAr) : COPY.modelFailed);
            if (ar) { p.setAttribute('dir', 'rtl'); p.setAttribute('lang', 'ar'); }
            host.appendChild(p);
        }
        var body;
        try {
            body = JSON.stringify({ q: text, lang: ar ? 'ar' : 'en', ctx: ctxFor(route) });
        } catch (e) { done(); return; }
        fetch(MODEL_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: body
        }).then(function (r) {
            return r.json();
        }).then(function (data) {
            done();
            if (!data || data.unsure || !data.text) { failed(); return; }
            if (!host.isConnected) return;
            host.appendChild(renderModel(String(data.text), ar));
        }).catch(function () {
            done();
            failed();
        });
    }

    function renderPersonal(arabic) {
        var ar = !!arabic;
        var box = el('article', 'wod-card is-warm');
        if (ar) {
            box.setAttribute('dir', 'rtl');
            box.setAttribute('lang', 'ar');
        }
        box.appendChild(el('h3', 'wod-card-title', ar ? COPY.personalAr : COPY.personalLead));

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

        flow(ar ? COPY.openConflictAr : COPY.openConflict, function (P) { P.conflict(); });
        flow(ar ? COPY.openWallAr : COPY.openWall, function (P) { P.open('wall'); });
        flow(ar ? COPY.openSuggestAr : COPY.openSuggest, function (P) { P.open('suggest'); });

        if (row.childNodes.length) box.appendChild(row);
        else box.appendChild(el('p', 'wod-p', 'Open the room first, and the plant can take it from there.'));
        return box;
    }

    function ask(q) {
        var text = String(q || '').trim();
        if (!text) return;
        state.last = text;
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
        /* The room's language is read now, when the question is asked, so a
           switch inside the room is honoured without a reload. */
        var ar = roomIsArabic();
        if (route.kind === 'site' && route.entry) dom.answer.appendChild(renderEntry(route.entry, ar));
        else if (route.kind === 'personal') dom.answer.appendChild(renderPersonal(ar));
        else {
            /* the guide has no entry for this: record the shape, never the words */
            logGap(route, text, ar);
            dom.answer.appendChild(renderUnsure(route, ar));
            askModel(text, ar, route);
        }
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

    /* One chat in the room, and the plant behind a long press.

       The room used to carry two chat buttons side by side - the couple's and
       the plant's - and a third way into the plant's chat from the sheet's
       header, so the same room offered the same kind of thing three times.
       In the room the plant now has no button of its own: it opens when the
       plant is held, which is the gesture that means "ask the plant" rather
       than "open the room". Outside the room nothing changes. */
    function armLongPress() {
        var pet = document.getElementById('zk-floating-pet');
        if (!pet || pet.__wodHold) return;
        pet.__wodHold = true;
        var timer = null, held = false, release = null;
        var start = function () {
            held = false;
            clearTimeout(timer);
            timer = setTimeout(function () {
                held = true;
                show();
                /* the tail of the same gesture must not also open the room */
                clearTimeout(release);
                release = setTimeout(function () { held = false; }, 900);
            }, 520);
        };
        var stop = function () { clearTimeout(timer); };
        var block = function (e) {
            if (!held) return;
            e.stopPropagation();
            e.preventDefault();
        };
        pet.addEventListener('pointerdown', start);
        pet.addEventListener('touchstart', start, { passive: true });
        ['pointerup', 'pointerleave', 'pointercancel', 'touchend', 'touchcancel', 'scroll'].forEach(function (ev) {
            pet.addEventListener(ev, stop, { passive: true });
        });
        ['pointerup', 'mouseup', 'touchend', 'click'].forEach(function (ev) {
            pet.addEventListener(ev, block, true);
        });
    }

    function mount() {
        var inRoom = !!document.getElementById('zk-corner-modal');

        if (!inRoom && !document.querySelector('.wod-fab')) {
            document.body.appendChild(launcherButton('wod-fab'));
        }
        if (inRoom) armLongPress();
    }

    function start() { mount(); watchLang(); }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    /* Preload quietly so the first question is instant. */
    if (typeof fetch === 'function') setTimeout(function () { loadKB(); }, 1200);

    window.WOD = { open: show, close: hide, ask: ask, copy: COPY };
})();
