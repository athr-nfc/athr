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

    var NOTICE = 'الكارت ده للفرجة بس · الحكاية بتتكتب من عندكم';
    var lastSaid = 0;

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
        try {
            if (window.ZekraCompanion && typeof window.ZekraCompanion.say === 'function') {
                window.ZekraCompanion.say(NOTICE);
                return;
            }
        } catch (e) { }
        /* the room has not loaded its voice yet: use the same bubble directly */
        try {
            var bubble = document.getElementById('zk-floating-pet-bubble');
            var text = document.getElementById('zk-floating-pet-speech');
            var whisper = document.getElementById('zk-modal-whisper');
            if (whisper) { whisper.textContent = NOTICE; whisper.classList.remove('hidden'); }
            if (bubble && text) {
                text.textContent = NOTICE;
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

    function start() {
        if (!isGuest()) return;
        wrap();
        /* firebase arrives in its own script tag; try again shortly after */
        setTimeout(wrap, 800);
        setTimeout(wrap, 2500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
