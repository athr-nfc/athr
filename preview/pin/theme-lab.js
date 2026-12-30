/* ==========================================================================
   Theme switcher.

   The couple's own page plus the themes the picker offers. Nothing is applied
   until a couple chooses one, and choosing "Our page" removes the attribute,
   so the default is byte-identical to the page they already have.

   Night and Clay are still in theme-lab.css and still named here, but they are
   not offered in the picker for now: a theme nobody can switch back from is
   worse than no theme at all, so a stored choice that the picker does not show
   falls back to the couple's own page.
   ========================================================================== */
(function () {
    var KEY = 'zk_theme_choice';
    var NAMES = {
        '': 'Our page',
        paper: 'Paper & Ink',
        night: 'Night',
        clay: 'Clay & Olive'
    };
    var OFFERED = ['', 'paper', 'clay'];

    function stored() {
        try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; }
    }

    function read() {
        var v = stored();
        if (!NAMES.hasOwnProperty(v)) return '';
        return OFFERED.indexOf(v) === -1 ? '' : v;
    }

    function apply(id) {
        if (id) {
            document.documentElement.setAttribute('data-zk-theme', id);
        } else {
            document.documentElement.removeAttribute('data-zk-theme');
        }
    }

    function mark() {
        var current = read();
        // only this picker's own buttons: the room and the couple pickers share
        // the .zk-theme-pick look, and a button with no data-theme-id was being
        // marked as the current theme whenever "Our page" (the empty id) was on.
        document.querySelectorAll('.zk-theme-pick button[data-theme-id]').forEach(function (b) {
            b.classList.toggle('on', (b.getAttribute('data-theme-id') || '') === current);
        });
    }

    /* The couple's choice is not this phone's private taste: both of them see
       the page. It lives on the vault folder (the id both partners share, not
       the per-person auth id) under settings, never under data, because the
       room's save rewrites the whole data node and would wipe it. */
    function vaultId() {
        try {
            if (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) {
                var id = SanctuaryEngine.getActiveUID();
                if (id && id !== 'undefined' && id !== 'null' && id !== 'guest') return String(id);
            }
        } catch (e) { }
        try { if (window.currentUser && window.currentUser !== 'guest') return String(window.currentUser); } catch (e) { }
        try { return String((JSON.parse(localStorage.getItem('zekra_session_id') || '{}') || {}).id || ''); } catch (e) { return ''; }
    }

    function cloudRef() {
        try {
            if (!window.firebase || !firebase.database) return null;
            var id = vaultId();
            if (!id) return null;
            return firebase.database().ref('users/' + id + '/settings/theme');
        } catch (e) { return null; }
    }

    function pushCloud(id) {
        var ref = cloudRef();
        if (!ref) return;
        try { ref.set(id || '').catch(function () { }); } catch (e) { }
    }

    function choose(id) {
        if (OFFERED.indexOf(id) === -1) return;
        try { localStorage.setItem(KEY, id); } catch (e) { }
        apply(id);
        mark();
        /* and to the vault, so the other phone gets it too */
        pushCloud(id);
    }

    window.zkChooseTheme = choose;

    // apply before the page paints, so there is no flash of the wrong ground
    apply(read());

    document.addEventListener('DOMContentLoaded', function () {
        var host = document.getElementById('zk-theme-pick');
        if (host) {
            host.addEventListener('click', function (e) {
                var b = e.target.closest('button[data-theme-id]');
                if (!b || b.hasAttribute('hidden')) return;
                choose(b.getAttribute('data-theme-id') || '');
            });
        }
        mark();
        followCloud();
    });

    /* Whatever the other phone chose, this one follows. A vault that has never
       carried a choice keeps what this phone has and writes it up once, so the
       pairs who chose before this existed are not left on two different pages. */
    function followCloud() {
        var ref = cloudRef();
        if (!ref) return;
        try {
            ref.on('value', function (snap) {
                var raw = snap.val();
                if (raw === null || raw === undefined) { pushCloud(read()); return; }
                var id = String(raw || '');
                if (OFFERED.indexOf(id) === -1) id = '';
                if (id === read()) { apply(id); mark(); return; }
                try { localStorage.setItem(KEY, id); } catch (e) { }
                apply(id);
                mark();
            }, function () { /* offline: the stored choice stands */ });
        } catch (e) { }
    }
})();
