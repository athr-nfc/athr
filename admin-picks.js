/* ==========================================================================
   ATHAR · the fonts a couple picks in the room's settings

   The picker in Admin settings used to save a face and paint it on one
   element, while the room paints the same words somewhere else: the cover
   paints .zk-name-a / .zk-name-b inside #ui-n, the story is #ui-msg, and the
   line under the names is #ui-story-text. On top of that the Arabic rules in
   arabic-runs.js put every Arabic run on an Arabic face with !important, so a
   face picked for a name written in Arabic never reached the letters at all.
   The result was what he reported: pick a face, nothing changes.

   This file owns the painting instead, in one place:
     - the saved choice is applied to the elements that are actually on
       screen, with the Arabic faces kept behind it, so a Latin display face
       still shapes Arabic text and an Arabic face shapes it properly;
     - it is applied after the room repaints (buildUI, a cloud echo, the
       Arabic pass), not once, so it survives them;
     - it reads the saved choice, so both phones see the same face after a
       reload, not only the phone that picked it.

   Nothing is removed: the pickers, their values and the stored keys are the
   same. A room that never picked a face is left exactly as it was.
   ========================================================================== */
(function () {
    'use strict';

    /* The faces behind a choice. A display face picked for a Latin name has no
       Arabic of its own, so the Arabic letters fall through to these instead of
       to whatever the browser calls its default. */
    var AR_BACK = '"IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';

    function state() { return window.vaultState || null; }

    /* The face this room saved. The device copy (zkFontChoice) is preferred by
       the room's own pickers, so it is preferred here too. */
    function choice(key) {
        var st = state();
        var v = '';
        try { if (window.zkFontChoice) v = window.zkFontChoice(key, st && st[key]) || ''; } catch (e) { v = ''; }
        if (!v && st) v = st[key] || '';
        return String(v || '').trim();
    }

    function stack(face) {
        if (!face) return '';
        return face + ', ' + AR_BACK;
    }

    /* Which faces can shape Arabic. A picked face that cannot is allowed to
       take Latin and nothing else: Arabic keeps the Arabic face instead of
       falling to whatever the device happens to have, which is how a shadda
       cluster lost its letter on a phone. */
    var AR_FACES = /cairo|almarai|tajawal|alexandria|changa|el messiri|lemonada|marhey|noto kufi|noto sans arabic|noto naskh|reem kufi|amiri|aref ruqaa|ibm plex sans arabic|scheherazade|lateef|mada|markazi|rakkas|harmattan|katibeh|jomhuria/i;
    function shapesArabic(face) { return AR_FACES.test(String(face || '')); }

    function paintOne(el, face) {
        if (!el || !face) return;
        try {
            el.style.setProperty('font-family', stack(face), 'important');
            /* the Arabic pass reads these two: with them it keeps the chosen
               face first and the Arabic faces right behind it */
            el.setAttribute('data-zk-choice-font', '');
            el.style.setProperty('--zk-choice-font', face);
            /* the Arabic pass reads this one: a Latin pick never gets it, so
               Arabic runs keep the Arabic face rather than the pick */
            if (shapesArabic(face)) el.setAttribute('data-zk-choice-ar', '');
            else el.removeAttribute('data-zk-choice-ar');
        } catch (e) { }
    }

    /* The room keeps its own hold on the chosen face - an interval that writes
       the bare family name back onto the same elements every 800ms. It was
       there to survive a cloud echo, and it does that job, but it writes the
       face without the Arabic faces behind it, so the two of us would take
       turns on the same element and the Arabic letters dropped to the
       browser's default on every other tick. One painter, not two: this file
       now does the holding, with the same device value the old hold read. */
    function stopOldHold() {
        try {
            if (window.__zkHoldT) { clearInterval(window.__zkHoldT); window.__zkHoldT = null; }
            window.__zkHoldOn = true;
        } catch (e) { }
    }

    /* The dropdown has to show the face the room is wearing. It used to open
       on the first option whatever the room held, so the list and the room
       could disagree with nothing said. */
    function syncSelects() {
        var st = state();
        if (!st) return;
        var pairs = [['user-name-font', 'userNameFont'], ['story-font', 'storyFont']];
        for (var i = 0; i < pairs.length; i++) {
            var el = document.getElementById(pairs[i][0]);
            if (!el) continue;
            var want = String(choice(pairs[i][1]) || '').trim().replace(/["']/g, '');
            if (!want) continue;
            for (var j = 0; j < el.options.length; j++) {
                if (String(el.options[j].value).replace(/["']/g, '') === want) { el.selectedIndex = j; break; }
            }
        }
        var all = document.querySelectorAll('select'), hdr = null;
        for (var k = 0; k < all.length; k++) {
            if (/bigFont/.test(all[k].getAttribute('onchange') || '')) { hdr = all[k]; break; }
        }
        if (hdr) {
            var wb = String(choice('bigFont') || '').trim().replace(/["']/g, '');
            for (var m = 0; m < hdr.options.length; m++) {
                if (String(hdr.options[m].value).replace(/["']/g, '') === wb) { hdr.selectedIndex = m; break; }
            }
        }
    }

    function paint() {
        var st = state();
        if (!st) return;
        stopOldHold();
        try { syncSelects(); } catch (e) { }

        var nameFace = choice('userNameFont');
        if (nameFace) {
            paintOne(document.getElementById('ui-n'), nameFace);
            /* every place a name is drawn: the cover names and the couple
               plate. The plate used to be painted by the room itself and only
               when a second check passed, so a face picked for the names
               reached the header and stopped there. */
            var plates = document.querySelectorAll('.zk-name-a,.zk-name-b,#nf-a-name,#nf-b-name,#story-owner-name');
            for (var i = 0; i < plates.length; i++) paintOne(plates[i], nameFace);
        }

        var msgFace = choice('bigFont');
        if (msgFace) paintOne(document.getElementById('ui-msg'), msgFace);

        /* The line under the names ("Our Story"). It had no picker of its own
           and its class carries no face, so it was drawn in the browser's
           default serif. A room that has not chosen one keeps Dancing Script,
           which is the face the cover was designed with. */
        var storyFace = String((st.storyFont || '')).trim() || "'Dancing Script'";
        paintOne(document.getElementById('ui-story-text'), storyFace);
    }

    /* One pass now, and one after anything that can repaint the room. The
       interval is the same shape the room already uses for its own holds: a
       cloud echo or a sync tick lands a second or two after a pick, and it
       used to win the last word. */
    /* An Arabic room is offered the faces that can actually shape Arabic.
       The Latin-only ones stay in the list, hidden, so a room that already
       saved one keeps working and nothing is rewritten behind the couple's
       back: they are simply not offered where they would do nothing. */
    function trimPickerForArabic() {
        var lang = '';
        try {
            lang = String(document.documentElement.getAttribute('data-lang') || document.documentElement.lang || '');
        } catch (e) { lang = ''; }
        if (!/^ar/i.test(lang)) return;
        var sels = [];
        ['user-name-font', 'story-font'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) sels.push(el);
        });
        var all = document.querySelectorAll('select');
        for (var k = 0; k < all.length; k++) {
            if (/bigFont/.test(all[k].getAttribute('onchange') || '')) sels.push(all[k]);
        }
        for (var s = 0; s < sels.length; s++) {
            var opts = sels[s].options;
            for (var o = 0; o < opts.length; o++) {
                var v = String(opts[o].value || '').replace(/["']/g, '').trim();
                if (v && !shapesArabic(v)) opts[o].hidden = true;
                else opts[o].hidden = false;
            }
        }
    }

    function start() {
        paint();
        try { trimPickerForArabic(); } catch (e) { }
        var started = Date.now();
        setInterval(function () {
            if (Date.now() - started > 10 * 60 * 1000) return;
            paint();
        }, 600);
        try {
            var mo = new MutationObserver(function () { paint(); });
            var host = document.getElementById('app-v') || document.body;
            mo.observe(host, { childList: true, subtree: true, characterData: true });
        } catch (e) { }
        document.addEventListener('visibilitychange', paint);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.ZKFontPicks = { paint: paint, stack: stack };
})();

/* ==========================================================================
   A face picked in the settings sheet

   Same job the picker's own handler does - remember it on this device, save
   it to the room - plus one thing it did not do: paint it now, on the
   elements that are on screen, with the Arabic faces kept behind it.
   ========================================================================== */
(function () {
    'use strict';
    function pick(key, value) {
        var v = String(value || '').trim();
        if (!key || !v) return;
        try { if (window.vaultState) window.vaultState[key] = v; } catch (e) { }
        try {
            var k = window.zkFontDeviceKey ? window.zkFontDeviceKey(key) : ('zk_font_' + key);
            localStorage.setItem(k, v);
        } catch (e) { }
        try { if (window.ZKFontPicks) window.ZKFontPicks.paint(); } catch (e) { }
        try { if (typeof window.svDB === 'function') window.svDB(); } catch (e) { }
        try { if (typeof window.pushToCloud === 'function') window.pushToCloud(); } catch (e) { }
        /* The room's own save sends only the keys this device has already read,
           and holds a key it has not: that is the right guard for the couple's
           words, and the wrong one for a face. A held pick leaves the dropdown
           showing one thing and the room another, with nothing said. A face is
           a display setting and owns exactly one key, so it is written straight
           to that key - it can overwrite nothing else. */
        try {
            var uid = (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) ? SanctuaryEngine.getActiveUID() : null;
            if (uid && window.firebase && firebase.apps && firebase.apps.length) {
                firebase.database().ref('users/' + uid + '/data/' + key).set(v);
            }
        } catch (e) { }
        setTimeout(function () { try { window.ZKFontPicks.paint(); } catch (e) { } }, 400);
        setTimeout(function () { try { window.ZKFontPicks.paint(); } catch (e) { } }, 1500);
    }
    window.ZKFontPicks = window.ZKFontPicks || {};
    window.ZKFontPicks.pick = pick;
})();

/* ==========================================================================
   The player styles

   Four of the five styles only differ in their surface - background, blur,
   edge, shadow - and the glass rule that a room with a wallpaper wears strips
   exactly those four things with !important, so all four rendered as the same
   empty frame. Picking one looked like nothing happened, and three of the five
   read as copies of each other.

   A style the couple actually picked now keeps its own surface over a
   wallpaper too. A room that never touched the picker keeps the glass frame it
   has today, so nothing changes for anyone who did not ask.
   ========================================================================== */
(function () {
    'use strict';

    function mark() {
        var el = document.getElementById('smart-player-container');
        var st = window.vaultState || null;
        if (!el) return;
        var picked = !!(st && (st.spotifyStylePicked || (st.spotifyStyle && st.spotifyStyle !== 'spot-style-1')));
        if (picked) el.setAttribute('data-zk-music-pick', '1');
        else el.removeAttribute('data-zk-music-pick');
    }

    function start() {
        mark();
        var sel = document.getElementById('spotify-widget-style');
        if (sel) {
            sel.addEventListener('change', function () {
                try { if (window.vaultState) window.vaultState.spotifyStylePicked = true; } catch (e) { }
                setTimeout(mark, 0);
                setTimeout(mark, 400);
            });
        }
        setInterval(mark, 1500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.ZKPlayerPicks = { mark: mark };
})();
