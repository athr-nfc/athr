/* The two names on the cover are one line. The ampersand is given its own span so
   it cannot be drawn in a fallback face while the names use the display one, and
   so the spacing around it is the same on both sides. Runs again whenever the
   names change. */
(function () {
    function tidy() {
        var el = document.getElementById('ui-n');
        if (!el || el.querySelector('.zk-amp')) return;
        var t = (el.textContent || '').trim();
        if (t.indexOf('&') === -1) return;
        var parts = t.split('&');
        el.textContent = '';
        parts.forEach(function (part, i) {
            if (i) {
                var amp = document.createElement('span');
                amp.className = 'zk-amp';
                amp.textContent = '&';
                el.appendChild(amp);
            }
            el.appendChild(document.createTextNode(part));
        });
    }
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tidy, 300); setTimeout(tidy, 1500); });
    setInterval(tidy, 4000);
})();
