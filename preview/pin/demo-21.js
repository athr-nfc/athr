(function () {
    'use strict';
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce) return;

    function todayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }
    function mySide() { try { return window.currentSide === 'B' ? 'B' : 'A'; } catch (e) { return 'A'; } }
    function otherSide() { return mySide() === 'A' ? 'B' : 'A'; }

    // Something new: an answer in Question of the Day from the other side that this
    // side has not opened, or an envelope from them that has not been opened.
    function hasNews() {
        var st = window.vaultState || {};
        var me = mySide(), them = otherSide();
        try {
            var dq = st.dq || {};
            var rec = dq[todayKey()] || {};
            if (rec[them] && !rec.seenByMe) return true;
        } catch (e) {}
        try {
            var ow = Array.isArray(st.ow) ? st.ow : [];
            for (var i = 0; i < ow.length; i++) {
                var l = ow[i];
                if (l && l.from === them && !l.opened && !l.surfacedTo) return true;
            }
        } catch (e) {}
        return false;
    }
    function roomOpen() {
        var m = document.getElementById('zk-corner-modal');
        if (!m) return false;
        if (m.classList.contains('is-open')) return true;
        if (m.hidden === false) return true;
        try { return getComputedStyle(m).display !== 'none'; } catch (e) { return false; }
    }
    function markSeen() {
        try {
            var st = window.vaultState || {};
            var rec = (st.dq || {})[todayKey()];
            if (rec) rec.seenByMe = true;
            if (typeof window.svDB === 'function') window.svDB();
        } catch (e) {}
    }
    var wasOpen = false;
    function tick() {
        window.__zkNudgeTicks = (window.__zkNudgeTicks || 0) + 1;
        var orb = document.getElementById('zk-floating-pet-orb');
        if (!orb) return;
        var open = roomOpen();
        document.body.classList.toggle('zk-room-open', open);
        if (open && !wasOpen) markSeen();       // opening the room is what settles it
        wasOpen = open;
        var show = !open && hasNews();
        orb.classList.toggle('zk-pet-nudge', show);
    }
    // The stop must be instant, not on the next tick: a phone throttles timers in
    // the background, and a pulse that keeps going while the room is open is nagging.
    function stopNow() {
        var orb = document.getElementById('zk-floating-pet-orb');
        if (orb) orb.classList.remove('zk-pet-nudge');
        markSeen();
    }
    document.addEventListener('click', function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('#zk-floating-pet')) stopNow();
    }, true);
    try {
        var modal = document.getElementById('zk-corner-modal');
        if (modal && window.MutationObserver) {
            new MutationObserver(function () {
                var openNow = modal.classList.contains('is-open') || modal.hidden === false;
                document.body.classList.toggle('zk-room-open', openNow);
                if (openNow) stopNow();
            }).observe(modal, { attributes: true, attributeFilter: ['class', 'hidden'] });
        }
    } catch (e) {}
    setInterval(tick, 1200);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
})();
