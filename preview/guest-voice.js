/* ==========================================================================
   ATHAR · a guest is told the truth when they try to write

   A card link opens the room read-only: the identity behind it can read the
   vault and cannot write to it. But the room still draws its inputs and its
   Save buttons, and tapping one used to do nothing at all - no save, no
   message, no sign that anything had been refused. That silence is the fault.

   So on a guest session every write answers out loud, in the room's own voice,
   through the same speech bubble the plant uses for everything else. Nothing
   is removed and nothing changes about what a guest can do: the write still
   goes where it went before, it just stops pretending.
   ========================================================================== */
(function () {
    'use strict';

    /* The room speaks one language at a time, and this line is part of the
       room. It read Arabic inside an English page; the page's own language
       attribute decides now, the same one the corner and the settings sheet
       write, and it is read at the moment of speaking so a switch is honoured
       without a reload. */
    var NOTICE = {
        ar: 'الكارت ده للفرجة بس · الحكاية بتتكتب من عندكم',
        en: 'This card is for reading · the story is written from your own page'
    };
    var lastSaid = 0;

    function lang() {
        var l = '';
        try { l = (window.ZK_I18N && window.ZK_I18N.lang) || ''; } catch (x) { }
        if (!l) { try { l = document.documentElement.getAttribute('data-zk-lang') || ''; } catch (x) { } }
        return (l === 'ar') ? 'ar' : 'en';
    }

    function notice() { return NOTICE[lang()]; }

    function isGuest() {
        try {
            var s = JSON.parse(localStorage.getItem('zekra_session_id') || 'null');
            return !!(s && String(s.role || '').toLowerCase() === 'guest');
        } catch (e) { return false; }
    }

    function say() {
        var now = Date.now();
        if (now - lastSaid < 2600) return;      /* one voice, not a chorus */
        lastSaid = now;
        var line = notice();
        /* the guest pill first: it is the one surface on this page certain to
           paint. The plant's bubble is hidden by the plant's own stylesheet,
           so speaking there is the same silence in a new place. */
        try {
            if (typeof window.ATHAR_GUEST_TOAST === 'function') {
                window.ATHAR_GUEST_TOAST(line);
                return;
            }
        } catch (x) { }
        try {
            if (window.ZekraCompanion && typeof window.ZekraCompanion.say === 'function') {
                window.ZekraCompanion.say(line);
                return;
            }
        } catch (e) { }
        /* the room has not loaded its voice yet: use the same bubble directly */
        try {
            var bubble = document.getElementById('zk-floating-pet-bubble');
            var text = document.getElementById('zk-floating-pet-speech');
            var whisper = document.getElementById('zk-modal-whisper');
            if (whisper) { whisper.textContent = line; whisper.classList.remove('hidden'); }
            if (bubble && text) {
                text.textContent = line;
                bubble.classList.remove('hidden');
                setTimeout(function () { bubble.classList.add('hidden'); }, 2800);
            }
        } catch (e) { }
    }

    function wrap() {
        try {
            var db = window.firebase && window.firebase.database;
            var proto = db && db.Reference && db.Reference.prototype;
            if (!proto || proto.__zkGuestVoice) return;
            ['set', 'update', 'push', 'remove', 'transaction'].forEach(function (name) {
                var original = proto[name];
                if (typeof original !== 'function') return;
                proto[name] = function () {
                    say();
                    return original.apply(this, arguments);
                };
            });
            proto.__zkGuestVoice = true;
        } catch (e) { }
    }

    /* Some write taps never reach the database at all: they open an editor a
       guest does not have, or return early because there is no side to write
       as. The hook above never fires for those, so the tap said nothing - the
       same silence, one step earlier. These are the surfaces a person taps
       first, and on a guest session each of them now answers out loud. The tap
       itself still does whatever it did before; nothing is taken away. */
    var WRITE_TAP = '#ui-msg, #ui-n, #ui-story-text, [onclick*="editTopContent"], [onclick*="openAdminSheet"], #zk-dq-save';

    function onTap(e) {
        if (!isGuest()) return;
        var t = e.target;
        if (!t || typeof t.closest !== 'function') return;
        var hit = null;
        try { hit = t.closest(WRITE_TAP); } catch (x) { return; }
        if (!hit) return;
        say();
    }

    function start() {
        if (!isGuest()) return;
        document.addEventListener('click', onTap, true);
        wrap();
        /* firebase arrives in its own script tag; try again shortly after */
        setTimeout(wrap, 800);
        setTimeout(wrap, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
