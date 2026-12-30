/* ==========================================================================
   What they typed is kept while they type.

   A couple writes each other something long, the phone refreshes - an app
   switch, a call, a tab reclaimed on a small phone - and the words were gone.
   The room's editors save when a button is pressed, so between the first
   keystroke and that button nothing existed anywhere.

   This keeps a draft in localStorage as they type: one mechanism for every
   free-text field that carries data-zk-draft="<key>". It is a draft, not a
   save - the room's own save still owns the words - and the draft is cleared
   only after that save lands, never on the button press alone.

   Nothing here touches the room's markup or its look: the only thing it adds
   is a small line at the bottom of the screen while a draft is waiting.
   ========================================================================== */
(function () {
    'use strict';

    var DEBOUNCE = 1200;
    var PREFIX = 'zk_draft_';
    /* It said "Kept on this device", which reads as saved. It is not: the
       room's own save still owns the words, and a field with no save button of
       its own was being lost. Say draft, and say it is not saved yet. */
    var T = { en: 'Draft on this device - not saved yet', ar: 'التغيير لسه على الجهاز' };

    function vaultId() {
        try {
            if (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) {
                var u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return u;
            }
        } catch (e) { /* the engine is not up yet */ }
        return String(window.currentUser || window.currentUserFolder || 'room');
    }

    function keyFor(k) { return PREFIX + vaultId() + '_' + k; }

    function read(k) {
        try {
            var raw = localStorage.getItem(keyFor(k));
            if (!raw) return null;
            var rec = JSON.parse(raw);
            return rec && typeof rec.v === 'string' ? rec : null;
        } catch (e) { return null; }
    }

    function save(k, v) {
        try {
            if (v && String(v).trim()) localStorage.setItem(keyFor(k), JSON.stringify({ v: String(v), at: Date.now() }));
            else localStorage.removeItem(keyFor(k));
        } catch (e) { /* a full disk must not stop the typing */ }
    }

    function clear(k) {
        try { localStorage.removeItem(keyFor(k)); } catch (e) { }
        hideMark();
    }

    function valueOf(el) {
        if (!el) return '';
        return el.isContentEditable ? String(el.innerHTML || '') : String(el.value || '');
    }

    function putValue(el, v) {
        if (!el) return;
        if (el.isContentEditable) { if (el.innerHTML !== v) el.innerHTML = v; }
        else if (el.value !== v) el.value = v;
    }

    /* the quiet line: one element, at the top of the screen where nothing else sits
       at 390 - measured clear of every button and field, in the room and with a
       sheet open, which the bottom edge was not */
    var mark = null, markTimer = null;

    function showMark() {
        try {
            if (!mark) {
                mark = document.createElement('div');
                mark.id = 'zk-draft-mark';
                mark.setAttribute('aria-live', 'polite');
                mark.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:8px;z-index:99990;'
                    + 'font:600 10.5px/1.4 "Quicksand",system-ui,sans-serif;color:#8A7570;'
                    + 'background:#FFFCF6;border:1px solid #F1DCD2;border-radius:999px;'
                    + 'padding:4px 9px;pointer-events:none;opacity:0;transition:opacity .18s';
                document.body.appendChild(mark);
            }
            var ar = false;
            try { ar = String(document.documentElement.getAttribute('data-zk-lang') || '') === 'ar'; } catch (e) { }
            mark.textContent = ar ? T.ar : T.en;
            mark.style.opacity = '0.92';
            clearTimeout(markTimer);
            markTimer = setTimeout(hideMark, 1900);
        } catch (e) { /* no mark is better than no draft */ }
    }

    function hideMark() { try { if (mark) mark.style.opacity = '0'; } catch (e) { } }

    function attach(el) {
        if (!el || el.getAttribute('data-zk-draft-bound') === '1') return;
        el.setAttribute('data-zk-draft-bound', '1');
        var k = el.getAttribute('data-zk-draft');
        if (!k) return;
        var timer = null;

        el.addEventListener('input', function () {
            clearTimeout(timer);
            timer = setTimeout(function () { save(k, valueOf(el)); showMark(); }, DEBOUNCE);
        });
        el.addEventListener('blur', function () { clearTimeout(timer); save(k, valueOf(el)); });

        /* the draft is newer than anything the room painted, so it wins when it
           differs; a field that already matches is left alone */
        var restore = function () {
            var rec = read(k);
            if (!rec) return;
            if (valueOf(el) === rec.v) return;
            putValue(el, rec.v);
            showMark();
        };
        restore();
        el.addEventListener('focus', restore);
        setTimeout(restore, 900);
    }

    function boot() {
        var list = document.querySelectorAll('[data-zk-draft]');
        for (var i = 0; i < list.length; i++) attach(list[i]);
    }

    window.ZKDrafts = { read: read, save: save, clear: clear, keyFor: keyFor, attach: attach, boot: boot };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
    document.addEventListener('athar:today', boot);
})();
