/* the four NFC forms: one choice, and it rides with the order */
    (function () {
        var LABELS = {
            card: { ar: 'كارت', en: 'Card' },
            clear_sticker: { ar: 'ستيكر شفاف', en: 'Clear sticker' },
            printed_sticker: { ar: 'ستيكر مطبوع', en: 'Printed sticker' },
            medallion: { ar: 'ميدالية', en: 'Medallion' }
        };
        var chosen = 'card';
        function lang() { return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
        function label(id) { var l = LABELS[id] || LABELS.card; return l[lang()]; }
        window.ZKFormChoice = function () { return { id: chosen, label: label(chosen) }; };
        function paint() {
            var tiles = document.querySelectorAll('.zr-form');
            for (var i = 0; i < tiles.length; i++) {
                var on = tiles[i].getAttribute('data-form') === chosen;
                tiles[i].classList.toggle('is-on', on);
                tiles[i].setAttribute('aria-checked', on ? 'true' : 'false');
            }
            var pick = document.getElementById('zk-form-pick');
            if (pick) pick.textContent = label(chosen);
            var msg = lang() === 'en'
                ? 'Hello Athr, I would like to order. Chosen form: ' + label(chosen) + '.'
                : 'مرحبا أثر، عايز أطلب. الشكل اللي اخترته: ' + label(chosen) + '.';
            var url = 'https://wa.me/201090672847?text=' + encodeURIComponent(msg);
            var links = document.querySelectorAll('[data-wa-order]');
            for (var j = 0; j < links.length; j++) links[j].setAttribute('href', url);
        }
        window.ZKFormRepaint = paint;
        document.addEventListener('click', function (e) {
            var t = e.target && e.target.closest ? e.target.closest('.zr-form') : null;
            if (!t) return;
            chosen = t.getAttribute('data-form') || 'card';
            paint();
        });
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
        else paint();
    })();
