/* ==========================================================================
   The card's PIN.

   A printed card is the key to a room: anyone holding it opens the room with
   no name and no password. This file adds the second thing a key needs - four
   digits the couple set themselves in their own settings - and asks for them
   on the card page, before the room is opened at all.

   Three things this is careful about:

   1. The digits are never stored. What is stored is a PBKDF2-SHA256 hash of
      them with a random salt, in the same shape the room already uses for its
      other verifiers (pbkdf2$<rounds>$<salt>$<hash>).

   2. A wrong PIN is counted on the card's own record in the database, not
      only in the browser, so a lockout survives a reload, a new tab and a
      second phone. The count is kept on the device as well, and the longer of
      the two locks wins.

   3. A room with no PIN set is untouched: the card opens it exactly as it did
      before this file existed. Every card already printed keeps working.

   What this is not: a server. The card's own identity can read the room, so
   the PIN is checked in the browser against the verifier in the room's
   settings. It stops the person who finds the card; it is not a lock on the
   data itself.
   ========================================================================== */
(function () {
    'use strict';

    if (window.AthrCardPin) return;

    var ITER = 310000;          /* PBKDF2 rounds: about a third of a second, once */
    var PIN_LEN = 4;
    /* Wrong PINs before a lock, and how long each lock lasts. Escalating, so
       someone sitting there guessing gets minutes first, then an hour, then a
       day. */
    var LOCK_STEPS = [
        { at: 5, min: 15 },
        { at: 8, min: 60 },
        { at: 11, min: 24 * 60 }
    ];
    var MARK = 'athr_card_ok_';   /* sessionStorage: this tab passed the PIN */

    /* ---- the hash --------------------------------------------------------- */

    function subtle() {
        try { return (window.crypto && (window.crypto.subtle || window.crypto.webkitSubtle)) || null; }
        catch (e) { return null; }
    }
    function b64(bytes) {
        var s = '', u = new Uint8Array(bytes);
        for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
        return btoa(s);
    }
    function unb64(str) {
        var bin = atob(String(str || '')), out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }
    async function derive(pin, salt, iterations, bytes) {
        var st = subtle();
        if (!st) throw new Error('no crypto');
        var key = await st.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
        var bits = await st.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iterations, hash: 'SHA-256' }, key, bytes * 8);
        return new Uint8Array(bits);
    }
    async function make(pin) {
        var salt = window.crypto.getRandomValues(new Uint8Array(16));
        var bits = await derive(pin, salt, ITER, 32);
        return 'pbkdf2$' + ITER + '$' + b64(salt) + '$' + b64(bits);
    }
    async function verify(pin, stored) {
        if (!stored || typeof stored !== 'string' || stored.indexOf('pbkdf2$') !== 0) return false;
        var parts = stored.split('$');
        if (parts.length !== 4) return false;
        var iterations = parseInt(parts[1], 10);
        if (!iterations || iterations < 1) return false;
        var salt, expected;
        try { salt = unb64(parts[2]); expected = unb64(parts[3]); } catch (e) { return false; }
        var got;
        try { got = await derive(pin, salt, iterations, expected.length); } catch (e) { return false; }
        if (got.length !== expected.length) return false;
        var diff = 0;
        for (var i = 0; i < got.length; i++) diff |= got[i] ^ expected[i];
        return diff === 0;
    }

    /* ---- the record in the room ------------------------------------------- */

    /* users/<vault>/settings/cardPin = { v:1, h:'pbkdf2$...', at:<ms> }.
       Only the couple (and the master) can write it; a card can read it, which
       is what lets the card page check the PIN at all. */
    async function readRecord(db, vault) {
        if (!db || !vault) return null;
        var snap = await db.ref('users/' + vault + '/settings/cardPin').once('value');
        var rec = snap && snap.val();
        if (!rec || !rec.h) return null;
        return rec;
    }
    async function writeRecord(db, vault, pin) {
        var h = await make(pin);
        await db.ref('users/' + vault + '/settings/cardPin').set({ v: 1, h: h, at: Date.now() });
    }
    async function clearRecord(db, vault) {
        /* Not a delete. The room's write gate (vault-safety.js) drops any
           empty, null or default write on purpose - that rule is what stopped
           a half-loaded room wiping a real one - so remove() and set(null) are
           both swallowed there and the switch would say "removed" while the
           PIN stayed. What the gate does allow is a real value, so removing
           the PIN writes a small record that says, in as many words, that
           there is no PIN. The card page reads any record without a hash as
           "no PIN", so the door opens exactly as it did before one was set. */
        await db.ref('users/' + vault + '/settings/cardPin').set({ v: 0, off: true, at: Date.now() });
    }

    /* ---- how many tries are left ------------------------------------------ */

    function lockMinutes(fails) {
        var m = 0;
        for (var i = 0; i < LOCK_STEPS.length; i++) if (fails >= LOCK_STEPS[i].at) m = LOCK_STEPS[i].min;
        return m;
    }
    function triesLeft(fails) {
        var next = 0;
        for (var i = 0; i < LOCK_STEPS.length; i++) {
            if (fails < LOCK_STEPS[i].at) { next = LOCK_STEPS[i].at; break; }
        }
        return next ? Math.max(0, next - fails) : 0;
    }
    function localKey(token, name) { return 'athr_pin_' + name + '_' + token; }
    function localRead(token) {
        try {
            return {
                f: parseInt(localStorage.getItem(localKey(token, 'f')) || '0', 10) || 0,
                l: parseInt(localStorage.getItem(localKey(token, 'l')) || '0', 10) || 0
            };
        } catch (e) { return { f: 0, l: 0 }; }
    }
    function localWrite(token, f, l) {
        try {
            localStorage.setItem(localKey(token, 'f'), String(f));
            localStorage.setItem(localKey(token, 'l'), String(l));
        } catch (e) { }
    }
    /* The card's own row: cards/<token>/seen already belongs to the card, and
       the rules let the card write it. The PIN counts live there beside the
       "last opened" time, so they travel with the card. */
    async function serverTries(db, token) {
        try {
            var snap = await db.ref('cards/' + token + '/seen').once('value');
            var v = snap && snap.val();
            if (!v) return { f: 0, l: 0 };
            return { f: parseInt(v.pinF || 0, 10) || 0, l: parseInt(v.pinL || 0, 10) || 0 };
        } catch (e) { return { f: 0, l: 0 }; }
    }
    async function readTries(db, token) {
        var local = localRead(token);
        var server = await serverTries(db, token);
        return { f: Math.max(local.f, server.f), l: Math.max(local.l, server.l) };
    }
    async function writeTries(db, token, f, l) {
        localWrite(token, f, l);
        try {
            var patch = { at: Date.now(), pinF: f, pinL: l };
            await db.ref('cards/' + token + '/seen').update(patch);
        } catch (e) { /* the device lock still holds */ }
    }

    /* ---- words ------------------------------------------------------------ */

    function words(lang) {
        if (lang === 'en') return {
            title: 'This card is locked',
            sub: 'Enter the 4 digits you set in the room settings.',
            wrong: function (n) { return n === 1 ? 'Not it. One try left.' : 'Not it. ' + n + ' tries left.'; },
            lockedTitle: 'Too many tries',
            locked: function (t) { return 'This card is locked for ' + t + '. Try again after that.'; },
            lockedSub: 'If the digits are not with you, they can be changed from the room settings by name and password.',
            again: 'Try again',
            checking: 'Checking...',
            nosecure: 'This phone cannot check the PIN. Open the room by name and password.',
            min: function (n) { return n + (n === 1 ? ' minute' : ' minutes'); },
            hour: function (n) { return n + (n === 1 ? ' hour' : ' hours'); }
        };
        return {
            title: 'الكارت مقفول',
            sub: 'اكتب الـ4 أرقام اللي انتوا حطيتوها في إعدادات الأوضة.',
            wrong: function (n) {
                if (n === 1) return 'الرقم مش صح. فاضلة محاولة واحدة.';
                if (n === 2) return 'الرقم مش صح. فاضلتين.';
                if (n > 2 && n <= 10) return 'الرقم مش صح. فاضل ' + n + ' محاولات.';
                return 'الرقم مش صح. فاضل ' + n + ' محاولة.';
            },
            lockedTitle: 'قفلنا الكارت',
            locked: function (t) { return 'محاولات كتير، فقفلنا الكارت ' + t + '. جرّب تاني بعد كده.'; },
            lockedSub: 'لو الأرقام مش معاك، تقدروا تغيّروها من إعدادات الأوضة بالاسم وكلمة السر.',
            again: 'حاول تاني',
            checking: 'بنراجع الرقم...',
            nosecure: 'الموبايل ده مش قادر يراجع الرقم. افتحوا الأوضة بالاسم وكلمة السر.',
            min: function (n) { return n === 1 ? 'دقيقة' : (n === 2 ? 'دقيقتين' : (n <= 10 ? n + ' دقايق' : n + ' دقيقة')); },
            hour: function (n) { return n === 1 ? 'ساعة' : (n === 2 ? 'ساعتين' : (n <= 10 ? n + ' ساعات' : n + ' ساعة')); }
        };
    }
    function span(ms, W) {
        var mins = Math.max(1, Math.ceil(ms / 60000));
        if (mins < 60) return W.min(mins);
        var hours = Math.round(mins / 60);
        return W.hour(hours);
    }
    function spanClock(ms) {
        var s = Math.max(0, Math.ceil(ms / 1000));
        var m = Math.floor(s / 60), r = s % 60;
        return m + ':' + (r < 10 ? '0' : '') + r;
    }

    /* ---- the gate on the card page ---------------------------------------- */

    var CSS = [
        /* The card page's own palette and its own face: Nile blue ground,
           the cream card the page already uses for its "this card is not
           active" state, warm tile, ink text, rust for a wrong code. */
        '.zkp-wrap{width:100%;max-width:360px;margin:0 auto;text-align:center;direction:inherit;',
        'font-family:\'IBM Plex Sans Arabic\',\'Nunito\',system-ui,-apple-system,\'Segoe UI\',Tahoma,sans-serif}',
        '.zkp-plant{width:124px;height:auto;display:block;margin:0 auto 12px;opacity:.96}',
        '.zkp-card{background:#FFFDF8;border:1px solid #E6DFD5;border-radius:22px;padding:24px 20px 20px;text-align:center}',
        '.zkp-title{margin:0;font-size:19px;font-weight:700;color:#2A211C;letter-spacing:-.01em}',
        '.zkp-sub{margin:8px 0 0;font-size:13px;line-height:1.8;color:#6B625B}',
        '.zkp-boxes{position:relative;display:flex;justify-content:center;gap:10px;margin:20px 0 4px;direction:ltr}',
        '.zkp-box{width:50px;height:56px;border-radius:14px;border:1px solid #E6DFD5;background:#fff;',
        'display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#2A211C;',
        'transition:border-color .18s,box-shadow .18s,transform .18s}',
        '.zkp-box.is-on{border-color:#D8C3B6;background:#FFFDF8}',
        '.zkp-box.is-focus{border-color:#23404E;box-shadow:0 0 0 3px rgba(35,64,78,.10)}',
        '.zkp-input{position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;background:transparent;',
        'font-size:16px;letter-spacing:.4em;color:transparent;caret-color:transparent}',
        '.zkp-note{min-height:18px;margin:8px 0 0;font-size:12.5px;font-weight:700;color:#8F3F1C;line-height:1.8}',
        '.zkp-note.is-ok{color:#2F6B4F}',
        '.zkp-shake{animation:zkpShake .38s cubic-bezier(.36,.07,.19,.97) both}',
        '@keyframes zkpShake{10%,90%{transform:translateX(-1px)}20%,80%{transform:translateX(2px)}',
        '30%,50%,70%{transform:translateX(-4px)}40%,60%{transform:translateX(4px)}}',
        '.zkp-mark{width:46px;height:46px;border-radius:14px;margin:0 auto 14px;display:grid;place-items:center;',
        'background:#F3EEE6;color:#8F3F1C}',
        '.zkp-mark svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
        '.zkp-again{margin-top:16px;border:1px solid #E6DFD5;background:#fff;color:#2A211C;font:inherit;font-size:13px;',
        'font-weight:700;padding:11px 18px;border-radius:12px;cursor:pointer}',
        '.zkp-again:active{background:#F7F3ED}',
        '.zkp-clock{display:block;margin-top:4px;font-size:21px;font-weight:700;color:#2A211C;letter-spacing:.04em}'
    ].join('');

    function styleOnce() {
        if (document.getElementById('zk-pin-style')) return;
        var st = document.createElement('style');
        st.id = 'zk-pin-style';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    /* opts: {db, token, vault, lang, onPass} */
    async function gate(opts) {
        var db = opts.db, token = opts.token, lang = opts.lang === 'en' ? 'en' : 'ar';
        var W = words(lang);
        var tries = await readTries(db, token);

        styleOnce();
        var cover = document.querySelector('.cover');
        if (cover) cover.style.display = 'none';
        document.body.classList.remove('is-dead');

        var host = document.createElement('div');
        host.className = 'zkp-wrap';
        host.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
        host.setAttribute('lang', lang);
        document.querySelector('.wrap').appendChild(host);

        var locked = tries.l > Date.now();
        var fails = tries.f;

        if (locked) { renderLocked(tries.l); return; }
        renderPad();

        function plant() {
            return '<img class="zkp-plant" src="plant/7-full.webp" alt="" aria-hidden="true">';
        }

        function renderPad() {
            host.innerHTML =
                plant() +
                '<div class="zkp-card">' +
                '<h1 class="zkp-title">' + W.title + '</h1>' +
                '<p class="zkp-sub">' + W.sub + '</p>' +
                '<div class="zkp-boxes" id="zkp-boxes">' +
                '<div class="zkp-box" data-i="0"></div>' +
                '<div class="zkp-box" data-i="1"></div>' +
                '<div class="zkp-box" data-i="2"></div>' +
                '<div class="zkp-box" data-i="3"></div>' +
                '<input class="zkp-input" id="zkp-input" type="tel" inputmode="numeric" pattern="[0-9]*" ' +
                'maxlength="4" autocomplete="one-time-code" aria-label="' + W.sub + '">' +
                '</div>' +
                '<p class="zkp-note" id="zkp-note" role="status" aria-live="polite"></p>' +
                '</div>';

            var input = host.querySelector('#zkp-input');
            var note = host.querySelector('#zkp-note');
            var boxes = host.querySelectorAll('.zkp-box');

            function paint() {
                var v = String(input.value || '').replace(/\D/g, '').slice(0, PIN_LEN);
                input.value = v;
                for (var i = 0; i < boxes.length; i++) {
                    boxes[i].textContent = v[i] || '';
                    boxes[i].classList.toggle('is-on', !!v[i]);
                    boxes[i].classList.toggle('is-focus', i === v.length && document.activeElement === input);
                }
                return v;
            }
            function submit() {
                var v = paint();
                if (v.length < PIN_LEN) return;
                input.blur();
                note.className = 'zkp-note';
                note.textContent = W.checking;
                check(v);
            }
            input.addEventListener('input', function () { paint(); if (input.value.length >= PIN_LEN) submit(); });
            input.addEventListener('focus', paint);
            input.addEventListener('blur', paint);
            input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
            host.querySelector('#zkp-boxes').addEventListener('click', function () { input.focus(); });
            setTimeout(function () { try { input.focus(); } catch (e) { } }, 120);

            async function check(pin) {
                var ok = false;
                try { ok = await verify(pin, opts.record && opts.record.h); }
                catch (e) { ok = false; }
                if (ok) {
                    await writeTries(db, token, 0, 0);
                    note.className = 'zkp-note is-ok';
                    note.textContent = '';
                    markPassed(token);
                    if (typeof opts.onPass === 'function') opts.onPass();
                    return;
                }
                fails += 1;
                var mins = lockMinutes(fails);
                var until = mins ? Date.now() + mins * 60000 : 0;
                await writeTries(db, token, fails, until);
                if (until) { renderLocked(until); return; }
                var left = triesLeft(fails);
                note.textContent = W.wrong(left);
                var boxesEl = host.querySelector('#zkp-boxes');
                boxesEl.classList.add('zkp-shake');
                setTimeout(function () {
                    boxesEl.classList.remove('zkp-shake');
                    input.value = '';
                    paint();
                    input.focus();
                }, 420);
            }
        }

        function renderLocked(until) {
            var timer = null;
            function paintLocked() {
                var ms = until - Date.now();
                if (ms <= 0) {
                    if (timer) clearInterval(timer);
                    host.innerHTML = '';
                    renderPad();
                    return;
                }
                var left = span(ms, W);
                host.innerHTML =
                    plant() +
                    '<div class="zkp-card">' +
                    '<div class="zkp-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="10.5" width="16" height="10" rx="2.5"></rect>' +
                    '<path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"></path></svg></div>' +
                    '<h1 class="zkp-title">' + W.lockedTitle + '</h1>' +
                    '<p class="zkp-sub">' + W.locked(left) + '</p>' +
                    '<span class="zkp-clock" id="zkp-clock">' + spanClock(ms) + '</span>' +
                    '<p class="zkp-sub" style="font-size:12px;opacity:.85">' + W.lockedSub + '</p>' +
                    '<button type="button" class="zkp-again" id="zkp-again">' + W.again + '</button>' +
                    '</div>';
                var clock = host.querySelector('#zkp-clock');
                if (clock) clock.textContent = spanClock(ms);
                var btn = host.querySelector('#zkp-again');
                if (btn) btn.addEventListener('click', function () {
                    if (Date.now() < until) { paintLocked(); return; }
                    if (timer) clearInterval(timer);
                    host.innerHTML = '';
                    renderPad();
                });
            }
            paintLocked();
            timer = setInterval(paintLocked, 1000);
        }
    }

    function markPassed(token) {
        try { sessionStorage.setItem(MARK + token, String(Date.now())); } catch (e) { }
    }
    function passedThisTab(token) {
        try { return !!sessionStorage.getItem(MARK + token); } catch (e) { return null; }
    }

    /* ---- the door in the room --------------------------------------------- */

    /* A guest session made by a card carries the card's token. If that card
       needs a PIN and this tab has not passed it, the room is not shown: the
       card page asks first. A session with no card token (a preview, an
       invite, anything older) is left exactly as it was, and so is every
       room with no PIN set, because the card page marks a PIN-less card as
       passed before it opens the room. */
    function guardRoom() {
        if (/card\.html$/i.test(location.pathname)) return;
        var session = null;
        try { session = JSON.parse(localStorage.getItem('zekra_session_id') || 'null'); } catch (e) { return; }
        if (!session || String(session.role || '') !== 'guest' || !session.card) return;
        var ok = passedThisTab(session.card);
        if (ok === null) return;              /* no sessionStorage: never loop */
        if (ok) return;
        try { location.replace('card.html?c=' + encodeURIComponent(session.card)); } catch (e) { }
    }

    /* ---- the switch in the room's settings -------------------------------- */

    var ROOM_ID = 'zk-pin-room';
    var roomBusy = false;

    function roomLang() {
        try { if (window.zkCardSay) return null; } catch (e) { }
        return null;
    }
    function say(ar, en) {
        try { if (typeof window.zkCardSay === 'function') return window.zkCardSay(ar, en); } catch (e) { }
        var l = '';
        try { l = document.documentElement.getAttribute('data-zk-lang') || ''; } catch (e) { }
        return l === 'en' ? en : ar;
    }
    function roomVault() {
        try { if (typeof window.zkCardRoomVault === 'function') return window.zkCardRoomVault(); } catch (e) { }
        return '';
    }

    function roomBlock(rec) {
        var has = !!(rec && rec.h);
        var changed = has && rec.at ? new Date(rec.at) : null;
        var stamp = '';
        if (changed) {
            try {
                stamp = changed.toLocaleDateString(say('ar-EG', 'en-GB'), { day: 'numeric', month: 'short' });
            } catch (e) { stamp = ''; }
        }
        var head = '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-[9px] font-black uppercase tracking-widest text-slate-400">' +
            say('قفل الكارت', 'Card PIN') + '</span>' +
            (has
                ? '<span class="text-[9px] font-black uppercase tracking-widest text-emerald-600">' +
                  say('مقفول ✓', 'On ✓') + (stamp ? ' · ' + stamp : '') + '</span>'
                : '<span class="text-[9px] font-black uppercase tracking-widest text-slate-400">' +
                  say('مفيش قفل', 'Not set') + '</span>') +
            '</div>';

        var body = has
            ? '<p class="mt-2 text-[10px] text-slate-500 font-bold leading-relaxed">' +
              say('الكارت بقى بيسأل على الـ4 أرقام قبل ما الأوضة تفتح. الدخول بالاسم وكلمة السر مش بيسأل.',
                  'The card now asks for the 4 digits before the room opens. Signing in by name and password does not.') +
              '</p>'
            : '<p class="mt-2 text-[10px] text-slate-500 font-bold leading-relaxed">' +
              say('الكارت بيفتح الأوضة على طول. حطّوا 4 أرقام، وبعدها أي حد يلاقي الكارت لازم يكتبها الأول. الدخول بالاسم وكلمة السر مش بيتأثر.',
                  'The card opens the room straight away. Set 4 digits, and whoever finds the card has to type them first. Signing in by name and password is not affected.') +
              '</p>';

        var form = '<div class="flex gap-2 mt-3">' +
            '<input id="zk-pin-new" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" ' +
            'autocomplete="off" aria-label="' + say('4 أرقام', '4 digits') + '" ' +
            'class="flex-1 min-w-0 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 text-[15px] font-black text-center tracking-[.5em] text-slate-800 outline-none" ' +
            'placeholder="••••" style="direction:ltr">' +
            '<button type="button" id="zk-pin-save" class="shrink-0 bg-slate-900 text-white rounded-xl px-3 py-2.5 text-[10px] font-black uppercase tracking-widest">' +
            (has ? say('غيّره', 'Change') : say('حط القفل', 'Set PIN')) + '</button>' +
            '</div>';

        var remove = has
            ? '<button type="button" id="zk-pin-off" class="mt-2 w-full bg-white border border-slate-200 text-slate-500 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest">' +
              say('شيل القفل', 'Remove the PIN') + '</button>'
            : '';

        return '<div id="' + ROOM_ID + '" class="mt-3 rounded-2xl bg-white border border-slate-100 p-3">' +
            head + body + form + remove +
            '<p id="zk-pin-note" class="mt-2 text-[10px] font-bold leading-relaxed text-slate-400" role="status" aria-live="polite"></p>' +
            '</div>';
    }

    function canEditRoom() {
        /* a card session and the master's read-only view cannot write the
           room, so the switch is not shown to them at all */
        try { if (window.ZK_INSPECT === true) return false; } catch (e) { }
        try {
            var s = JSON.parse(localStorage.getItem('zekra_session_id') || 'null');
            if (s && String(s.role || '') === 'guest') return false;
        } catch (e) { }
        return true;
    }

    async function paintRoom() {
        var box = document.getElementById('zk-card-body');
        if (!box) return;
        if (!canEditRoom()) return;
        var vault = roomVault();
        if (!vault) return;
        var old = document.getElementById(ROOM_ID);
        if (old) old.parentNode.removeChild(old);
        var rec = null;
        try { rec = await readRecord(firebase.database(), vault); } catch (e) { rec = null; }
        var host = document.createElement('div');
        host.innerHTML = roomBlock(rec);
        var block = host.firstChild;
        box.appendChild(block);
        wireRoom(block, vault, rec);
    }

    function note(block, text, bad) {
        var el = block.querySelector('#zk-pin-note');
        if (!el) return;
        el.textContent = text;
        el.className = 'mt-2 text-[10px] font-bold leading-relaxed ' + (bad ? 'text-red-600' : 'text-emerald-600');
    }

    function wireRoom(block, vault, rec) {
        var input = block.querySelector('#zk-pin-new');
        var save = block.querySelector('#zk-pin-save');
        var off = block.querySelector('#zk-pin-off');
        if (input) {
            input.addEventListener('input', function () {
                var v = String(input.value || '').replace(/\D/g, '').slice(0, PIN_LEN);
                if (input.value !== v) input.value = v;
            });
        }
        if (save) save.addEventListener('click', async function () {
            if (roomBusy) return;
            var pin = String((input && input.value) || '').replace(/\D/g, '');
            if (pin.length !== PIN_LEN) {
                note(block, say('اكتب 4 أرقام بالظبط.', 'Type exactly 4 digits.'), true);
                if (input) input.focus();
                return;
            }
            if (rec && rec.h && !window.confirm(say('تغيّر الرقم؟ الكارت هيسأل على الجديد من دلوقتي.',
                'Change the PIN? The card will ask for the new one from now on.'))) return;
            roomBusy = true;
            if (save) { save.disabled = true; save.textContent = say('بنحفظ…', 'Saving…'); }
            try {
                await writeRecord(firebase.database(), vault, pin);
                await paintRoom();
                var fresh = document.getElementById(ROOM_ID);
                if (fresh) note(fresh, say('اتحفظ ✓ من دلوقتي الكارت بيسأل على الأرقام دي. خزّنها في مكان آمن.',
                    'Saved ✓ From now on the card asks for these digits. Keep them somewhere safe.'), false);
            } catch (e) {
                roomBusy = false;
                if (save) { save.disabled = false; save.textContent = say('حط القفل', 'Set PIN'); }
                note(block, say('مش عارف أحفظ القفل: ', 'Could not save the PIN: ') + ((e && e.message) || ''), true);
            }
            roomBusy = false;
        });
        if (off) off.addEventListener('click', async function () {
            if (roomBusy) return;
            if (!window.confirm(say('تشيل القفل؟ الكارت هيرجع يفتح الأوضة على طول من غير أرقام.',
                'Remove the PIN? The card will open the room straight away again, with no digits.'))) return;
            roomBusy = true;
            try {
                await clearRecord(firebase.database(), vault);
                await paintRoom();
                var fresh = document.getElementById(ROOM_ID);
                if (fresh) note(fresh, say('اتشال. الكارت فتحه زي الأول.', 'Removed. The card opens as before.'), false);
            } catch (e) {
                note(block, say('مش عارف أشيل القفل: ', 'Could not remove the PIN: ') + ((e && e.message) || ''), true);
            }
            roomBusy = false;
        });
    }

    /* The room draws this block itself, so the PIN goes in the same place the
       cards are: wrap the room's own renderer and add one row after it. The
       room's code is not touched. */
    function installRoom() {
        if (!document.getElementById('zk-card-body')) return false;
        if (typeof window.zkRenderCardBlock !== 'function') return false;
        if (window.zkRenderCardBlock.__zkPinWrapped) return true;
        var orig = window.zkRenderCardBlock;
        var wrapped = async function () {
            var out = await orig.apply(this, arguments);
            try { await paintRoom(); } catch (e) { }
            return out;
        };
        wrapped.__zkPinWrapped = true;
        window.zkRenderCardBlock = wrapped;
        /* the room may have drawn the card block before this file was ready */
        setTimeout(function () { try { paintRoom(); } catch (e) { } }, 60);
        return true;
    }

    function boot() {
        if (!document.getElementById('zk-card-body')) return;
        var tries = 0;
        var t = setInterval(function () {
            tries += 1;
            if (installRoom() || tries > 60) clearInterval(t);
        }, 500);
    }

    window.AthrCardPin = {
        LEN: PIN_LEN,
        make: make,
        verify: verify,
        read: readRecord,
        write: writeRecord,
        clear: clearRecord,
        gate: gate,
        markPassed: markPassed,
        readTries: readTries,
        installRoom: installRoom,
        paintRoom: paintRoom
    };

    /* The room guard runs now, while the page is still being parsed: a card
       session that has not passed the PIN must not paint the room first and
       ask afterwards. The settings switch can wait for the page. */
    try { guardRoom(); } catch (e) { }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
