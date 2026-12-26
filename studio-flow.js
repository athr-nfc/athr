/* ============================================================
   Zekra - studio flow controller
   Turns the design studio into a numbered flow: one decision
   per screen, a visible count, a sticky action, and a
   read-it-back receipt before checkout.

   It drives the studio's existing controls (same ids, same
   handlers) and adds the checkout view. No studio feature is
   removed; the brush, layers and frame tools live in step 8.
   ============================================================ */
(function () {
    'use strict';

    var SHOP = window.ZEKRA_SHOP || {};
    var CURRENCY = SHOP.currency || 'EGP';

    var STEPS = [
        { id: 'set', name: "Who it's for" },
        { id: 'photo', name: 'Their photo' },
        { id: 'name', name: 'The name' },
        { id: 'date', name: 'The date' },
        { id: 'place', name: 'The place' },
        { id: 'look', name: 'The look' },
        { id: 'back', name: 'The back' },
        { id: 'finish', name: 'Finishing touches' }
    ];

    var current = 0;
    var order = { number: null, payload: null };

    function $(id) { return document.getElementById(id); }

    /* The flow writes its own copy after the page has been collected, so the
       language map never sees it: every line it writes goes through here and
       asks the map for the Arabic. English mode gets the English back. */
    function A(text) {
        try {
            if (typeof window.ZKToArabic === 'function') return window.ZKToArabic(text);
        } catch (e) { }
        return text;
    }

    function steps() {
        return Array.prototype.slice.call(document.querySelectorAll('#studio-overlay .zk-step'));
    }

    // the currency word follows the page like every other visible string
    function currencyLabel() {
        var lang = document.documentElement.getAttribute('data-lang') || 'ar';
        return lang === 'ar' ? 'جنيه' : CURRENCY;
    }

    // A price that is not set is shown as a dash, never as 0 and never with
    // a currency. shop-config.js holds the numbers.
    function money(n) {
        if (n === null || n === undefined || n === '') return '—';
        var v = Number(n);
        if (!isFinite(v)) return '—';
        return v.toLocaleString('en-US') + ' ' + currencyLabel();
    }
    function priced(n) { return n !== null && n !== undefined && isFinite(Number(n)); }

    /* The number still lives in shop-config.js and nowhere else. It is simply
       not shown on a customer screen: the words say what happens instead.
       Flip this to true and every amount comes back where it was. */
    var SHOW_PRICE = false;
    function priceWords() {
        var lang = document.documentElement.getAttribute('data-lang') || 'ar';
        return lang === 'ar' ? 'السعر بنتفق عليه على واتساب' : 'The price is agreed with us on WhatsApp';
    }

    /* ---------------- pricing ---------------- */

    function isPairs() {
        try { return !!isTemplateMode; } catch (e) { return false; }
    }

    function itemEntry() {
        var items = SHOP.items || {};
        return isPairs() ? (items.pairs || { label: 'Athr Pairs edition', price: null })
            : (items.custom || { label: 'Athr card, custom design', price: null });
    }

    function deliveryFee() {
        var d = SHOP.delivery || {};
        return (typeof d.fee === 'number') ? d.fee : null;
    }

    function totalNow() {
        var price = itemEntry().price;
        if (!priced(price)) return null;
        var fee = deliveryFee();
        return price + (fee === null ? 0 : fee);
    }

    /* ---------------- card preview ---------------- */

    function fitPreview() {
        var box = $('zk-cardbox');
        if (!box) return;
        var designW = 520;
        var avail = box.clientWidth || (window.innerWidth - 32);
        var target = (window.innerWidth < 900)
            ? Math.min(avail, (window.innerHeight < 700 ? 220 : 300))
            : avail;
        var s = Math.min(1, target / designW);
        box.style.setProperty('--zk-card-s', s.toFixed(4));
        box.style.setProperty('--zk-card-h', Math.round((designW / 1.5) * s) + 'px');
    }

    /* ---------------- the flow ---------------- */

    function render() {
        var nodes = steps();
        if (!nodes.length) return;

        nodes.forEach(function (n, i) {
            n.classList.toggle('is-active', i === current);
            n.setAttribute('aria-hidden', i === current ? 'false' : 'true');
        });

        var isReview = current >= STEPS.length;
        var step = isReview ? { name: 'Read it back' } : STEPS[current];

        var now = $('zk-step-now');
        var total = $('zk-step-total');
        var title = $('zk-bar-title');
        var fill = $('zk-track-fill');
        var back = $('zk-back');
        var next = $('zk-next');

        if (now) now.textContent = isReview ? A('Review') : ('0' + (current + 1)).slice(-2);
        if (total) total.textContent = isReview ? '' : '/ 08';
        if (title) title.textContent = A(step.name);
        if (fill) fill.style.width = (isReview ? 100 : ((current + 1) / STEPS.length) * 100) + '%';

        if (back) {
            back.style.display = current === 0 ? 'none' : '';
        }
        if (next) {
            next.textContent = A(isReview ? 'Continue to checkout'
                : (current === STEPS.length - 1 ? 'Read it back' : 'Continue'));
            next.classList.toggle('zk-btn-accent', isReview);
            next.classList.toggle('zk-btn-primary', !isReview);
        }

        if (isReview) renderReview();
        if (STEPS[current] && STEPS[current].id === 'set') syncVersionUI();
        fitPreview();
    }

    /* the page can switch language while the flow is open: write the copy
       again in the new one */
    document.addEventListener('zk:lang', function () {
        try { render(); } catch (e) { }
        try { paintAdjustHint(); } catch (e) { }
        /* the checkout writes its own copy when it opens, so a switch while
           it is open has to write it again */
        try {
            var view = $('checkout-view');
            if (view && view.classList.contains('is-open')) buildCheckout();
        } catch (e) { }
    });

    function goTo(i) {
        var nodes = steps();
        current = Math.max(0, Math.min(nodes.length - 1, i));
        render();
        var overlay = $('studio-overlay');
        if (overlay) overlay.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function activeSide() {
        try { return (activeVersion === 'gf') ? 'gf' : 'bf'; } catch (e) { return 'bf'; }
    }

    function syncVersionUI() {
        var side = activeSide();
        var bf = $('btn-version-bf');
        var gf = $('btn-version-gf');
        if (bf) bf.setAttribute('aria-pressed', side === 'bf' ? 'true' : 'false');
        if (gf) gf.setAttribute('aria-pressed', side === 'gf' ? 'true' : 'false');
        var note = $('zk-set-note');
        if (note) {
            note.textContent = A(side === 'gf' ? 'You are designing the girlfriend card.' : 'You are designing the boyfriend card.');
        }
    }

    /* ---------------- read it back ---------------- */

    function val(id) {
        var el = $(id);
        return el && el.value ? String(el.value).trim() : '';
    }

    function canvasBg() {
        var el = $('live-canvas');
        if (!el) return '';
        var c = getComputedStyle(el).backgroundColor;
        return (c === 'rgba(0, 0, 0, 0)' || c === 'transparent') ? '' : c;
    }

    function backItems() {
        var out = [];
        var map = [
            ['canvas-spotify-container', 'Spotify bar'],
            ['canvas-qr-container', 'QR code'],
            ['canvas-date-line', 'Date tag'],
            ['canvas-message-box', 'Message']
        ];
        map.forEach(function (m) {
            var el = $(m[0]);
            if (!el) return;
            var shown = el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
            if (shown) out.push(m[1]);
        });
        return out;
    }

    function photoReady() {
        var img = $('canvas-img');
        return !!(img && img.src && img.getAttribute('src') !== '' && img.style.opacity !== '0');
    }

    function row(label, value, stepIndex, extra) {
        var wrap = document.createElement('div');
        wrap.className = 'zk-row';
        var k = document.createElement('span');
        k.className = 'zk-row-k';
        k.textContent = label;
        var v = document.createElement('span');
        v.className = 'zk-row-v';
        if (extra === 'swatch') {
            var sw = document.createElement('span');
            sw.className = 'zk-swatch';
            sw.style.background = value;
            v.appendChild(sw);
            v.appendChild(document.createTextNode(A('Card colour')));
        } else {
            v.textContent = value;
        }
        wrap.appendChild(k);
        wrap.appendChild(v);
        if (typeof stepIndex === 'number') {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'zk-edit';
            b.textContent = A('Change');
            b.onclick = function () { goTo(stepIndex); };
            wrap.appendChild(b);
        }
        return wrap;
    }

    function renderReview() {
        var host = $('zk-review-rows');
        if (!host) return;
        host.innerHTML = '';

        var side = A(activeSide() === 'gf' ? 'Girlfriend card' : 'Boyfriend card');

        host.appendChild(row(A('Set'), A('His & hers pair · 2 cards'), 0));
        host.appendChild(row(A('Designing'), side, 0));
        host.appendChild(row(A('Photo'), photoReady() ? A('Added') : A('No photo yet'), 1));
        host.appendChild(row(A('Name'), val('studio-name') || A('Not set'), 2));
        host.appendChild(row(A('Date'), val('studio-date') || A('Not set'), 3));
        host.appendChild(row(A('Place'), val('studio-addr') || A('Not set'), 4));

        var bg = canvasBg();
        host.appendChild(bg ? row(A('Look'), bg, 5, 'swatch') : row(A('Look'), A('Default white card'), 5));

        var back = backItems();
        host.appendChild(row(A('Back of card'), back.length ? back.join(' · ') : A('Nothing added yet'), 6));

        var total = $('zk-review-total');
        if (total) total.textContent = SHOW_PRICE ? money(itemEntry().price) : priceWords();

        var note = $('zk-review-note');
        if (note) {
            var fee = deliveryFee();
            var win = (SHOP.delivery || {}).window || '2-3 days';
            note.textContent = (fee === null)
                ? A('Delivery is added at checkout and confirmed before dispatch ({w}).').replace('{w}', A(win))
                : A('Delivery ({f}) is added at checkout. Arrives in {w}.').replace('{f}', money(fee)).replace('{w}', A(win));
        }

        var warn = $('zk-review-warn');
        if (warn) {
            var missing = !photoReady() && !val('studio-name');
            warn.classList.toggle('is-on', missing);
            warn.textContent = missing ? A('Add a photo or a name so the card says who it is for.') : '';
        }
    }

    /* ---------------- checkout ---------------- */

    function paymentMethods() {
        var p = SHOP.payment || {};
        var out = [];
        if (p.vodafoneCash) {
            out.push({
                id: 'vodafone',
                label: A('Vodafone Cash'),
                sub: A('Transfer to') + ' ' + p.vodafoneCash,
                detail: p.vodafoneCash
            });
        }
        if (p.fawryCode) {
            out.push({
                id: 'fawry',
                label: 'Fawry',
                sub: A('Pay with code') + ' ' + p.fawryCode,
                detail: p.fawryCode
            });
        }
        return out;
    }

    /* the governorate list is stored in English so the order reads the same
       whoever opens it; on the page it speaks the page's language */
    function cityLabel(c) {
        var lang = document.documentElement.getAttribute('data-lang') || 'ar';
        var map = (SHOP.citiesAr || {});
        return (lang === 'ar' && map[c]) ? map[c] : c;
    }

    function buildCheckout() {
        var citySel = $('co-city');
        if (citySel) {
            if (citySel.options.length <= 1) {
                (SHOP.cities || []).forEach(function (c) {
                    var o = document.createElement('option');
                    o.value = c;
                    o.textContent = cityLabel(c);
                    citySel.appendChild(o);
                });
            } else {
                /* the list is built once, so a language switch relabels it */
                Array.prototype.forEach.call(citySel.options, function (o) {
                    if (o.value) o.textContent = cityLabel(o.value);
                });
            }
        }

        var payHost = $('co-payments');
        if (payHost) {
            var keep = chosenMethod();
            payHost.innerHTML = '';
            var methods = paymentMethods();
            methods.forEach(function (m, i) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'zk-choice';
                b.setAttribute('aria-pressed', (keep ? m.id === keep : i === 0) ? 'true' : 'false');
                b.dataset.pm = m.id;
                b.innerHTML = '<span class="zk-dot"><i class="ri-check-line"></i></span><span>' +
                    '<span>' + m.label + '</span><span class="zk-choice-sub">' + m.sub + '</span></span>';
                b.onclick = function () {
                    Array.prototype.forEach.call(payHost.querySelectorAll('.zk-choice'), function (x) {
                        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
                    });
                    renderPayNote();
                };
                payHost.appendChild(b);
            });
        }
        renderPayNote();
        renderCheckoutSummary();
    }

    function chosenMethod() {
        var on = document.querySelector('#co-payments .zk-choice[aria-pressed="true"]');
        return on ? on.dataset.pm : (paymentMethods()[0] || {}).id || null;
    }

    function renderPayNote() {
        var note = $('co-pay-note');
        if (!note) return;
        var m = chosenMethod();
        var p = SHOP.payment || {};
        /* the note carries a number in the middle of the sentence, so the
           translation runs on a placeholder and the number is dropped in
           after it: the Arabic keeps its own word order and the number
           stays left to right inside the line */
        var put = function (line, num) {
            return A(line).replace('{n}', '<strong>' + num + '</strong>');
        };
        if (m === 'fawry') {
            note.innerHTML = put('Use code {n} at any Fawry outlet, then send us the receipt.', p.fawryCode);
        } else if (!priced(totalNow())) {
            // no price yet: there is no amount to send, so the total is agreed first
            note.innerHTML = put('We agree the total with you on WhatsApp, then you pay it to {n}. Your card goes into production as soon as it lands.', p.vodafoneCash || '');
        } else {
            note.innerHTML = put('Transfer the total to {n}, then send us the transfer screenshot. Your card goes into production as soon as it lands.', p.vodafoneCash || '');
        }
    }

    function summaryRow(label, name, value) {
        var row = document.createElement('div');
        row.className = 'zk-sumrow';
        var left = document.createElement('div');
        var k = document.createElement('span');
        k.className = 'zk-row-k';
        k.textContent = label;
        left.appendChild(k);
        if (name) {
            var n = document.createElement('span');
            n.className = 'zk-sumname';
            n.textContent = name;
            left.appendChild(n);
        }
        var v = document.createElement('span');
        v.className = 'zk-sumval';
        v.textContent = value;
        row.appendChild(left);
        row.appendChild(v);
        return row;
    }

    function renderCheckoutSummary() {
        var host = $('co-summary-rows');
        if (!host) return;
        setDoneCopy(SHOW_PRICE && priced(totalNow()));
        host.innerHTML = '';

        var item = itemEntry();
        var fee = deliveryFee();

        var win = (SHOP.delivery || {}).window || '2-3 days';
        host.appendChild(summaryRow(A('Card'), A(item.label), SHOW_PRICE ? money(item.price) : priceWords()));
        host.appendChild(summaryRow(A('Delivery'),
            (fee === null ? A((SHOP.delivery || {}).pendingNote || 'Cost confirmed before dispatch')
                : A('Arrives in {w}').replace('{w}', A(win))),
            fee === null ? A(win) : money(fee)));

        var total = $('co-total');
        if (total) total.textContent = SHOW_PRICE ? money(totalNow()) : priceWords();

        var submit = $('co-submit');
        /* the words are translated, the amount is not: a composed sentence
           like "Place order · 200" is not in the language map and came out
           English on an Arabic button */
        if (submit) submit.textContent = (SHOW_PRICE && priced(totalNow())) ? (A('Place order') + ' · ' + money(totalNow())) : A('Place order');

        var sum = $('co-actions-sum');
        if (sum) {
            sum.textContent = (SHOW_PRICE && priced(totalNow()))
                ? A('Total') + ' ' + money(totalNow()) + (fee === null ? ' ' + A('+ delivery') : ' ' + A('incl. delivery'))
                : priceWords();
        }

        var note = $('co-delivery-note');
        if (note) {
            note.textContent = (fee === null)
                ? A('We confirm the delivery cost with you before dispatch. Nothing is charged for delivery yet.')
                : A('Delivery is included above and arrives in') + ' ' + A((SHOP.delivery || {}).window || '2-3 days') + '.';
        }
    }

    function openCheckout() {
        buildCheckout();
        var studio = $('studio-overlay');
        var view = $('checkout-view');
        if (!view) return;

        view.classList.add('is-open');
        view.scrollTop = 0;
        document.body.style.overflow = 'hidden';
        if (studio) studio.style.display = 'none';

        var first = $('co-name');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 120);
    }

    function closeCheckout() {
        var view = $('checkout-view');
        if (view) view.classList.remove('is-open');
        document.body.style.overflow = '';
        var studio = $('studio-overlay');
        if (studio) studio.style.display = 'flex';
        var overlay = $('studio-overlay');
        if (overlay) overlay.scrollTo({ top: 0 });
    }

    function backToStudio() {
        var done = $('co-done');
        if (done) done.classList.remove('is-on');
        var failed = $('co-failed');
        if (failed) failed.classList.remove('is-on');
        var view = $('checkout-view');
        if (view) { view.classList.remove('is-done'); view.classList.remove('is-failed'); }
        order.pending = null;
        closeCheckout();
    }

    function setError(id, msg) {
        var field = $(id);
        var err = $(id + '-err');
        if (field) field.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (err) {
            err.textContent = msg || '';
            err.classList.toggle('is-on', !!msg);
        }
        return !msg;
    }

    function normalisePhone(raw) {
        var digits = String(raw || '').replace(/[^\d]/g, '');
        if (digits.indexOf('0020') === 0) digits = digits.slice(4);
        else if (digits.indexOf('20') === 0 && digits.length > 10) digits = digits.slice(2);
        return digits;
    }

    function validate() {
        var ok = true;
        ok = setError('co-name', val('co-name').length < 2 ? 'Add the name the card is going to.' : '') && ok;

        var phone = normalisePhone(val('co-phone'));
        ok = setError('co-phone', /^01[0125]\d{8}$/.test(phone) ? '' : 'A mobile number like 01012345678.') && ok;

        ok = setError('co-city', val('co-city') ? '' : 'Choose the governorate.') && ok;
        ok = setError('co-area', val('co-area').length < 2 ? 'The area or district.' : '') && ok;
        ok = setError('co-address', val('co-address').length < 6 ? 'Street, building and floor so the courier finds you.' : '') && ok;

        return ok;
    }

    function buildOrderPayload() {
        var item = itemEntry();
        var fee = deliveryFee();
        var number = 'ZK-' + Date.now().toString(36).slice(-5).toUpperCase() + Math.floor(Math.random() * 90 + 10);
        var design = null;
        try {
            if (typeof captureState === 'function') {
                if (typeof versionStates === 'object' && versionStates) {
                    versionStates[typeof activeVersion === 'string' ? activeVersion : 'bf'] = captureState();
                    design = { active: activeVersion, versions: versionStates };
                } else {
                    design = captureState();
                }
            }
        } catch (e) { design = null; }

        var payload = {
            id: number,
            orderNumber: number,
            customerName: val('co-name'),
            customerPhone: normalisePhone(val('co-phone')),
            customerCity: val('co-city'),
            customerArea: val('co-area'),
            customerAddress: val('co-address'),
            customerNotes: val('co-notes'),
            paymentMethod: chosenMethod(),
            itemName: item.label,
            itemPrice: item.price,
            deliveryFee: fee,
            total: totalNow(),
            currency: CURRENCY,
            channel: 'Zekra studio (web)',
            designConfig: design,
            createdAt: (typeof firebase !== 'undefined' && firebase.database) ? firebase.database.ServerValue.TIMESTAMP : Date.now(),
            status: 'pending',
            paymentStatus: 'awaiting_transfer'
        };
        // the form the customer picked on the landing (card, sticker, medallion)
        if (typeof window.ZKFormChoice === 'function') {
            var form = window.ZKFormChoice();
            if (form && form.id) {
                payload.nfcForm = form.id;
                payload.nfcFormLabel = form.label || '';
            }
        }
        return payload;
    }

    var WRITE_TIMEOUT_MS = 12000;

    function setView(state) {
        var view = $('checkout-view');
        if (!view) return;
        view.classList.toggle('is-done', state === 'confirmed');
        view.classList.toggle('is-failed', state === 'failed');
        var done = $('co-done');
        if (done) done.classList.toggle('is-on', state === 'confirmed');
        var failed = $('co-failed');
        if (failed) failed.classList.toggle('is-on', state === 'failed');
        view.scrollTop = 0;
    }

    /* The message the customer sends us is theirs, and it speaks the page's
       language: the labels follow the mode, the values are whatever they
       typed, and the numbers stay left to right. */
    function waLink(payload, forHelp) {
        var ar = (document.documentElement.getAttribute('data-lang') || 'ar') === 'ar';
        var L = ar
            ? {
                hi: 'السلام عليكم. طلب رقم ',
                hiHelp: 'السلام عليكم. الموقع مقدرش يسجّل طلبي (',
                hiHelpEnd: '). ممكن تسجلوهولي؟',
                card: 'الكارت: ',
                form: 'الشكل: ',
                name: 'الاسم على الكارت: ',
                total: 'الإجمالي: ',
                cust: 'الاسم: ',
                phone: 'الموبايل: ',
                addr: 'العنوان: ',
                notes: 'ملاحظات: ',
                attach: 'هبعت صورة التصميم.',
                plusDel: ' + التوصيل',
                sep: '، '
            }
            : {
                hi: 'Hello Athr. Order ',
                hiHelp: 'Hello Athr. The site could not save my order (',
                hiHelpEnd: '). Can you place it for me?',
                card: 'Card: ',
                form: 'Form: ',
                name: 'Name on the card: ',
                total: 'Total: ',
                cust: 'Name: ',
                phone: 'Phone: ',
                addr: 'Address: ',
                notes: 'Notes: ',
                attach: 'I will attach the picture of my design.',
                plusDel: ' + delivery',
                sep: ', '
            };
        var cardLine = L.card + A(payload.itemName);
        var lines = [
            forHelp ? L.hiHelp + payload.orderNumber + L.hiHelpEnd : L.hi + payload.orderNumber + '.',
            '',
            cardLine,
            L.name + (val('studio-name') || '—'),
            SHOW_PRICE && priced(payload.total)
                ? L.total + money(payload.total) + (deliveryFee() === null ? L.plusDel : '')
                : '',
            L.cust + payload.customerName,
            L.phone + payload.customerPhone,
            L.addr + (ar ? cityLabel(payload.customerCity) : payload.customerCity) + L.sep + payload.customerArea + L.sep + payload.customerAddress
        ];
        if (payload.nfcFormLabel) {
            lines.splice(lines.indexOf(cardLine) + 1, 0, L.form + payload.nfcFormLabel);
        }
        if (payload.customerNotes) lines.push(L.notes + payload.customerNotes);
        if (forHelp) lines.push('', L.attach);
        return 'https://wa.me/' + (SHOP.whatsapp || '') + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    /* With no price set there is no total to send, so the words that ask for
       a transfer step aside for words that ask for a conversation. */
    function setDoneCopy(hasTotal) {
        var help = $('co-done-help');
        if (help) help.textContent = A(hasTotal
            ? 'Your two cards are in the queue. One step left: send the transfer.'
            : 'Your two cards are in the queue. One step left: agree the total with us on WhatsApp.');
        var first = $('co-next-1');
        if (first) first.textContent = A(hasTotal
            ? 'Send the total to the number above.'
            : 'Message us to agree the total.');
        var second = $('co-next-2');
        if (second) second.textContent = A(hasTotal
            ? 'Send us the screenshot with your order number.'
            : 'Send us your design picture with your order number.');
        var wa = $('co-done-wa');
        if (wa) wa.textContent = A(hasTotal ? 'Send the screenshot' : 'Message us');
        var payHelp = $('co-pay-help');
        if (payHelp) payHelp.textContent = A(hasTotal
            ? 'Pick one, send the total, then send us the screenshot. We start the same day.'
            : 'Pick one. We agree the total with you on WhatsApp, and we start the same day.');
    }

    function showConfirmed(payload) {
        setView('confirmed');
        setDoneCopy(SHOW_PRICE && priced(payload.total));

        var num = $('co-done-number');
        if (num) num.textContent = payload.orderNumber;

        var total = $('co-done-total');
        if (total) total.textContent = (SHOW_PRICE && priced(payload.total))
            ? money(payload.total) + (deliveryFee() === null ? ' + delivery' : '')
            : priceWords();

        var p = SHOP.payment || {};
        var detail = $('co-done-pay');
        if (detail) {
            var putDone = function (line, num) {
                return A(line).replace('{n}', '<strong>' + num + '</strong>');
            };
            detail.innerHTML = (payload.paymentMethod === 'fawry')
                ? putDone('Use Fawry code {n}.', p.fawryCode || '')
                : (SHOW_PRICE && priced(payload.total)
                    ? putDone('Transfer to Vodafone Cash {n}.', p.vodafoneCash || '')
                    : putDone('We agree the total with you on WhatsApp, then you pay it to Vodafone Cash {n}.', p.vodafoneCash || ''));
        }

        var wa = $('co-done-wa');
        if (wa) wa.href = waLink(payload, false);
    }

    /* Nothing here may look like a placed order: no amount to send, no number
       to send it to, no instructions to pay. */
    function showFailed(payload, detail) {
        setView('failed');
        order.pending = payload;

        var wa = $('co-failed-wa');
        if (wa) wa.href = waLink(payload, true);

        var d = $('co-failed-detail');
        if (d) d.textContent = detail ? 'If you message us, mention this: ' + detail : '';

        // make sure the design really is kept for the next open
        try { if (typeof triggerAutoSave === 'function') triggerAutoSave(); } catch (e) { }
    }

    /* Resolves true only when the server confirmed the write. A timeout, a
       rejection, a missing SDK or any doubt counts as not placed. */
    function attemptWrite(payload) {
        return new Promise(function (resolve) {
            if (typeof firebase === 'undefined' || !firebase.database) {
                resolve({ ok: false, detail: 'offline' });
                return;
            }

            var settled = false;
            var timer = setTimeout(function () {
                if (settled) return;
                settled = true;
                resolve({ ok: false, detail: 'no answer from the server' });
            }, WRITE_TIMEOUT_MS);

            function settle(ok, detail) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve({ ok: ok, detail: detail || '' });
            }

            var write = function () {
                try {
                    firebase.database().ref('orders_database').push(payload)
                        .then(function () { settle(true); })
                        .catch(function (e) {
                            console.warn('Order write failed', e && e.code ? e.code : e);
                            settle(false, (e && e.code) ? e.code : 'write refused');
                        });
                } catch (e) {
                    settle(false, 'write refused');
                }
            };

            try {
                /* No anonymous sign-in: the order rule takes the write from a visitor
                   with no session, and the sign-in only made a user to clean up. */
                write();
            } catch (e) {
                write();
            }
        });
    }

    function busy(on) {
        var btn = $('co-submit');
        if (btn) {
            btn.disabled = !!on;
            btn.textContent = on ? A('Placing order…')
                : ((SHOW_PRICE && priced(totalNow())) ? (A('Place order') + ' · ' + money(totalNow())) : A('Place order'));
        }
        var retry = $('co-retry');
        if (retry) {
            retry.disabled = !!on;
            retry.textContent = A(on ? 'Trying again…' : 'Try again');
        }
    }

    function placeOrder(payload) {
        var data = payload || buildOrderPayload();
        order.payload = data;
        order.number = data.orderNumber;

        busy(true);
        return attemptWrite(data).then(function (result) {
            busy(false);
            if (result.ok) {
                showConfirmed(data);
            } else {
                showFailed(data, result.detail);
            }
            return result.ok;
        });
    }

    function retryOrder() {
        if (!order.pending) return;
        var again = order.pending;
        // a fresh record key each attempt, so a retry can never be refused
        // for the order already existing
        placeOrder(again);
    }

    function saveDesign(payload) {
        var card = $('card-container');
        if (!card || typeof html2canvas !== 'function') {
            var hint = $('co-failed-hint');
            if (hint) hint.textContent = A('Saving the picture is not available in this browser. Take a screenshot of the card instead.');
            return;
        }
        var btn = $('co-save-design');
        if (btn) { btn.disabled = true; btn.textContent = A('Saving…'); }

        var prev = card.style.transform;
        card.style.transform = 'none';

        html2canvas(card, { scale: 2, useCORS: true, backgroundColor: null }).then(function (canvas) {
            card.style.transform = prev;
            var a = document.createElement('a');
            a.download = 'zekra-design-' + (payload && payload.orderNumber ? payload.orderNumber : 'card') + '.png';
            a.href = canvas.toDataURL('image/png');
            a.click();
            if (btn) { btn.disabled = false; btn.textContent = A('Save my design'); }
            var hint = $('co-failed-hint');
            if (hint) hint.textContent = A('Saved. Now send it to us and attach the picture.');
        }).catch(function (e) {
            card.style.transform = prev;
            console.warn('Design capture failed', e);
            if (btn) { btn.disabled = false; btn.textContent = A('Save my design'); }
            var hint = $('co-failed-hint');
            if (hint) hint.textContent = A('We could not save the picture. Take a screenshot of the card instead.');
        });
    }

    function copyText(text) {
        if (!text) return;
        var done = function () { };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, done);
            return;
        }
        var t = document.createElement('textarea');
        t.value = text;
        document.body.appendChild(t);
        t.select();
        try { document.execCommand('copy'); } catch (e) { }
        document.body.removeChild(t);
    }

    /* ---------------- wiring ---------------- */

    function wire() {
        var back = $('zk-back');
        var next = $('zk-next');

        if (back) back.onclick = function () { goTo(current - 1); };
        if (next) next.onclick = function () {
            if (current >= STEPS.length) {
                if (!photoReady() && !val('studio-name')) {
                    var warn = $('zk-review-warn');
                    if (warn) {
                        warn.classList.add('is-on');
                        warn.textContent = A('Add a photo or a name before you check out.');
                    }
                    goTo(1);
                    return;
                }
                openCheckout();
                return;
            }
            goTo(current + 1);
        };

        ['btn-version-bf', 'btn-version-gf'].forEach(function (id) {
            var b = $(id);
            if (b) b.addEventListener('click', function () { setTimeout(syncVersionUI, 0); });
        });

        var thumb = $('zk-photo-thumb');
        var canvasImg = $('canvas-img');
        if (canvasImg && thumb) {
            var sync = function () {
                var src = canvasImg.getAttribute('src');
                if (src) {
                    thumb.style.backgroundImage = 'url("' + src + '")';
                    thumb.classList.add('has-photo');
                }
            };
            new MutationObserver(sync).observe(canvasImg, { attributes: true, attributeFilter: ['src', 'style'] });
            sync();
        }

        var openCo = $('zk-open-checkout');
        if (openCo) openCo.onclick = openCheckout;
        var coBack = $('co-back');
        if (coBack) coBack.onclick = backToStudio;
        var coClose = $('co-close');
        if (coClose) coClose.onclick = backToStudio;
        var submit = $('co-submit');
        if (submit) submit.onclick = function () {
            if (!validate()) {
                var bad = document.querySelector('#co-form [aria-invalid="true"]');
                if (bad) bad.focus({ preventScroll: false });
                return;
            }
            placeOrder();
        };

        var retry = $('co-retry');
        if (retry) retry.onclick = retryOrder;

        var save = $('co-save-design');
        if (save) save.onclick = function () { saveDesign(order.pending || order.payload); };

        var failedBack = $('co-failed-back');
        if (failedBack) failedBack.onclick = backToStudio;

        var doneBack = $('co-done-back');
        if (doneBack) doneBack.onclick = function () {
            closeCheckout();
            goTo(0);
        };

        var copyBtn = $('co-copy');
        if (copyBtn) copyBtn.onclick = function () {
            var p = SHOP.payment || {};
            copyText(chosenMethod() === 'fawry' ? p.fawryCode : p.vodafoneCash);
            copyBtn.textContent = A('Copied');
            setTimeout(function () { copyBtn.textContent = A('Copy'); }, 1600);
        };

        var clearErr = function (e) {
            if (e.target && e.target.id && $('#' + e.target.id)) {
                var err = $(e.target.id + '-err');
                if (err && err.classList.contains('is-on')) setError(e.target.id, '');
            }
        };
        var form = $('co-form');
        if (form) {
            form.addEventListener('input', clearErr);
            form.addEventListener('change', clearErr);
            form.addEventListener('submit', function (e) { e.preventDefault(); placeOrder(); });
        }
    }

    window.zkGoTo = goTo;
    window.zkStep = function (d) { goTo(current + d); };
    window.zkFlip = function () {
        if (typeof flipCard !== 'function') return;
        flipCard();
        var flipped = false;
        try { flipped = !!isFlipped; } catch (e) { flipped = false; }
        if (flipped && current < 6) goTo(6);
    };
    window.zkOpenCheckout = openCheckout;
    window.zkCloseCheckout = backToStudio;
    window.zkRenderReview = renderReview;

    /* the shop tiles are the whole tap target: on a phone the button inside
       them was only revealed on hover, which never happens on touch */
    function wireTiles() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-open-studio]'), function (el) {
            /* the tap itself is handled by the inline onclick on the tile, so it
               still works if this file fails to load; this adds the keyboard */
            var open = function () {
                if (typeof toggleStudio === 'function') toggleStudio(true, el.getAttribute('data-open-studio'));
            };
            el.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
                    e.preventDefault();
                    open();
                }
            });
        });
    }

    /* the photo hint sits inside the card, and the card is printed artwork
       that the language map leaves alone, so the hint paints its own word */
    function paintAdjustHint() {
        var hint = $('canvas-avatar-hint');
        if (!hint) return;
        var word = ' ' + A('Adjust Mode');
        var w = document.createTreeWalker(hint, NodeFilter.SHOW_TEXT, null), n;
        while ((n = w.nextNode())) {
            if (n.nodeValue && n.nodeValue.trim()) n.nodeValue = word;
        }
    }

    function boot() {
        if (!document.querySelector('#studio-overlay .zk-step')) return;
        wire();
        paintAdjustHint();
        wireTiles();
        goTo(0);
        fitPreview();
        window.addEventListener('resize', fitPreview);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    /* the studio opens fresh every time: put the flow back on step 1 */
    var overlay = $('studio-overlay');
    if (overlay) {
        new MutationObserver(function () {
            if (overlay.style.display === 'flex') {
                var co = $('checkout-view');
                if (co) { co.classList.remove('is-open'); co.classList.remove('is-done'); co.classList.remove('is-failed'); }
                var done = $('co-done');
                if (done) done.classList.remove('is-on');
                var failed = $('co-failed');
                if (failed) failed.classList.remove('is-on');
                current = 0;
                render();
            }
        }).observe(overlay, { attributes: true, attributeFilter: ['style'] });
    }
})();
