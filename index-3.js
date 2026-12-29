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
            /* no silent truncation: a number that is too long is a wrong number,
               not one to cut down to size */
            return d;
        }
        /* an Egyptian mobile is 11 digits and starts with 01. Anything else is a
           number he cannot dial, so the order does not leave the page. */
        function phoneOk() { return /^01[0-9]{9}$/.test(phoneDigits()); }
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
               so the message names the person and stops there. The shape tiles
               are not shown, so nothing is chosen and the message must not
               claim one: it says only what the customer actually did. */
            var nameEl = document.getElementById('zk-order-name');
            var who = nameEl && nameEl.value ? nameEl.value.trim().slice(0, 40) : '';
            var msg = lang() === 'en'
                ? 'Hello Athr, I would like to order.'
                : 'مرحبا أثر، عايز أطلب.';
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
                if (e.target.id === 'zk-order-phone') {
                    var hint = document.getElementById('zk-phone-hint');
                    var bad = document.getElementById('zk-phone-bad');
                    var d = phoneDigits();
                    /* the empty line is for an empty field; the wrong-number line
                       stays up until the number is right or the field is cleared */
                    if (hint && d) hint.hidden = true;
                    if (bad && (phoneOk() || !d)) bad.hidden = true;
                }
                paint();
            }
        });
        /* an order without a number is an order he cannot call back, so the
           ticket waits: it points at the field and says why. */
        document.addEventListener('click', function (e) {
            var a = e.target && e.target.closest ? e.target.closest('[data-wa-order]') : null;
            if (!a) return;
            var hint = document.getElementById('zk-phone-hint');
            var bad = document.getElementById('zk-phone-bad');
            /* The phone gate only belongs where the phone field is on screen and
               fillable. While the shop is closed that field is display:none, and
               the gate was swallowing every tap on a visible order button: the
               link went nowhere, WhatsApp never opened, and the only thing the
               page did was reveal a line inside a hidden box. A button that does
               nothing is worse than an order without a number, so the click is
               let through whenever the field is not there. The header's WhatsApp
               button is never gated either: it carries no form choice. */
            var field = document.getElementById('zk-order-phone');
            var fieldShown = !!(field && field.offsetParent !== null);
            /* Only the main ticket asks for the number. Every other way into
               WhatsApp - the header, the secondary link under the ticket, the
               closing call to action - opens it directly. A secondary link that
               refuses to work is not a prompt, it is a broken link: it looked
               dead on a phone whenever the shop was open and the field was on
               screen, because the gate swallowed the tap and scrolled instead. */
            var isMainTicket = !!(a.classList && a.classList.contains('zr-ticket') && !a.classList.contains('zr-ticket--light'));
            if (!fieldShown || !isMainTicket) {
                if (hint) hint.hidden = true;
                if (bad) bad.hidden = true;
                return;
            }
            if (phoneOk()) { if (hint) hint.hidden = true; if (bad) bad.hidden = true; return; }
            e.preventDefault();
            var el = document.getElementById('zk-order-phone');
            var empty = !phoneDigits();
            if (hint) hint.hidden = !empty;
            if (bad) bad.hidden = empty;
            if (el) {
                try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) { }
                try { el.focus({ preventScroll: true }); } catch (err2) { }
            }
        });
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
        else paint();
    })();
