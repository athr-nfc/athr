/* ==========================================================================
   Athar - the room behind the sheet, in the reader's language

   The settings sheet and the Together block have their own dictionaries. This
   is the room's own chrome: the cover's labels, the section titles, the card
   headings and the buttons a couple presses. Same shape as the others - exact
   strings replaced in place, text nodes, placeholders and titles, nothing
   translated on the fly.

   What the couple wrote is never in this dictionary, so it is never touched:
   their names, their story, their memories, their words on a card. A string
   that is not here stays as it is, so a missed label reads as English rather
   than as a blank.
   ========================================================================== */
(function () {
    'use strict';

    var AR = {
        /* the cover and the sections */
        'Our Song 🎵': 'أغنيتنا 🎵',
        'Our Moments 📸': 'لحظاتنا 📸',
        'Daily Msg & Days ⏳': 'رسالة اليوم والأيام ⏳',
        'What We Feel 💬': 'اللي بنحسه 💬',
        'Heartbeats in Sync 💫': 'نبضنا سوا 💫',
        'Our Love Letters 💌': 'جوابات حبنا 💌',
        'Our Next Memory ✨': 'ذكرانا الجاية ✨',
        'Our First Date 💕': 'أول يوم 💕',

        /* the song */
        'This is where your song goes - the one that is yours.': 'هنا بتبقى أغنيتكم، اللي بتاعتكم انتوا.',
        'Add our song': 'ضيفوا أغنيتكم',
        'Memory Song': 'أغنية الذكرى',
        'Artist Name': 'اسم الفنان',
        'Save on Spotify': 'افتحها على سبوتيفاي',

        /* the moments */
        'Our Favorite Moments': 'لحظاتنا الحلوة',
        'Our first day': 'أول يوم',
        'Memory Details': 'تفاصيل الذكرى',
        'Tap card to flip back': 'دوس على الكارت تقلبه تاني',

        /* the day */
        'Daily Msg': 'رسالة اليوم',
        'Days Together': 'أيام سوا',
        'Our Words': 'كلامنا',
        'Live Vibe': 'إحساس اللحظة',
        "Partner's Vibe": 'إحساس شريكك',
        'Waiting for update': 'مستنيين تحديث',
        'Right now I feel': 'دلوقتي حاسس إني',
        'Custom Vibe': 'إحساس من عندك',
        'Our Memories': 'ذكرياتنا',

        /* the feelings */
        'Missing You': 'واحشني',
        'Hungry': 'جعان',
        'Bored': 'زهقان',
        'Busy': 'مشغول',
        'Free': 'فاضي',
        'Tired': 'تعبان',
        'Just now': 'دلوقتي',
        /* the same labels without their emoji, and the last few the room shows */
        'Our Song': 'أغنيتنا',
        'Our Moments': 'لحظاتنا',
        'Our Love Letters': 'جوابات حبنا',
        'Our Next Memory': 'ذكرانا الجاية',
        'Our First Date': 'أول يوم',
        'Daily Msg & Days': 'رسالة اليوم والأيام',
        'What We Feel': 'اللي بنحسه',
        'Heartbeats in Sync': 'نبضنا سوا',
        'Bucket List': 'قائمة الأمنيات',
        'All': 'الكل',
        'Our Story': 'قصتنا',
        'Shared plans and little moments ahead.': 'خطط سوا ولحظات صغيرة جاية.',
        'No plans added yet.': 'لسه مفيش خطط.',
        'Swipe': 'اسحب',
        'Photos': 'صور',
        'Tap to flip': 'دوس تقلب',
        'Tap to flip.': 'دوس تقلب.',
        'Swipe ⇄ Photos · Tap to flip': 'اسحب ⇄ صور · دوس تقلب',
        'Swipe ⇄ Photos · Tap to flip.': 'اسحب ⇄ صور · دوس تقلب.'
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

    function arPattern(text) {
        var t = String(text || '').replace(/\s+/g, ' ').trim();
        var m;
        if ((m = t.match(/^(\d+) of (\d+)$/))) return m[1] + ' من ' + m[2];
        if ((m = t.match(/^(\d+) days in (\d+)d$/))) return m[1] + ' يوم في ' + m[2] + ' يوم';
        return null;
    }

    /* never these: the cover's own title and lockup, the story, the panel and
       the sheet, the preview label, and anything a couple typed */
    function skip(el) {
        if (!el) return true;
        if (el.closest && el.closest('#zk-corner-modal, #admin-panel, #zk-branch-popover, #zk-preview-label, #master-hq-admin')) return true;
        if (el.closest && el.closest('#ui-n, #ui-story-text, .zk-story, .zk-moment-title, .chat-container, #chat-messages')) return true;
        return false;
    }

    function mark(el) {
        try { el.setAttribute('dir', 'auto'); } catch (e) { }
    }

    function walkText(root) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var node, changed = 0;
        while ((node = walker.nextNode())) {
            var parent = node.parentElement;
            if (!parent || skip(parent)) continue;
            if (/^(INPUT|TEXTAREA|SCRIPT|STYLE)$/.test(parent.tagName)) continue;
            var value = ar(node.nodeValue);
            if (value === null) {
                var patterned = arPattern(node.nodeValue);
                if (patterned === null) continue;
                if (node.__zkEn === undefined) node.__zkEn = node.nodeValue;
                var lead0 = /^\s/.test(node.nodeValue) ? ' ' : '';
                node.nodeValue = lead0 + patterned;
                mark(parent);
                changed++;
                continue;
            }
            var keep = /^\s/.test(node.nodeValue) ? ' ' : '';
            if (node.__zkEn === undefined) node.__zkEn = node.nodeValue;
            node.nodeValue = keep + value;
            mark(parent);
            changed++;
        }
        return changed;
    }

    function walkAttrs(root) {
        var changed = 0;
        Array.prototype.forEach.call(root.querySelectorAll('[placeholder],[title],[aria-label]'), function (el) {
            if (skip(el)) return;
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

    function restoreText(root) {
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

    function rootEl() { return document.getElementById('app-v') || document.body; }

    /* The cover's lockup is the Arabic mark and the Latin words side by side.
       In an Arabic room that reads as one word said twice in two scripts, so
       Arabic mode keeps بيننا and drops the Latin half and its dot. English mode
       is untouched: the mark is the brand and it stays as it is there. */
    function setLockup(ar) {
        var id = 'zk-lockup-lang';
        var el = document.getElementById(id);
        if (ar && !el) {
            el = document.createElement('style');
            el.id = id;
            el.textContent = '#zk-couple-eyebrow .zk-cs-en, #zk-couple-eyebrow .zk-cs-dot { display: none !important; }';
            (document.head || document.documentElement).appendChild(el);
        } else if (!ar && el) {
            el.parentNode.removeChild(el);
        }
    }

    /* The cover's subtitle is a couple-written line, so it is never translated -
       except the default the room shows before they write their own. Only that
       exact default moves; anything they typed is left alone. */
    var COVER_DEFAULT = ['Our Story', 'Our story'];
    var COVER_AR = '\u0642\u0635\u062a\u0646\u0627';

    function setCoverSub(isAr) {
        var el = document.getElementById('ui-story-text');
        if (!el) return;
        var now = String(el.textContent || '').replace(/\s+/g, ' ').trim();
        if (isAr) {
            if (now === COVER_AR) return;
            if (COVER_DEFAULT.indexOf(now) === -1) { el.removeAttribute('data-zk-en-sub'); return; }
            if (!el.hasAttribute('data-zk-en-sub')) el.setAttribute('data-zk-en-sub', el.textContent);
            el.textContent = COVER_AR;
        } else {
            var en = el.getAttribute('data-zk-en-sub');
            if (en === null) return;
            el.textContent = en;
            el.removeAttribute('data-zk-en-sub');
        }
    }

    function translateNow() {
        var root = rootEl();
        if (!root) return 0;
        if (lang() !== 'ar') { setLockup(false); setCoverSub(false); return restoreText(root); }
        setLockup(true);
        setCoverSub(true);
        return walkText(root) + walkAttrs(root);
    }

    var scheduled = false;
    function schedule() {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () { scheduled = false; translateNow(); }, 60);
    }

    window.zkRoomArabic = translateNow;

    function hook() {
        var root = rootEl();
        if (!root) return;
        try { new MutationObserver(schedule).observe(root, { childList: true, subtree: true }); } catch (e) { }
        schedule();
    }

    window.addEventListener('athar:lang', function () { setTimeout(schedule, 20); });
    window.addEventListener('athar:names', function () { setTimeout(schedule, 20); });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
    else hook();
})();
