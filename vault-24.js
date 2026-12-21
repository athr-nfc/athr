/* One language per person, stored per side. Existing vaults are asked once on
   their next open; a vault that already carries a choice is never asked again. */
(function () {
    'use strict';
    function sideOf() { try { return (window.currentSide || localStorage.getItem('zk_side') || 'A') === 'B' ? 'B' : 'A'; } catch (e) { return 'A'; } }
    function vaultId() {
        try { if (window.currentUser && window.currentUser !== 'guest') return window.currentUser; } catch (e) { }
        try { var s2 = JSON.parse(localStorage.getItem('zekra_session_id') || '{}'); return s2.id || ''; } catch (e) { return ''; }
    }
    function cachedKey() { return 'zk_lang_' + (vaultId() || 'vault') + '_' + sideOf(); }

    /* The site's own language, in one place: the page attribute the corner, the
       loading line and the settings panel all read, and the stored choice. */
    window.zkApplySiteLang = function (lang) {
        var v = (lang === 'ar') ? 'ar' : 'en';
        try { localStorage.setItem(cachedKey(), v); } catch (e) { }
        try { document.documentElement.setAttribute('data-zk-lang', v); } catch (e) { }
        try { if (window.zkAdminArabic) window.zkAdminArabic(); } catch (e) { }
    };

    window.zkApplyLang = function (lang, save) {
        if (window.ZK_I18N) window.ZK_I18N.set(lang);
        if (window.zkPaintLangButtons) window.zkPaintLangButtons();
        var box = document.getElementById('zk-lang-pick');
        if (box) { box.style.display = 'none'; }
        try { localStorage.setItem(cachedKey(), lang); } catch (e) { }
        if (!save) return;
        var id = vaultId();
        if (!id || !window.firebase || !firebase.database) return;
        try {
            firebase.database().ref('users/' + id + '/settings/lang/' + sideOf()).set(lang === 'ar' ? 'ar' : 'en');
        } catch (e) { /* the choice is kept locally either way */ }
    };


    window.zkPaintLangButtons = function () {
        var lang = (window.ZK_I18N && window.ZK_I18N.lang) || 'en';
        [['zk-lang-btn-ar', 'ar'], ['zk-lang-btn-en', 'en']].forEach(function (pair) {
            var b = document.getElementById(pair[0]);
            if (!b) return;
            var on = pair[1] === lang;
            b.style.background = on ? '#ff7096' : '#fff';
            b.style.color = on ? '#fff' : '#374151';
            b.style.borderColor = on ? '#ff7096' : '#e5e7eb';
        });
    };

    /* one row in feedback, the same shape the مفتاح support card writes */
    window.zkSendFeedback = function () {
        var box = document.getElementById('zk-feedback-text');
        var state = document.getElementById('zk-feedback-state');
        var text = String((box && box.value) || '').trim();
        if (text.length < 3) { if (state) state.textContent = 'Write a line first.'; return; }
        var id = vaultId();
        if (!id || !window.firebase || !firebase.database) { if (state) state.textContent = 'Not connected.'; return; }
        if (state) state.textContent = 'Sending...';
        try {
            /* The database rules validate a report as {t, at, page}: `t` is the
               text. Writing `text` here is what made every report from this box
               fail with PERMISSION_DENIED and never reach the support list. */
            var row = {
                t: text.slice(0, 1200),
                at: Date.now(),
                page: 'vault.html · settings',
                kind: 'support',
                screen: 'vault.html · settings',
                uid: id,
                vault: id,
                side: sideOf(),
                lang: (window.ZK_I18N && window.ZK_I18N.lang) || 'en',
                ua: (navigator.userAgent || '').slice(0, 160)
            };
            var ref = firebase.database().ref('feedback').push();
            var key = ref.key;
            ref.set(row).then(function () {
                if (box) box.value = '';
                try {
                    var mine = JSON.parse(localStorage.getItem('zk_my_reports') || '[]');
                    mine.unshift({ key: key, at: row.at, t: row.t, status: 'open' });
                    localStorage.setItem('zk_my_reports', JSON.stringify(mine.slice(0, 20)));
                } catch (e) { }
                if (state) state.textContent = 'Sent. Ticket #' + String(key).slice(-6) + ' — we read every one, and our answer shows up here.';
                if (typeof window.zkPaintMyReports === 'function') window.zkPaintMyReports();
            }).catch(function (e) {
                if (state) state.textContent = 'Did not go through (' + ((e && e.code) || 'error') + '). Nothing was lost — try again.';
            });
        } catch (e) {
            if (state) state.textContent = 'Did not go through.';
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        window.zkPaintLangButtons();
        if (typeof window.zkPaintMyReports === 'function') window.zkPaintMyReports();
    });
})();
