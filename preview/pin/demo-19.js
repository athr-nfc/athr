(function () {
    'use strict';
    function me() { return (window.currentSide === 'B') ? 'B' : 'A'; }
    function bag() {
        if (!window.vaultState) return [];
        if (!Array.isArray(window.vaultState.ow)) window.vaultState.ow = [];
        return window.vaultState.ow;
    }
    // The one letter that comes out now: the first sealed situation letter from
    // the other side that has not had its moment yet. One at a time, always.
    function nextLetter() {
        var m = me(), arr = bag();
        for (var i = 0; i < arr.length; i++) {
            var l = arr[i];
            if (!l || l.shape !== 'situation') continue;
            if (l.from === m) continue;
            if (l.surfacedTo) continue;
            return l;
        }
        return null;
    }
    function isTalkOpen() {
        var pop = document.getElementById('zk-branch-popover');
        if (!pop || pop.hidden) return false;
        return pop.classList.contains('is-topics') || pop.querySelector('.zk-branch-card.is-topics') !== null;
    }
    // ---- the intervention, derived from state ---------------------------------
    // She opens To talk about, taps add, and one sealed letter written for that
    // moment comes out before she sends anything. The panel redraws itself, so the
    // letter is not a node we hold: it is read from this state on every render.
    var showing = null, dismissed = false;
    window.ZKLettersArmed = false;
    function arm() { if (!dismissed) window.ZKLettersArmed = true; }
    // The letter to show right now, or null. Marked as having had its moment the
    // first time it is asked for, so the same one never comes back to her.
    window.ZKLettersTake = function () {
        if (!window.ZKLettersArmed || dismissed) return null;
        if (showing) return showing;
        var l = nextLetter();
        if (!l) return null;
        showing = l;
        l.surfacedTo = me(); l.surfacedAt = Date.now();
        try { if (typeof window.svDB === 'function') window.svDB(); } catch (e) {}
        return l;
    };
    window.ZKLettersDismiss = function () { dismissed = true; showing = null; window.ZKLettersArmed = false; };
    window.ZKLettersReset = function () { dismissed = false; showing = null; window.ZKLettersArmed = false; };
    document.addEventListener('click', function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('[data-topic-addrow]')) arm();
    }, true);
    /* Whether what he just touched belongs to "To talk about": the two fields of
       its composer, or anything he types inside that panel while it is open. It
       was called in the two listeners below and defined nowhere, so every focus
       and every keystroke on the page threw a ReferenceError before the letter
       could arm or the empty line could hush. */
    function isTalkField(el) {
        if (!el || !el.closest) return false;
        if (!isTalkOpen()) return false;
        if (el.id === 'zk-topic-title' || el.id === 'zk-topic-details') return true;
        return Boolean(el.closest('#zk-branch-popover') && el.matches && el.matches('input, textarea, [contenteditable="true"]'));
    }
    document.addEventListener('focusin', function (e) { if (isTalkField(e.target)) { arm(); hush(); } });
    setInterval(function () { if (isTalkOpen()) hush(); }, 350);
    // The calm "nothing open between you" line is only true when the panel is
    // genuinely empty: it goes as soon as a letter is showing or she has a draft.
    function hush() {
        var empty = document.querySelector('#zk-branch-feed .zk-topic-empty');
        if (!empty) return;
        var draft = false;
        ['zk-topic-title', 'zk-topic-details'].forEach(function (id) {
            var f = document.getElementById(id);
            if (f && String(f.value || '').trim()) draft = true;
        });
        var letter = document.querySelector('#zk-branch-popover .zk-ow-reveal');
        empty.style.display = (draft || letter) ? 'none' : '';
    }
    document.addEventListener('input', function (e) { if (isTalkField(e.target)) { arm(); hush(); } });
})();
