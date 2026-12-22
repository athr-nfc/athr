/* ==========================================================================
   Athar - the Together block in the reader's language

   The block is written in English and its questions carry an Arabic and an
   English line each. The chrome around them - card headings, slot labels,
   buttons, notes, the bank form - had no Arabic at all, so the language switch
   moved the questions and left the frame English.

   This file is the block's dictionary, in the same shape as the settings
   panel's: exact strings are replaced in place, text nodes, placeholders and
   the labels the round builds while it runs. A string that is not here is left
   as it is, so a missed label shows up as English rather than as a blank.

   The language is the room's own choice (the same key the settings panel
   reads). Arabic translates; English is the source and needs nothing, and the
   block re-renders from scratch when the switch moves back.
   ========================================================================== */
(function () {
    'use strict';

    var AR = {
        /* today card */
        'Today': 'النهاردة',
        'Five for today': 'خمسة للنهاردة',
        'Main challenge': 'التحدي الأساسي',
        'Quick game': 'لعبة سريعة',
        'Daily question': 'سؤال النهاردة',
        'Surprise': 'مفاجأة',
        'Bonus': 'بونس',
        'One thing to make today': 'حاجة تعملها النهاردة',
        'Who knows who, one round': 'مين يعرف مين، دور واحد',
        'Each of you answers alone': 'كل واحد يجاوب لوحده',
        'One extra, not from the five': 'حاجة زيادة، مش من الخمسة',
        'If you still have a minute': 'لو لسه عندك دقيقة',
        "Today's round": 'دور النهاردة',
        'Open the round': 'افتح الدور',
        'Surprise me': 'فاجئني',

        /* the round */
        'Quick game · one round': 'لعبة سريعة · دور واحد',
        'Who knows who': 'مين يعرف مين',
        "The round opens with today's question.": 'الدور بيفتح بسؤال النهاردة.',
        'No point this round': 'مفيش نقطة الدور ده',
        'The guess and the answer are not the same, so nobody takes a point today.':
            'التخمين والإجابة مش زي بعض، فمحدش خد نقطة النهاردة.',
        'Both answers are sealed. Opening them now.': 'الإجابتين اتقفلوا. بنفتحهم دلوقتي.',
        'Guess sealed': 'التخمين اتقفل',
        'Your true answer': 'إجابتك الصح',
        'Your guess': 'تخمينك',
        'Seal it': 'اقفله',
        'Waiting': 'مستني',
        'Sealed means nobody reads it until both of you have written yours.':
            'مقفول يعني محدش بيقراه غير لما انتوا الاتنين تكتبوا.',

        /* the bank */
        'The bank': 'البنك',
        'Written by hand, not by a model. Each vault gets its own order, and nothing repeats until the bank is empty.':
            'مكتوب بالإيد، مش من موديل. كل أوضة ليها ترتيبها، ومفيش حاجة بتتكرر غير لما البنك يخلص.',
        'Photo': 'صورة',
        'Writing': 'كتابة',
        'Guessing': 'تخمين',
        'Memory': 'ذكرى',
        'Song': 'أغنية',
        'Creative': 'إبداع',
        'Question': 'سؤال',
        'Same question in English (optional)': 'نفس السؤال بالإنجليزي (اختياري)',
        'Add to the bank': 'ضيفه للبنك',
        'Rounds so far': 'الدوارات اللي فاتت',
        'Sign in to the vault to open today.': 'ادخل الأوضة عشان تفتح النهاردة.',

        /* the sheet that holds the block: its title and its tabs, which are
           on screen with the block and would otherwise stay English above
           Arabic cards */
        'Between us': 'اللي بينا',
        'Plant': 'النبتة',
        'Little Moments': 'لحظات صغيرة',
        'Together': 'سوا',
        'Our rose': 'وردتنا',

        /* the plant tab, the day's five check-ins, and the little-moments
           board: the three other faces of the same sheet */
        'Evening': 'مسا',
        'Sweet notes': 'كلام حلو',
        'To talk about': 'نتكلم فيه',
        'Letters for a moment': 'جوابات للحظة',
        'Say hello': 'قول أهلاً',
        'Style Room': 'شكل الأوضة',
        'Tuck': 'رتّب',
        'Calm Touches': 'لمسات هادية',
        'rose': 'وردة',
        'Done': 'تم',
        'Calm · soaking in warm light': 'هادي · بياخد شمس دافية',
        'Pot Shade': 'لون الأصيص',
        'Blush': 'بمبي',
        'Linen': 'كتان',
        'Sage': 'مريمي',
        'Terracotta': 'طيني',
        'Lavender': 'لافندر',
        'Little Accent': 'لمسة صغيرة',
        'Simple': 'بسيط',
        'Dewdrop': 'قطرة ندى',
        'Butterfly': 'فراشة',
        'Ribbon': 'شريطة',
        'Stardust': 'غبار نجوم',
        'Petal': 'ورقة ورد',
        'Warm Mug': 'كوباية دافية',
        'Atmosphere': 'الجو',
        'Calm': 'هادي',
        'Breezy': 'هوا',
        'Sleepy': 'نعسان',
        'Warm': 'دافي',
        'Five small check-ins that reset softly each morning.': 'خمس حاجات صغيرة بتبدأ من جديد كل صباح.',
        'Question of the day': 'سؤال النهاردة',
        'One question a day. Each of you answers alone.': 'سؤال كل يوم. كل واحد يجاوب لوحده.',
        'Open to both': 'مفتوح للاتنين',
        'Renews daily': 'بيتجدد كل يوم',
        'Save answer': 'احفظ الإجابة',
        'Your answer': 'إجابتك',
        "Answer first, then you both see each other's.": 'جاوب الأول، وبعدين تشوفوا إجابات بعض.',
        "Today's Frame": 'صورة النهاردة',
        'One quiet snapshot from your day.': 'لقطة هادية من يومك.',
        'Open for a photo': 'افتح لصورة',
        'Add a Photo': 'ضيف صورة',
        'Sticky Note': 'ورقة لاصقة',
        'Pin a sweet line on the board.': 'علّق سطر حلو على اللوحة.',
        'Blank corkboard': 'لوحة فاضية',
        'Pin': 'علّق',
        'Desk Doodle': 'رسمة المكتب',
        'A tiny heart, mug, or scribble.': 'قلب صغير، أو كوباية، أو شخبطة.',
        'Fresh paper': 'ورقة جديدة',
        'Clear': 'امسح',
        'Save': 'احفظ',
        'Voice Hello': 'سلام بالصوت',
        'A short greeting that refreshes daily.': 'سلام قصير بيتجدد كل يوم.',
        'Quiet so far': 'ساكت لحد دلوقتي',
        'Record': 'سجّل',
        'Try Hello': 'اسمع السلام',
        'Save Clip': 'احفظ المقطع',
        'Earlier days': 'أيام فاتت',
        'Share a sweet moment, or let them know gently if something felt heavy.':
            'شارك لحظة حلوة، أو قول براحة لو حاجة تقلت.',
        'Only the two of you can see this.': 'انتوا الاتنين بس اللي بتشوفوا ده.',
        'Send': 'ابعت',
        'All': 'الكل',
        'For': 'لـ',
        'Light grows the plant: +3 per task you tick · +5 for a day you show up · +1 for opening the room · nothing for touching it':
            'النور بينمّي النبتة: +3 لكل حاجة تخلصها · +5 لليوم اللي تبان فيه · +1 لفتح الأوضة · ومفيش حاجة للمس',

        /* the plant, when it is drawn as plain text */
        'Nobody has started today. The first one to begin, I will bloom for them.':
            'لسه محدش بدأ النهاردة. أول واحد يبدأ، هبزهر له.'
    };

    function lang() {
        try { if (window.ZK_I18N && window.ZK_I18N.lang) return window.ZK_I18N.lang; } catch (e) { }
        try { return localStorage.getItem('zk_room_lang') === 'en' ? 'en' : 'ar'; } catch (e) { return 'ar'; }
    }

    function ar(text) {
        if (!text) return null;
        var key = String(text).replace(/\s+/g, ' ').trim();
        return Object.prototype.hasOwnProperty.call(AR, key) ? AR[key] : null;
    }

    /* The lines that carry a name or a number never match a whole string, so
       they are matched by shape and the Arabic keeps the name and the number. */
    function arPattern(text) {
        var t = String(text || '').replace(/\s+/g, ' ').trim();
        var m;
        if ((m = t.match(/^(\d+) of (\d+) done$/))) return m[1] + ' من ' + m[2] + ' خلصوا';
        if ((m = t.match(/^(\d+) of (\d+) used · this vault has its own order · nothing repeats until the bank is empty$/)))
            return m[1] + ' من ' + m[2] + ' اتستخدموا · الأوضة دي ليها ترتيبها · مفيش حاجة بتتكرر غير لما البنك يخلص';
        if ((m = t.match(/^(\d+) questions · 7 types$/))) return m[1] + ' سؤال · 7 أنواع';
        if ((m = t.match(/^About (.+)$/))) return 'عن ' + m[1];
        if ((m = t.match(/^Points · (.+?) (\d+) · (.+?) (\d+)$/))) return 'النقط · ' + m[1] + ' ' + m[2] + ' · ' + m[3] + ' ' + m[4];
        if ((m = t.match(/^Your guess about (.+)$/))) return 'تخمينك عن ' + m[1];
        if ((m = t.match(/^Guess written by (.+)$/))) return 'تخمين من ' + m[1];
        if ((m = t.match(/^True answer from (.+)$/))) return 'الإجابة الصح من ' + m[1];
        if ((m = t.match(/^The point goes to (.+)$/))) return 'النقطة لـ ' + m[1];
        if ((m = t.match(/^(.+?) guessed exactly what (.+?) answered, so the point is theirs\.$/)))
            return m[1] + ' خمّن بالظبط اللي ' + m[2] + ' جاوبه، فالنقطة ليه.';
        if ((m = t.match(/^(.+?) writes a guess about (.+?), and (.+?) writes the true answer\. Neither of you sees the other's words until both are sealed\.$/)))
            return m[1] + ' بيكتب تخمين عن ' + m[2] + '، و' + m[3] + ' بيكتب الإجابة الصح. محدش فيكوا بيشوف كلام التاني غير لما الاتنين يقفلوا.';
        if ((m = t.match(/^Waiting for (.+?) to write a guess\. Your box opens here the moment it is sealed\.$/)))
            return 'مستنيين ' + m[1] + ' يكتب تخمين. مكانك بيتفتح هنا أول ما يتقفل.';
        if ((m = t.match(/^Your guess stays hidden from (.+?) until (.+?) writes the true answer\. Hand the phone over\.$/)))
            return 'تخمينك مخفي عن ' + m[1] + ' لحد ما ' + m[2] + ' يكتب الإجابة الصح. ادي التليفون للي جنبك.';
        if ((m = t.match(/^(.+?) sealed a guess\. Write your true answer without seeing it\.$/)))
            return m[1] + ' قفل تخمين. اكتب إجابتك الصح من غير ما تشوفه.';
        if ((m = t.match(/^Could not reach the vault: (.+)$/))) return 'مش قادر أوصل للأوضة: ' + m[1];
        if ((m = t.match(/^(\d+) leaves$/))) return m[1] + ' ورقة';
        if ((m = t.match(/^(\d+) blooms$/))) return m[1] + ' زهرة';
        if ((m = t.match(/^(\d+) light$/))) return m[1] + ' نور';
        if ((m = t.match(/^(\d+) more light to (.+)\.$/))) return 'ناقص ' + m[1] + ' نور وتوصل لـ ' + m[2] + '.';
        if ((m = t.match(/^Stage (\d+) of (\d+) · (.+)$/))) return 'مرحلة ' + m[1] + ' من ' + m[2] + ' · ' + m[3];
        if ((m = t.match(/^Recording (\d+:\d+)$/))) return 'بنسجل ' + m[1];
        if ((m = t.match(/^from (.+)$/))) return 'من ' + m[1];
        return null;
    }

    function mark(el) {
        try { el.setAttribute('dir', 'auto'); } catch (e) { }
    }

    function walkText(root) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var node, changed = 0;
        while ((node = walker.nextNode())) {
            var parent = node.parentElement;
            if (parent && /^(INPUT|TEXTAREA|SCRIPT|STYLE)$/.test(parent.tagName)) continue;
            var value = ar(node.nodeValue);
            if (value === null) {
                var patterned = arPattern(node.nodeValue);
                if (patterned === null) continue;
                if (node.__zkEn === undefined) node.__zkEn = node.nodeValue;
                var lead = /^\s/.test(node.nodeValue) ? ' ' : '';
                node.nodeValue = lead + patterned;
                mark(parent || root);
                changed++;
                continue;
            }
            var keep = /^\s/.test(node.nodeValue) ? ' ' : '';
            if (node.__zkEn === undefined) node.__zkEn = node.nodeValue;
            node.nodeValue = keep + value;
            mark(parent || root);
            changed++;
        }
        return changed;
    }

    /* The sheet's header and tabs are fixed markup, not redrawn by the block, so
       the Arabic written into them has to be taken back out when the switch
       moves the other way - otherwise the page is Arabic above English. Every
       replaced node keeps the text it had, and this puts it back. */
    function restoreText(root) {
        if (!root) return 0;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var node, changed = 0;
        while ((node = walker.nextNode())) {
            if (node.__zkEn === undefined) continue;
            if (node.nodeValue !== node.__zkEn) { node.nodeValue = node.__zkEn; changed++; }
        }
        Array.prototype.forEach.call(root.querySelectorAll('[data-zk-en-placeholder],[data-zk-en-title],[data-zk-en-aria-label]'), function (el) {
            if (el.hasAttribute('data-zk-en-placeholder')) { el.setAttribute('placeholder', el.getAttribute('data-zk-en-placeholder')); el.removeAttribute('data-zk-en-placeholder'); changed++; }
            if (el.hasAttribute('data-zk-en-title')) { el.setAttribute('title', el.getAttribute('data-zk-en-title')); el.removeAttribute('data-zk-en-title'); changed++; }
            if (el.hasAttribute('data-zk-en-aria-label')) { el.setAttribute('aria-label', el.getAttribute('data-zk-en-aria-label')); el.removeAttribute('data-zk-en-aria-label'); changed++; }
        });
        return changed;
    }

    function walkAttrs(root) {
        var changed = 0;
        var els = root.querySelectorAll('[placeholder],[title],[aria-label]');
        Array.prototype.forEach.call(els, function (el) {
            ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
                var value = ar(el.getAttribute(attr));
                if (value === null) return;
                var store = 'data-zk-en-' + attr;
                if (!el.hasAttribute(store)) el.setAttribute(store, el.getAttribute(attr));
                el.setAttribute(attr, value);
                changed++;
            });
        });
        return changed;
    }

    function target() {
        var panel = document.querySelector('[data-zk-panel="together"]');
        return panel || document.getElementById('tg-root');
    }

    /* the sheet's own header and tabs travel with the block */
    function chrome() {
        var modal = document.getElementById('zk-corner-modal');
        if (!modal) return null;
        var head = modal.querySelector('header');
        var tabs = modal.querySelector('nav.zk-modal-tabs');
        return { head: head, tabs: tabs, body: modal.querySelector('.zk-modal-body') };
    }

    function translateNow() {
        if (lang() !== 'ar') {
            var c0 = chrome();
            var back = 0;
            if (c0) {
                if (c0.head) back += restoreText(c0.head);
                if (c0.tabs) back += restoreText(c0.tabs);
                if (c0.body) back += restoreText(c0.body);
            }
            return back;
        }
        var n = 0;
        var root = target();
        if (root) n += walkText(root) + walkAttrs(root);
        var c = chrome();
        if (c) {
            if (c.head) n += walkText(c.head) + walkAttrs(c.head);
            if (c.tabs) n += walkText(c.tabs) + walkAttrs(c.tabs);
            if (c.body) n += walkText(c.body) + walkAttrs(c.body);
        }
        return n;
    }

    var scheduled = false;
    function schedule() {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () { scheduled = false; translateNow(); }, 40);
    }

    window.zkTogetherArabic = translateNow;

    function hook() {
        var root = target();
        if (!root) return;
        try {
            new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
        } catch (e) { }
        try {
            var modal = document.getElementById('zk-corner-modal');
            if (modal) new MutationObserver(schedule).observe(modal, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
        } catch (e) { }
        schedule();
    }

    /* the block re-renders on every vault change and on every switch */
    window.addEventListener('athar:lang', function () { setTimeout(schedule, 30); });
    window.addEventListener('athar:names', function () { setTimeout(schedule, 30); });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
    else hook();
})();
