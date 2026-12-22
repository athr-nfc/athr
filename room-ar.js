/* ==========================================================================
   ATHAR · the room's own chrome, in Arabic (sample branch)

   The room is English chrome around Arabic content: the plant's line is
   Arabic, the 126 questions are Arabic, everything the couple writes is
   Arabic - and every label around them is English.

   This is a sample, not a switch: it translates the Plant panel and the four
   tab labels into the voice the room already speaks in - the plant's own line,
   warm and spoken, not written. Nothing else is touched: no question, no name,
   no word the couple wrote, and the plant's Arabic line is left exactly as it
   is.

   It only runs when the page declares Arabic (data-zk-lang / lang / dir on the
   html element), the same switch pageIsArabic() reads, so English pages are
   untouched. The panel re-renders itself constantly, so a small observer keeps
   the labels Arabic after every render.
   ========================================================================== */
(function () {
    'use strict';

    var AR = {
        /* the four tabs */
        'Plant': 'النبتة',
        'Today': 'النهاردة',
        'Little Moments': 'لحظات صغيرة',
        'Together': 'مع بعض',
        /* the panel */
        'Between us': 'بينا',
        'Our Rose': 'وردتنا',
        'Sweet notes': 'كلام حلو',
        'To talk about': 'نتكلم فيه',
        'Say hello': 'قول أهلاً',
        'Style Room': 'ظبّط الأوضة',
        'Tuck': 'خبّيها',
        'Light grows the plant: +3 per task you tick · +5 for a day you show up · +1 for opening the room · nothing for touching it':
            'النور بينمّي النبتة: +٣ لكل حاجة تعلّم عليها · +٥ لليوم اللي تبان فيه · +١ لفتح الأوضة · ومفيش حاجة للمس',
        /* the words on screen that the inventory missed, kept here so the
           sample does not leave three English words in the middle of it */
        'Morning': 'الصبح',
        'Evening': 'بعد الضهر',
        'Night': 'بالليل'
    };

    var STAGE_AR = { 'Seed': 'بذرة', 'Sprout': 'برعم', 'Leafy': 'ورق', 'Budding': 'براعم',
                     'First roses': 'أول ورد', 'In bloom': 'مفتّحة', 'Full bloom': 'ورد كامل' };

    var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    function digits(s) {
        return String(s).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
    }

    function wantsArabic() {
        try {
            var el = document.documentElement;
            var l = String(el.getAttribute('data-zk-lang') || el.getAttribute('lang') || '').toLowerCase();
            if (l.indexOf('ar') === 0) return true;
            return String(el.getAttribute('dir') || '').toLowerCase() === 'rtl';
        } catch (e) { return false; }
    }

    /* a label that is only a count keeps its count: "0 leaves" is a number and
       a word, and both are the room's */
    function byShape(text) {
        var t = String(text || '').trim();
        var m;
        if ((m = t.match(/^(\d+)\s+leaves?$/))) return digits(m[1]) + ' ورق';
        if ((m = t.match(/^(\d+)\s+blooms?$/))) return digits(m[1]) + ' ورد';
        if ((m = t.match(/^(\d+)\s+light$/))) return digits(m[1]) + ' نور';
        if ((m = t.match(/^Stage (\d+) of (\d+) · (.+)$/))) {
            var stage = STAGE_AR[m[3]] || m[3];
            return 'مرحلة ' + digits(m[1]) + ' من ' + digits(m[2]) + ' · ' + stage;
        }
        if ((m = t.match(/^(\d+) more sweet notes to (.+)\.$/))) {
            var next = STAGE_AR[m[2]] || m[2];
            return 'فاضل ' + digits(m[1]) + ' كلام حلو وتطلع ' + next;
        }
        if ((m = t.match(/^(\d+) more light to (.+)\.$/))) {
            var to = STAGE_AR[m[2]] || m[2];
            return 'فاضل ' + digits(m[1]) + ' نور وتطلع ' + to;
        }
        return null;
    }

    function arabicFor(text) {
        var key = String(text || '').replace(/\s+/g, ' ').trim();
        if (!key) return null;
        if (Object.prototype.hasOwnProperty.call(AR, key)) return AR[key];
        return byShape(key);
    }

    function translateEl(el) {
        if (!el || el.nodeType !== 1) return;
        if (el.closest('[data-room-ar-skip]')) return;
        var kids = el.childNodes;
        for (var i = 0; i < kids.length; i++) {
            var n = kids[i];
            if (n.nodeType === 3) {
                var ar = arabicFor(n.nodeValue);
                if (ar) {
                    n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), ar);
                    var host = n.parentElement;
                    if (host && !host.hasAttribute('dir')) host.setAttribute('dir', 'rtl');
                }
            } else if (n.nodeType === 1) {
                translateEl(n);
            }
        }
        if (el.hasAttribute && el.hasAttribute('title')) {
            var t = arabicFor(el.getAttribute('title'));
            if (t) el.setAttribute('title', t);
        }
    }

    /* ---- the mirror ------------------------------------------------------
       Arabic reads right to left, so the sheet's own chrome has to face that
       way too: the first tab belongs on the right, the close button on the
       left, the stage before its light count, and the meter filling from the
       right. dir=rtl on the container does all of it at once - grid and flex
       rows reverse, space-between swaps ends, and a width-based fill anchors
       to the inline start. Only the pieces that are Arabic yet are mirrored,
       so the English tabs behind them are not left facing backwards. */
    var MIRROR = ['#zk-corner-modal .zk-modal-head', '#zk-corner-modal .zk-modal-tabs',
                  '#sec-little-space'];
    var RTL_CSS = '#zk-corner-modal .zk-meter-fill{background:linear-gradient(270deg,#E89FB4 0%,#D96B8A 100%)}';

    function mirror() {
        if (!wantsArabic()) return;
        MIRROR.forEach(function (sel) {
            var els = document.querySelectorAll(sel);
            for (var i = 0; i < els.length; i++) {
                if (els[i].getAttribute('dir') !== 'rtl') els[i].setAttribute('dir', 'rtl');
            }
        });
        if (!document.getElementById('zk-room-ar-rtl')) {
            var st = document.createElement('style');
            st.id = 'zk-room-ar-rtl';
            st.textContent = RTL_CSS;
            (document.head || document.documentElement).appendChild(st);
        }
    }

    /* the page's big heading above the sheet is the couple's own title when
       they wrote one; when it is still the default it is the page's voice and
       belongs in the sample too */
    var STORY_DEFAULT = '\u062d\u0643\u0627\u064a\u062a\u0646\u0627';
    function translateStoryHeading() {
        var el = document.getElementById('ui-story-text');
        if (!el) return;
        /* the field is the couple's; "Our Story" is what it says before they
           have written one, and that default is the page's voice, not theirs */
        if ((el.textContent || '').trim() === 'Our Story') el.textContent = STORY_DEFAULT;
    }

    /* the counts beside the Arabic labels are still Latin digits, and a room
       that writes ١ نور cannot answer 0 in the tab above it */
    var COUNT_SEL = '.zk-tab-count, #zk-ritual-progress-badge, #zk-branch-count-sunny, #zk-branch-count-talk';
    function translateCounts() {
        var els = document.querySelectorAll(COUNT_SEL);
        for (var i = 0; i < els.length; i++) {
            var el = els[i], t = (el.textContent || '').trim();
            if (!t || !/[0-9]/.test(t)) continue;
            var ar = digits(t);
            if (ar !== t) el.textContent = ar;
        }
    }

    var OBSERVE = ['#sec-little-space', '#zk-tab-btn-space', '#zk-tab-btn-rituals',
                   '#zk-tab-btn-moments', '#zk-tab-btn-together', '.zk-tab-bar', '.zk-room-tabs',
                   /* the sheet's own title: four Arabic tabs under an English
                      "Between us" is the mix this sample exists to remove */
                   '#zk-modal-title', '.zk-modal-head'];

    function translateRoom() {
        if (!wantsArabic()) return;
        OBSERVE.forEach(function (sel) {
            var els = document.querySelectorAll(sel);
            for (var i = 0; i < els.length; i++) translateEl(els[i]);
        });
        translateStoryHeading();
        translateCounts();
        mirror();
    }

    var scheduled = false;
    function schedule() {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () { scheduled = false; translateRoom(); }, 60);
    }

    function start() {
        translateRoom();
        try {
            var obs = new MutationObserver(function () { schedule(); });
            obs.observe(document.body, { childList: true, subtree: true, characterData: true });
        } catch (e) { }
        setInterval(translateRoom, 1500);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.AtharRoomArabic = { translate: translateRoom, arabicFor: arabicFor, mirror: mirror };
})();
