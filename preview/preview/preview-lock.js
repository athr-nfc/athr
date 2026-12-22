/* A preview is a look, not a copy.
 *
 * The customer preview is a real vault with real content, opened so somebody
 * can see what they are buying. It is already read only - every write is
 * refused before it reaches the database - but "read only" still left the
 * whole thing copyable and printable, and the browser's console is one tap
 * away on a desktop.
 *
 * So on a preview session this stops the obvious ways out: the context menu,
 * copy and cut, select-all, save, print, view-source and the devtools
 * shortcuts. The page covers itself when the window loses focus, so a
 * screenshot taken by switching apps catches a blank card instead of the
 * couple's photos, and a printed page is blank.
 *
 * What it cannot do, and nobody should be told otherwise: a phone's own
 * screenshot gesture, a second phone pointed at the screen, or a browser with
 * JavaScript turned off. This is a lock on the door, not a wall.
 *
 * It only runs on a preview session. A couple's own session never sees it.
 */
(function () {
    'use strict';

    var session = null;
    try { session = JSON.parse(localStorage.getItem('zekra_session_id') || 'null'); } catch (e) { session = null; }
    if (!session || !session.preview) return;

    window.ATHAR_PREVIEW = true;

    var LANG = 'ar';
    try {
        var stored = localStorage.getItem('zk_lang_' + session.id + '_' + (session.side || 'A'));
        if (stored && String(stored).toLowerCase().indexOf('en') === 0) LANG = 'en';
    } catch (e) { }
    var T = {
        ar: { paused: 'المعاينة واقفة مؤقتًا', back: 'ارجع للصفحة تكمل', copied: 'المعاينة للفرجة. النسخ مقفول.' },
        en: { paused: 'Preview paused', back: 'Come back to the page to carry on', copied: 'This is a preview. Copying is off.' }
    }[LANG];

    /* ---- 1. no selection, no context menu, no copy --------------------- */
    function stop(e) { try { e.preventDefault(); } catch (err) { } try { e.stopPropagation(); } catch (err) { } return false; }
    ['contextmenu', 'selectstart', 'dragstart', 'copy', 'cut'].forEach(function (type) {
        document.addEventListener(type, stop, true);
    });

    var style = document.createElement('style');
    style.id = 'zk-preview-lock-style';
    style.textContent = [
        'body, body * { -webkit-user-select:none !important; -moz-user-select:none !important; user-select:none !important;',
        '  -webkit-touch-callout:none !important; }',
        'input, textarea { -webkit-user-select:text !important; user-select:text !important; }',
        '@media print { body > * { display:none !important; } body:after {',
        '  content:"Preview - not for printing"; display:block; font:600 14px/1.6 sans-serif; padding:24px; } }'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);

    /* ---- 2. the shortcuts ---------------------------------------------- */
    var PLAIN = { F12: 1 };
    var WITH_MOD = { c: 1, x: 1, a: 1, p: 1, s: 1, u: 1 };
    var WITH_MOD_SHIFT = { i: 1, j: 1, c: 1, k: 1, e: 1, m: 1 };

    document.addEventListener('keydown', function (e) {
        var k = String(e.key || '');
        var lower = k.toLowerCase();
        if (PLAIN[k]) return stop(e);
        if (k === 'PrintScreen') return stop(e);
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && WITH_MOD[lower]) return stop(e);
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && WITH_MOD_SHIFT[lower]) return stop(e);
        if ((e.ctrlKey || e.metaKey) && (lower === 'f12')) return stop(e);
    }, true);

    /* ---- 3. the page covers itself when it loses focus ------------------ */
    var cover = null;
    function buildCover() {
        if (cover) return cover;
        cover = document.createElement('div');
        cover.id = 'zk-preview-cover';
        cover.setAttribute('aria-hidden', 'true');
        cover.style.cssText = [
            'position:fixed', 'inset:0', 'z-index:2147483600', 'display:none',
            'align-items:center', 'justify-content:center', 'flex-direction:column', 'gap:10px',
            'background:#F6EDE8', 'color:#4D1727', 'text-align:center', 'padding:32px',
            'font:700 15px/1.7 "IBM Plex Sans Arabic",system-ui,sans-serif'
        ].join(';');
        cover.innerHTML = '<div style="font-size:34px;line-height:1">\uD83D\uDC40</div>' +
            '<div>' + T.paused + '</div>' +
            '<div style="font:600 11.5px/1.6 inherit;opacity:.6">' + T.back + '</div>';
        document.body.appendChild(cover);
        return cover;
    }
    function showCover() {
        try { if (!document.body) return; var c = buildCover(); c.style.display = 'flex'; } catch (e) { }
    }
    function hideCover() {
        try { if (cover) cover.style.display = 'none'; } catch (e) { }
    }
    window.addEventListener('blur', showCover);
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') showCover(); else hideCover();
    });
    window.addEventListener('focus', hideCover);
    window.addEventListener('pageshow', hideCover);

    /* ---- 4. a faint mark over everything ---------------------------- */
    /* A clean screenshot is the one thing the page cannot refuse, so the page
       is marked instead: the vault's own name, repeated, very faint and tilted.
       It is there to spoil a screenshot, not to decorate - it has to stay
       quiet enough that the room still reads as clean on screen. */
    function watermark() {
        try {
            if (document.getElementById('zk-preview-mark')) return;
            if (!document.body) return;
            var v = window.vaultState || {};
            var names = [v.partnerA || v.partnerName || '', v.partnerB || ''].filter(Boolean).join(' \u00B7 ');
            if (!names) names = String(session.id || 'Athar');
            var el = document.createElement('div');
            el.id = 'zk-preview-mark';
            el.setAttribute('aria-hidden', 'true');
            el.style.cssText = 'position:fixed;inset:-25%;z-index:2147482500;pointer-events:none;opacity:.035;' +
                'transform:rotate(-22deg);display:flex;flex-wrap:wrap;align-content:center;justify-content:center;' +
                'gap:38px 52px;overflow:hidden;color:#4D1727;font:700 15px/1 "IBM Plex Sans Arabic",system-ui,sans-serif;' +
                'letter-spacing:.09em;direction:' + (LANG === 'ar' ? 'rtl' : 'ltr');
            var html = '';
            for (var i = 0; i < 36; i++) html += '<span style="white-space:nowrap">' + names + '</span>';
            el.innerHTML = html;
            document.body.appendChild(el);
        } catch (e) { }
    }

    /* ---- 5. nothing that edits opens -------------------------------- */
    function refuse() {
        if (document.getElementById('zk-preview-refuse')) return;
        var el = document.createElement('div');
        el.id = 'zk-preview-refuse';
        el.textContent = T.copied;
        el.style.cssText = 'position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom));transform:translateX(-50%);' +
            'z-index:2147483000;max-width:min(92vw,420px);background:#2A211C;color:#FFF9F2;padding:11px 16px;border-radius:14px;' +
            'font:600 12.5px/1.6 "IBM Plex Sans Arabic",system-ui,sans-serif;text-align:center';
        document.body.appendChild(el);
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
    }
    function seal() {
        try {
            if (typeof window.openAdminSheet === 'function') {
                window.openAdminSheet = function () { refuse(); return Promise.resolve(false); };
            }
            if (typeof window.openAdmin === 'function') {
                window.openAdmin = function () { refuse(); };
            }
            if (typeof window.toggleAdminSettings === 'function') {
                window.toggleAdminSettings = function () { refuse(); };
            }
        } catch (e) { }
        /* anything that can still take a keystroke is not an editor here */
        try {
            document.querySelectorAll('input, textarea').forEach(function (el) {
                if (el.dataset.zkPreviewSealed === '1') return;
                el.dataset.zkPreviewSealed = '1';
                el.setAttribute('readonly', 'readonly');
                el.setAttribute('tabindex', '-1');
            });
            document.querySelectorAll('[contenteditable="true"]').forEach(function (el) {
                el.setAttribute('contenteditable', 'false');
            });
        } catch (e) { }
    }
    function ready() {
        seal();
        watermark();
        setTimeout(watermark, 1500);
        setTimeout(watermark, 4500);
        try {
            new MutationObserver(seal).observe(document.body, { childList: true, subtree: true });
        } catch (e) { }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
    else ready();
    window.addEventListener('load', ready);
})();
