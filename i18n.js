/* ==========================================================================
   The room in two languages.

   One dictionary, keyed by the English the room already says, and one walker
   that swaps the words in place. Nothing is translated at the source: the
   English stays in the markup and in the code, and this file only puts the
   other language over the top, so a missing key falls back to English instead
   of showing a blank.

   It also flips the page direction, and it keeps watching the page, because
   most of the room is built after load by JavaScript.
   ========================================================================== */
(function () {
    'use strict';

    var AR = {
        /* the header and the first card */
        'Plant': 'النبات',
        'Our Rose': 'وردة بينّا',
        'story!': 'حكايتنا!',
        'Our page': 'صفحتنا',
        "hasn't written their story yet": 'لسه مفيش حكاية',
        'Our Song': 'أغنيتنا',
        'Daily Msg': 'رسالة اليوم',
        'Question of the day': 'سؤال اليوم',
        'Our Memories': 'ذكرياتنا',
        'Our Love Letters': 'رسايل حبنا',
        'Our Special Place': 'مكاننا',
        'Our First Date': 'أول مرة',
        'Our Next Memory': 'ذكرى جاية',
        'Live Vibe': 'الحالة دلوقتي',
        'Heartbeats in Sync': 'قلوبنا مع بعض',
        'Sweet notes': 'كلام حلو',
        'To talk about': 'نتكلم فيه',
        'Send': 'ابعت',
        'Swipe': 'اسحب',

        /* the plant */
        'Little Moments': 'لحظات صغيرة',
        'leaves': 'ورق',
        'blooms': 'ورد',
        'light': 'نور',
        'Say hello': 'سلّم عليها',
        'quietly growing': 'بيكبر في هدوء',
        'Calm Touches': 'لمسات هادية',

        /* the side tab and the notebook */
        'Our Musings': 'خواطرنا',
        'Shared Sketchbook': 'دفتر بينّا',
        'Draw': 'ارسم',
        'Type': 'اكتب',
        'Clear Board': 'امسح اللوحة',
        'Save Journal': 'احفظ الدفتر',
        'Sealed letters': 'رسايل مقفولة',
        'Page': 'صفحة',

        /* the rest of the chrome */
        'Chat': 'كلام',
        'Cancel': 'إلغاء',
        'Done': 'تم',
        'Save': 'احفظ',
        'Close': 'اقفل'
    };

    /* a key can be a whole phrase or a fragment; both directions are built once */
    var REV = {};
    Object.keys(AR).forEach(function (k) { REV[AR[k]] = k; });

    var state = { lang: 'en' };
    var touched = [];                 /* text nodes we swapped, so we can go back */
    var observer = null;

    function dict() { return state.lang === 'ar' ? AR : null; }
    function back() { return state.lang === 'ar' ? null : REV; }

    function translateText(node) {
        var raw = node.nodeValue;
        if (!raw) return;
        var key = raw.trim();
        if (!key) return;
        var map = dict();
        if (map) {
            if (Object.prototype.hasOwnProperty.call(map, key)) {
                if (node.__zkEn === undefined) node.__zkEn = raw;
                node.nodeValue = raw.replace(key, map[key]);
            }
        } else {
            var rmap = back();
            if (rmap && Object.prototype.hasOwnProperty.call(rmap, key)) {
                if (node.__zkEn === undefined) node.__zkEn = raw;
                node.nodeValue = raw.replace(key, rmap[key]);
            }
        }
    }

    function translateAttrs(el) {
        ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
            var v = el.getAttribute && el.getAttribute(attr);
            if (!v) return;
            var key = v.trim();
            var map = dict();
            if (map && Object.prototype.hasOwnProperty.call(map, key)) {
                if (!el.__zkAttr) el.__zkAttr = {};
                if (el.__zkAttr[attr] === undefined) el.__zkAttr[attr] = v;
                el.setAttribute(attr, map[key]);
            } else if (!map) {
                var rmap = back();
                if (rmap && el.__zkAttr && el.__zkAttr[attr] !== undefined) {
                    el.setAttribute(attr, el.__zkAttr[attr]);
                    delete el.__zkAttr[attr];
                }
            }
        });
    }

    function walk(root) {
        if (!root) return;
        if (root.nodeType === 3) { translateText(root); return; }
        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        if (root.nodeType === 1) translateAttrs(root);
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null, false);
        var n;
        while ((n = walker.nextNode())) {
            if (n.nodeType === 3) translateText(n);
            else if (n.nodeType === 1) translateAttrs(n);
        }
    }

    function applyDocument() {
        var html = document.documentElement;
        html.setAttribute('lang', state.lang === 'ar' ? 'ar' : 'en');
        html.setAttribute('dir', state.lang === 'ar' ? 'rtl' : 'ltr');
        document.body && document.body.classList.toggle('zk-ar', state.lang === 'ar');
        walk(document.body || document.documentElement);
    }

    function startWatching() {
        if (observer || typeof MutationObserver === 'undefined') return;
        observer = new MutationObserver(function (records) {
            for (var i = 0; i < records.length; i++) {
                var r = records[i];
                if (r.type === 'childList') {
                    for (var j = 0; j < r.addedNodes.length; j++) {
                        var a = r.addedNodes[j];
                        if (a.nodeType === 1 || a.nodeType === 3) walk(a);
                    }
                } else if (r.type === 'characterData' && r.target) {
                    translateText(r.target);
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    var ZK = {
        get lang() { return state.lang; },
        set: function (lang, opts) {
            state.lang = (String(lang || '').toLowerCase().indexOf('ar') === 0) ? 'ar' : 'en';
            applyDocument();
            if (!opts || opts.watch !== false) startWatching();
            try { window.dispatchEvent(new CustomEvent('zk-lang', { detail: { lang: state.lang } })); } catch (e) { }
        },
        t: function (s) {
            var map = dict();
            if (map && Object.prototype.hasOwnProperty.call(map, s)) return map[s];
            var rmap = back();
            if (rmap && Object.prototype.hasOwnProperty.call(rmap, s)) return rmap[s];
            return s;
        },
        apply: function (root) { walk(root || document.body); },
        keys: function () { return Object.keys(AR); }
    };

    window.ZK_I18N = ZK;
})();
