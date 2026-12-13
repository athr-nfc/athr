/* ==========================================================================
   Theme switcher.

   Three themes and the couple's own page. Nothing is applied until a couple
   chooses one, and choosing "Our page" removes the attribute, so the default
   is byte-identical to the page they already have.
   ========================================================================== */
(function () {
    var KEY = 'zk_theme_choice';
    var NAMES = {
        '': 'Our page',
        paper: 'Paper & Ink',
        night: 'Night',
        clay: 'Clay & Olive'
    };

    function read() {
        try {
            var v = localStorage.getItem(KEY) || '';
            return NAMES.hasOwnProperty(v) ? v : '';
        } catch (e) { return ''; }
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
        document.querySelectorAll('.zk-theme-pick button').forEach(function (b) {
            b.classList.toggle('on', (b.getAttribute('data-theme-id') || '') === current);
        });
    }

    function choose(id) {
        try { localStorage.setItem(KEY, id); } catch (e) { }
        apply(id);
        mark();
    }

    window.zkChooseTheme = choose;

    // apply before the page paints, so there is no flash of the wrong ground
    apply(read());

    document.addEventListener('DOMContentLoaded', function () {
        var host = document.getElementById('zk-theme-pick');
        if (host) {
            host.addEventListener('click', function (e) {
                var b = e.target.closest('button[data-theme-id]');
                if (b) choose(b.getAttribute('data-theme-id') || '');
            });
        }
        mark();
    });
})();
