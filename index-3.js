/* the four NFC forms: one choice, and it rides with the order */
    (function () {
        var LABELS = {
            card: { ar: 'كارت', en: 'Card' },
            clear_sticker: { ar: 'ستيكر شفاف', en: 'Clear sticker' },
            printed_sticker: { ar: 'ستيكر مطبوع', en: 'Printed sticker' },
            medallion: { ar: 'ميدالية', en: 'Medallion' }
        };
        /* the medallion is the hero: it is what the shop offers first, and it
           is the one already chosen when the page opens */
        var chosen = 'medallion';
        function lang() { return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
        function label(id) { var l = LABELS[id] || LABELS.card; return l[lang()]; }
        window.ZKFormChoice = function () { return { id: chosen, label: label(chosen) }; };
        /* the customer's own number, as an Egyptian mobile: 01 followed by nine
           digits. +20 / 0020 / a bare 20 prefix are folded back to the 0 form so
           the number he gets in WhatsApp is one he can dial straight away. */
        function phoneDigits() {
            var el = document.getElementById('zk-order-phone');
            var raw = el && el.value ? el.value : '';
            var d = String(raw).replace(/[^0-9+]/g, '');
            if (d.indexOf('+20') === 0) d = '0' + d.slice(3);
            else if (d.indexOf('0020') === 0) d = '0' + d.slice(4);
            else if (d.length === 12 && d.indexOf('20') === 0) d = '0' + d.slice(2);
            d = d.replace(/[^0-9]/g, '');
            /* people drop the leading zero: 1090672847 is the same mobile, and a
               number he cannot dial straight away is a number he has to fix */
            if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
            return d.slice(0, 11);
        }
        function paint() {
            var tiles = document.querySelectorAll('.zr-form');
            for (var i = 0; i < tiles.length; i++) {
                var on = tiles[i].getAttribute('data-form') === chosen;
                tiles[i].classList.toggle('is-on', on);
                tiles[i].setAttribute('aria-checked', on ? 'true' : 'false');
            }
            var pick = document.getElementById('zk-form-pick');
            if (pick) pick.textContent = label(chosen);
            /* No price here and none on the page: ordering happens in WhatsApp,
               so the message names the shape and the person and stops there. */
            var nameEl = document.getElementById('zk-order-name');
            var who = nameEl && nameEl.value ? nameEl.value.trim().slice(0, 40) : '';
            var msg = lang() === 'en'
                ? 'Hello Athr, I would like to order. Chosen form: ' + label(chosen) + '.'
                : 'مرحبا أثر، عايز أطلب. الشكل اللي اخترته: ' + label(chosen) + '.';
            if (who) msg += lang() === 'en' ? ' My name: ' + who + '.' : ' اسمي: ' + who + '.';
            var phone = phoneDigits();
            if (phone) msg += lang() === 'en' ? ' My phone: ' + phone + '.' : ' رقم موبايلي: ' + phone + '.';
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
        document.addEventListener('input', function (e) {
            if (!e.target) return;
            if (e.target.id === 'zk-order-name' || e.target.id === 'zk-order-phone') {
                var hint = document.getElementById('zk-phone-hint');
                if (hint && e.target.id === 'zk-order-phone' && phoneDigits()) hint.hidden = true;
                paint();
            }
        });
        /* an order without a number is an order he cannot call back, so the
           ticket waits: it points at the field and says why. */
        document.addEventListener('click', function (e) {
            var a = e.target && e.target.closest ? e.target.closest('[data-wa-order]') : null;
            if (!a) return;
            var hint = document.getElementById('zk-phone-hint');
            if (phoneDigits()) { if (hint) hint.hidden = true; return; }
            e.preventDefault();
            var el = document.getElementById('zk-order-phone');
            if (hint) hint.hidden = false;
            if (el) {
                try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { }
                try { el.focus({ preventScroll: true }); } catch (err2) { }
            }
        });
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
        else paint();
    })();
