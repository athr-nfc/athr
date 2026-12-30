/* ==========================================================================
   A card opens the vault to look at, not to change.

   The card's Firebase identity is given read access to one vault and no write
   access anywhere, so the rules already refuse every write. This file makes
   the page behave like that instead of looking broken: writes stop at the
   browser (so nothing lands in the error center as a permission denial), the
   edit controls are not shown, and one quiet line says what this is.

   It only runs when the session is a card session (role "guest"). A couple's
   own session is untouched.
   ========================================================================== */
(function () {
    'use strict';

    var session = null;
    try { session = JSON.parse(localStorage.getItem('zekra_session_id') || 'null'); } catch (e) { session = null; }
    if (!session || session.role !== 'guest' || !session.id) return;

    window.ATHAR_GUEST = true;

    /* The preview chrome follows the room, not a stale preference: the room
       already says which language it is in, and an Arabic chip over an English
       page is the same mix as an Arabic line under an English button. Falls
       back to the stored choice, then Arabic, the site's default. */
    function currentLang() {
        var l = '';
        try { l = document.documentElement.getAttribute('data-zk-lang') || ''; } catch (e) { }
        if (l === 'ar' || l === 'en') return l;
        try {
            var stored = localStorage.getItem('zk_lang_' + session.id + '_' + (session.side || 'A'));
            var v = String(stored || '').toLowerCase();
            if (v.indexOf('en') === 0) return 'en';
            if (v.indexOf('ar') === 0) return 'ar';
        } catch (e) { }
        return 'ar';
    }
    var COPY = session.preview ? {
        ar: { chip: 'معاينة · أثر', toast: 'دي معاينة. اتفرج على كل حاجة، والتعديل مش متاح.' },
        en: { chip: 'Preview · Athar', toast: 'This is a preview. Look around - editing is off.' }
    } : {
        ar: { chip: 'عرض فقط · كارت أثر', toast: 'الكارت بيفتح الصفحة للعرض. عشان تعدّل، سجّل دخول بحسابك.' },
        en: { chip: 'View only · Athar card', toast: 'A card opens the page to look at. To change anything, sign in to your own account.' }
    };
    function T() { return COPY[currentLang()]; }

    /* ---- 1. no writes from a card -------------------------------------- */
    var saidOnce = false;
    function blocked() {
        if (saidOnce) return;
        saidOnce = true;
        try { toast(T().toast); } catch (e) { }
    }
    var noop = function () { blocked(); return Promise.resolve(); };
    try {
        var proto = firebase.database.Reference && firebase.database.Reference.prototype;
        if (proto) {
            ['set', 'update', 'remove', 'transaction', 'setWithPriority', 'setPriority'].forEach(function (m) {
                if (typeof proto[m] === 'function') proto[m] = noop;
            });
        }
        var od = firebase.database.OnDisconnect && firebase.database.OnDisconnect.prototype;
        if (od) {
            ['set', 'update', 'remove', 'cancel'].forEach(function (m) {
                if (typeof od[m] === 'function') od[m] = noop;
            });
        }
    } catch (e) { }

    /* ---- 2. the quiet line that says what this is ---------------------- */
    /* One visible voice on the page. The plant's own bubble cannot carry it:
       plant-streak.css hides .zk-pet-speech with !important, so a line spoken
       there is spoken into nothing. This pill is the surface a guest can
       actually read, and guest-voice.js asks for it by name. */
    var toastTimer = null;
    function toast(text) {
        var el = document.getElementById('athar-guest-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'athar-guest-toast';
            el.style.cssText = [
                'position:fixed', 'left:50%', 'bottom:calc(22px + env(safe-area-inset-bottom))',
                'transform:translateX(-50%)', 'z-index:2147483000', 'max-width:min(92vw,420px)',
                'background:#2A211C', 'color:#FFF9F2', 'font:600 12.5px/1.6 "IBM Plex Sans Arabic",system-ui,sans-serif',
                'padding:11px 16px', 'border-radius:14px', 'text-align:center',
                'box-shadow:0 10px 30px -18px rgba(42,33,28,.6)'
            ].join(';');
            document.body.appendChild(el);
        }
        /* the line decides its own direction, so an English line in an English
           room is not laid out right-to-left */
        var rtl = /[\u0600-\u06FF]/.test(String(text || ''));
        el.style.direction = rtl ? 'rtl' : 'ltr';
        el.textContent = text;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { if (el && el.parentNode) el.parentNode.removeChild(el); toastTimer = null; }, 5200);
    }
    window.ATHAR_GUEST_TOAST = toast;

    function chip() {
        if (document.getElementById('athar-guest-chip')) return;
        var el = document.createElement('div');
        el.id = 'athar-guest-chip';
        el.textContent = T().chip;
        el.style.cssText = [
            'position:fixed', 'left:50%', 'top:calc(8px + env(safe-area-inset-top))',
            'transform:translateX(-50%)', 'z-index:2147482000',
            'background:rgba(255,253,248,.92)', 'color:#6B625B', 'border:1px solid #E6DFD5',
            'font:700 10px/1 "IBM Plex Sans Arabic",system-ui,sans-serif', 'letter-spacing:.06em',
            'padding:7px 12px', 'border-radius:999px', 'white-space:nowrap',
            'box-shadow:0 6px 18px -14px rgba(42,33,28,.5)', 'pointer-events:none',
            'direction:' + (currentLang() === 'ar' ? 'rtl' : 'ltr')
        ].join(';');
        document.body.appendChild(el);
    }

    /* ---- 2b. the door a partner should use ----------------------------- */
    /* A card opens the page to look at, and the person holding it is usually
       the partner: they have no session on this page yet, and nothing in the
       room says there is a door for them. One quiet line under the chip says
       it, and the line is the link to that door. It used to promise Google
       and a page code: Google came off the login page, and the code field
       only ever appeared inside the account that Google made, so both halves
       pointed at a door that no longer exists. The line now claims nothing
       the login page cannot do. A couple's own session never reaches this
       file, so they never see it, and a preview is a demo room rather than a
       partner's, so it stays quiet there too. */
    var DOOR = {
        ar: 'لو انت الشريك، ادخل باسمك وكلمة السر',
        en: 'If you are the partner, sign in with your name and password.'
    };
    function door() {
        if (session.preview) return;
        if (document.getElementById('athar-partner-door')) return;
        var a = document.createElement('a');
        a.id = 'athar-partner-door';
        a.href = 'login.html';
        a.textContent = DOOR[currentLang()];
        /* a fixed element with only left:50% shrinks to half the screen, which
           broke this line into three rows over the couple's names; centring it
           with left/right 0 and max-content keeps it one quiet row */
        a.style.cssText = [
            'position:fixed', 'left:0', 'right:0', 'margin:0 auto',
            'width:max-content', 'max-width:92vw',
            'top:calc(38px + env(safe-area-inset-top))',
            'z-index:2147482000', 'box-sizing:border-box',
            'background:rgba(255,253,248,.94)', 'color:#5A4F47',
            'border:1px solid #E6DFD5', 'border-radius:14px',
            'font:600 11px/1.5 "IBM Plex Sans Arabic",system-ui,sans-serif',
            'padding:8px 14px', 'text-align:center', 'text-decoration:none',
            'box-shadow:0 6px 18px -14px rgba(42,33,28,.5)',
            'direction:' + (currentLang() === 'ar' ? 'rtl' : 'ltr')
        ].join(';');
        document.body.appendChild(a);
    }

    /* ---- 3. the controls that change things are not shown -------------- */
    /* Everything that edits in this page carries an edit / add / delete
       remixicon. Hiding the control that owns the icon keeps the reading
       experience intact without listing every button in the room. */
    var ICONS = [
        'i.ri-edit-line', 'i.ri-edit-2-line', 'i.ri-edit-box-line', 'i.ri-edit-circle-line',
        'i.ri-add-line', 'i.ri-add-circle-line', 'i.ri-delete-bin-line', 'i.ri-delete-bin-6-line',
        'i.ri-upload-2-line', 'i.ri-upload-line', 'i.ri-image-add-line', 'i.ri-file-add-line',
        'i.ri-camera-line', 'i.ri-mic-line', 'i.ri-save-line', 'i.ri-close-circle-line'
    ].join(',');

    function sweep(root) {
        if (!root || !root.querySelectorAll) return;
        try {
            root.querySelectorAll(ICONS).forEach(function (icon) {
                var host = icon.closest('button, [role="button"], a, .plan-cat-btn');
                if (host && host.getAttribute('data-guest-kept') !== '1') {
                    host.style.setProperty('display', 'none', 'important');
                }
            });
        } catch (e) { }
    }

    function hideFixed() {
        /* the chat, the shop and the console are actions, not reading */
        ['zk-chat-btn', 'master-hq-admin', 'zk-shop-btn', 'shop-panel'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.style.setProperty('display', 'none', 'important');
        });
    }

    function ready() {
        chip();
        door();
        hideFixed();
        sweep(document.body);
        try {
            var mo = new MutationObserver(function (records) {
                for (var i = 0; i < records.length; i++) {
                    var added = records[i].addedNodes || [];
                    for (var j = 0; j < added.length; j++) {
                        var node = added[j];
                        if (node.nodeType !== 1) continue;
                        if (node.id === 'athar-guest-chip' || node.id === 'athar-guest-toast') continue;
                        sweep(node);
                        if (node.matches && node.matches(ICONS)) sweep(node.parentElement || document.body);
                    }
                }
                hideFixed();
            });
            mo.observe(document.body, { childList: true, subtree: true });
        } catch (e) { }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ready);
    } else {
        ready();
    }
    window.addEventListener('load', ready);
})();
