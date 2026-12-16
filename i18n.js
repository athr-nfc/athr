/* ==========================================================================
   The room in two languages.

   One dictionary, keyed by the English the room already says, and one walker
   that swaps the words in place. Nothing is translated at the source: the
   English stays in the markup and in the code, and this file only puts the
   other language over the top, so a missing key falls back to English instead
   of showing a blank.

   Matching is forgiving on purpose. The room builds a lot of its words in
   JavaScript, so the same label arrives as "Daily Msg", as "Daily\n   Msg", as
   "Our Song 🎵" and as "TESTFOLDER hasn't written their story yet ✨". The
   walker collapses whitespace, then tries the whole string, then the tail,
   then the head, and keeps the emoji and the names it cut off.

   It also flips the page direction, and it keeps watching the page, because
   most of the room is built after load by JavaScript.
   ========================================================================== */
(function () {
    'use strict';

    var AR = {
        /* the header and the first card */
        'Plant': 'النبات',
        'Our Rose': 'وردة بينّا',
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

        /* the cover: the cards under the story */
        'Our Favorite Moments': 'أحلى لحظاتنا',
        'Our Words': 'كلامنا',
        'What We Feel': 'اللي حاسينه',
        'Days Together': 'أيام سوا',
        'Days': 'أيام',
        'Memories': 'ذكريات',
        'Memories...': 'ذكريات...',
        'Memory Details': 'تفاصيل الذكرى',
        'Tap card to flip back': 'دوس على الكارت ترجع',
        'Photos · Tap to flip': 'صور · دوس تتقلب',
        'Edit First Date': 'عدّل تاريخ أول مرة',
        'Bucket List': 'قائمة أمنياتنا',
        'Shared plans and little moments ahead.': 'خطط وحاجات صغيرة مستنيانا.',
        'No plans added yet.': 'لسه مفيش خطط.',
        'New Plan': 'خطة جديدة',

        /* the mood card */
        "Partner's Vibe": 'حالة شريكك',
        'Waiting for update': 'مستنيين التحديث',
        'Just now': 'دلوقتي',
        'Right now I feel': 'إحساسك دلوقتي',
        'Missing You': 'واحشني',
        'Hungry': 'جعان',
        'Bored': 'زهقان',
        'Busy': 'مشغول',
        'Free': 'فاضي',
        'Tired': 'تعبان',
        'Custom Vibe': 'حالة تانية',

        'Add Custom Vibe': 'أضف حالة',
        'Choose Emoji:': 'اختار إيموجي:',
        'Vibe Description:': 'وصف الحالة:',
        'e.g. Gaming, Studying, Thinking of you': 'مثلاً: جيمنج، مذاكرة، بفكر فيك',
        'ago': 'قبل',

        /* the love notes */
        'All': 'الكل',
        'Beloved': 'الشريك',
        'Today': 'النهاردة',
        'Random': 'عشوائي',
        'No letters yet. Leave a quiet note here.': 'لسه مفيش رسايل. سيب كلمة صغيرة هنا.',
        'Write a Love Note': 'اكتب رسالة حب',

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

        /* the edges of the page */
        'Official NFC Keepsake': 'كارت NFC رسمي',
        'we fight, we fix, we stay': 'نتخانق، نتصالح، ونفضل',
        'Opening your page...': 'بنجهّز صفحتكم...',
        'The room did not finish opening.': 'الصفحة مفتحتش كاملة.',
        'Reload': 'حدّث الصفحة',

        /* the way in: sign in, create, join, and every message the page can say */
        'Our little secret world': 'عالمنا السري الصغير',
        'Continue with Google': 'كمّل بحساب جوجل',
        'Signed in as': 'داخل باسم',
        'Your design, your cards and your orders are saved to this account. Sign in with the same Gmail on any phone and they are there.':
            'تصميمك وكروتك وطلباتك محفوظين على الحساب ده. ادخل بنفس الجيميل من أي موبايل وهتلاقيهم.',
        'Your vault code is': 'كود خزنتك هو',
        'Give it to your partner with their Gmail below.': 'ادّيه لشريكك مع جيميله اللي تحت.',
        'Open my vault': 'افتح خزنتي',
        "PARTNER'S GMAIL": 'جيميل شريكك',
        'their gmail': 'الجيميل بتاعهم',
        'Add them to my vault': 'ضيفهم لخزنتي',
        'Sign out': 'اخرج',
        'Create their vault': 'اعمل خزنتهم',
        'Create an invite link': 'اعمل لينك دعوة',
        'Create the two links': 'اعمل اللينكين',
        'Open my vault': 'افتح خزنتي',
        'Sign in': 'دخول',
        'Create': 'حساب جديد',
        'Sign in or create': 'دخول أو حساب جديد',
        'NAME': 'الاسم',
        'PASSWORD': 'كلمة السر',
        'your name': 'اسمك',
        'your password': 'كلمة السر',
        'Enter our world': 'ادخل عالمنا',
        'YOUR NAME': 'اسمك',
        "YOUR PARTNER'S NAME": 'اسم شريكك',
        'THE NAME OF YOUR VAULT': 'اسم خزنتكم',
        'Create our vault': 'اعمل خزنتنا',
        "YOUR PARTNER'S VAULT CODE": 'كود خزنة شريكك',
        'the code they sent you': 'الكود اللي بعتوهولك',
        'Join their vault': 'ادخل خزنتهم',
        'Signing in...': 'بيدخل...',
        'Creating...': 'بنعمل الخزنة...',
        'Welcome back': 'نورت',
        'Vault created. Opening it...': 'الخزنة اتعملت. بنفتحها...',
        'No vault with that name yet. Tap Create above.': 'مفيش خزنة بالاسم ده. دوس "حساب جديد" فوق.',
        'That is the master name, but the password was not accepted.': 'ده اسم الماستر، بس كلمة السر مش مظبوطة.',
        'Too many tries. Wait a few minutes and try again.': 'محاولات كتير. استنى شوية وجرب تاني.',
        'The connection dropped. Check it and try again.': 'النت قطع. اتأكد وجرب تاني.',
        'That password is short. Use at least 8 characters.': 'كلمة السر قصيرة. استخدم 8 حروف على الأقل.',
        'That name already has a vault. Sign in instead.': 'الاسم ده عنده خزنة. اعمل دخول بدل كده.',
        'That name cannot be used. Try letters and numbers.': 'الاسم ده مش صالح. جرب حروف وأرقام.',
        'That account is switched off.': 'الحساب ده متقفل.',
        "That name or password didn't work. Check it and try again.": 'الاسم أو كلمة السر مش مظبوطين. اتأكد وجرب تاني.',
        'Sign-in did not go through. Try again in a moment.': 'الدخول متمش. جرب تاني بعد لحظة.',
        'Enter your name and password to continue.': 'اكتب اسمك وكلمة السر عشان تكمّل.',
        'Enter your name to continue.': 'اكتب اسمك عشان تكمّل.',
        'Enter your password to continue.': 'اكتب كلمة السر عشان تكمّل.',
        'Sign-in is taking too long. Check your connection and try again.': 'الدخول بياخد وقت. اتأكد من النت وجرب تاني.',
        'All four are needed.': 'الأربعة مطلوبين.',
        'Those are the same name. Two different people, please.': 'دول نفس الاسم. لازم شخصين مختلفين.',
        'Use at least 8 characters.': 'استخدم 8 حروف على الأقل.',
        'Enter their Gmail first.': 'اكتب جيميلهم الأول.',
        'Added. Now send them your vault code and they can join with that Gmail.':
            'اتضاف. ابعتلهم كود خزنتك ويدخلوا بالجيميل ده.',
        'Could not save that invite.': 'الإضافة متمش.',
        'Enter the vault code you were sent.': 'اكتب الكود اللي اتبعتلك.',
        'Could not join that vault.': 'الدخول للخزنة دي متمش.',

        /* the rest of the chrome */
        'Chat': 'كلام',
        'Cancel': 'إلغاء',
        'Done': 'تم',
        'Save': 'احفظ',
        'Close': 'اقفل'
    };

    /* Arabic inflects for the person speaking: a woman says "تعبانة" where a man says
       "تعبان". The room already knows which of the two is looking at the page (the
       👦/👧 toggle, kept in zekra_user_gender), so the same label gets the matching
       form. When the toggle has never been touched, the labels fall back to nouns,
       which belong to nobody and are wrong for nobody. */
    var AR_F = {
        'Hungry': 'جعانة',
        'Bored': 'زهقانة',
        'Busy': 'مشغولة',
        'Free': 'فاضية',
        'Tired': 'تعبانة'
    };
    /* "Missing You" is said *to* someone, so it follows the other person, not the speaker */
    var AR_TO_M = { 'Missing You': 'واحشني' };
    var AR_TO_F = { 'Missing You': 'واحشتني' };
    /* nobody's gender: nouns instead of adjectives */
    var AR_N = {
        'Missing You': 'واحشني',
        'Hungry': 'جوع',
        'Bored': 'زهق',
        'Busy': 'شغل',
        'Free': 'وقت فاضي',
        'Tired': 'تعب'
    };

    /* who is looking, and who they are looking at */
    function mine() {
        try {
            var g = localStorage.getItem('zekra_user_gender');
            return g === 'female' ? 'f' : (g === 'male' ? 'm' : null);
        } catch (e) { return null; }
    }
    function otherSide(g) { return g === 'f' ? 'm' : (g === 'm' ? 'f' : null); }

    function sayGendered(key, ctx) {
        if (key === 'Missing You') {
            if (ctx.addr === 'f') return AR_TO_F[key];
            if (ctx.addr === 'm') return AR_TO_M[key];
            return AR_N[key];
        }
        if (ctx.spk === 'f' && Object.prototype.hasOwnProperty.call(AR_F, key)) return AR_F[key];
        if (ctx.spk === 'm') return null;                 /* the main dictionary is the masculine form */
        if (ctx.spk === null && Object.prototype.hasOwnProperty.call(AR_N, key)) return AR_N[key];
        return null;
    }

    /* the few strings that carry a number the room fills in */
    var PATTERNS = [
        [/^(\d+)\s+of\s+(\d+)$/, '$1 من $2'],
        [/^(\d+)\s+days in\s+(\d+)d$/, '$1 يوم بعد $2 أيام'],
        [/^(\d+)m ago$/, 'من $1 دقايق'],
        [/^(\d+)h ago$/, 'من $1 ساعات'],
        [/^(.+)'s Vibe$/, 'حالة $1']
    ];

    var state = { lang: 'en' };
    var observer = null;

    function isAr() { return state.lang === 'ar'; }
    function squash(s) { return String(s).replace(/\s+/g, ' ').trim(); }

    /* A label like "Our Song \u{1F3B5}" keeps its emoji in English. In Arabic the emoji is
       dropped rather than re-attached: a phone that has no glyph for it would show an
       empty box in the middle of an Arabic line, and a box is worse than no emoji. */
    function keepTail(tail) {
        if (!tail) return '';
        return tail.replace(/[^\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E\u060C\u061B\u061F\u00B7]/g, '');
    }

    /* the emoji and punctuation the room hangs off a label, kept aside */
    function splitTail(s) {
        var m = /^(.*?)([^\p{L}\p{N}]+)$/u.exec(s);
        if (m && m[1]) return { core: m[1].trim(), tail: m[2] };
        return { core: s, tail: '' };
    }
    function splitHead(s) {
        var m = /^([^\p{L}\p{N}]+)(.*)$/u.exec(s);
        if (m && m[2]) return { head: m[1], core: m[2].trim() };
        return { head: '', core: s };
    }

    /* what this string says in the other language, or null to leave it alone */
    function other(s, ctx) {
        var key = squash(s);
        if (!key) return null;
        if (!isAr()) return null;                     /* English is the source text */

        var g = sayGendered(key, ctx || {});
        if (g !== null) return g;

        if (Object.prototype.hasOwnProperty.call(AR, key)) return AR[key];

        /* the emoji and punctuation the room hangs off a label stay as they are */
        var t = splitTail(key), core = t.core, tail = t.tail;

        var gc = sayGendered(core, ctx || {});
        if (gc !== null) return gc + keepTail(tail);

        if (Object.prototype.hasOwnProperty.call(AR, core)) return AR[core] + keepTail(tail);

        var h = splitHead(core);
        if (h.core !== core && Object.prototype.hasOwnProperty.call(AR, h.core)) {
            return h.head + AR[h.core] + keepTail(tail);
        }

        /* a sentence the room built around a label: "<name> hasn't written their
           story yet". Longest key wins. */
        var best = null;
        for (var k in AR) {
            if (!Object.prototype.hasOwnProperty.call(AR, k)) continue;
            if (k.length < 4 || core.length <= k.length) continue;
            if (core.slice(-k.length - 1) === ' ' + k || core.slice(0, k.length + 1) === k + ' ') {
                if (!best || k.length > best.length) best = k;
            }
        }
        if (best) {
            var out = core.slice(-best.length) === best
                ? core.slice(0, core.length - best.length) + AR[best]
                : AR[best] + core.slice(best.length);
            return out + keepTail(tail);
        }

        for (var i = 0; i < PATTERNS.length; i++) {
            if (PATTERNS[i][0].test(core)) return core.replace(PATTERNS[i][0], PATTERNS[i][1]) + keepTail(tail);
        }
        return null;
    }

    /* Which of the two people a line belongs to. The room marks the two places
       where it matters: the buttons I tap are mine, the card that shows their mood
       is theirs. Everything else is the person reading. */
    function contextFor(el) {
        var me = mine();
        var them = otherSide(me);
        var spk = me;
        try {
            if (el && el.closest) {
                if (el.closest('[data-zk-spk="partner"]')) spk = them;
                else if (el.closest('[data-zk-spk="mine"]')) spk = me;
            }
        } catch (e) { }
        return { spk: spk, addr: otherSide(spk) };
    }

    function translateText(node) {
        if (!node) return;
        /* the console is English on purpose, and a word-by-word pass over it made
           "Create their vault" into "حساب جديد their vault" */
        if (node.parentElement && node.parentElement.closest && node.parentElement.closest('#master-hq-admin')) return;
        if (!isAr()) {                                 /* put the English back */
            if (node.__zkEn !== undefined) {
                node.nodeValue = node.__zkEn;
                delete node.__zkEn;
            }
            return;
        }
        var raw = node.nodeValue;
        if (!raw) return;
        if (!/[A-Za-z]/.test(raw)) return;
        var out = other(raw, contextFor(node.parentElement));
        if (out === null) return;
        if (node.__zkEn === undefined) node.__zkEn = raw;
        node.nodeValue = out;
    }

    function translateAttrs(el) {
        ['placeholder', 'title', 'aria-label', 'alt'].forEach(function (attr) {
            var v = el.getAttribute && el.getAttribute(attr);
            if (!v) return;
            if (!isAr()) {
                if (el.__zkAttr && el.__zkAttr[attr] !== undefined) {
                    el.setAttribute(attr, el.__zkAttr[attr]);
                    delete el.__zkAttr[attr];
                }
                return;
            }
            var out = other(v, contextFor(el));
            if (out === null) return;
            if (!el.__zkAttr) el.__zkAttr = {};
            if (el.__zkAttr[attr] === undefined) el.__zkAttr[attr] = v;
            el.setAttribute(attr, out);
        });
    }

    /* His words are not the site's words. Names, the story heading and the story
       itself, the daily message, the memory cards, the quotes and the notes are
       written by the couple; the walker never touches them, whatever they say. */
    var HIS = '[contenteditable="true"], .master-editable, #ui-n, #ui-story-text, #ui-dm, ' +
              '#sec-qts, .scard-inner, #note-display-text, #plans-list-container, #msg-name, .zk-note-text, ' +
              /* the console is the master's own tool and stays in English: a word-by-word
                 pass over it turned "Create their vault" into "حساب جديد their vault" */ +
              '#master-hq-admin';

    function his(el) {
        try { return !!(el && el.closest && el.closest(HIS)); } catch (e) { return false; }
    }

    function walk(root) {
        if (!root) return;
        if (root.nodeType === 1 && his(root)) return;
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
        html.setAttribute('lang', isAr() ? 'ar' : 'en');
        html.setAttribute('dir', isAr() ? 'rtl' : 'ltr');
        document.body && document.body.classList.toggle('zk-ar', isAr());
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
            if (!isAr()) return s;
            var out = other(s);
            return out === null ? s : out;
        },
        apply: function (root) { walk(root || document.body); },
        keys: function () { return Object.keys(AR); }
    };

    window.ZK_I18N = ZK;
})();
