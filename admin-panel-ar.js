/* ==========================================================================
   Athar - the admin panel in the reader's language

   The panel shipped in English on a site that opens in Arabic, and nothing
   translated it: window.ZK_I18N is referenced in a few places but is not
   defined anywhere in the repo, so zkApplyLang() stored a choice and changed
   nothing on screen.

   This file is the panel's own dictionary. It replaces the exact strings the
   panel is written with, in place, when the panel opens - text nodes,
   placeholders and the hover titles on the section tabs. A string that is not
   in the dictionary is left exactly as it is, so a missed label shows up as
   English rather than as a blank.

   The language comes from the same per-person key the language switch writes
   (zk_lang_<vault>_<side>). Nothing stored, or "ar", means Arabic: this site
   is Arabic first and he asked for the panel in Arabic. "en" keeps English.
   ========================================================================== */
(function () {
    'use strict';

    var AR = {
        /* the section-order list and the reset tab, which stayed English on an
           Arabic screen: the names are the room's own section titles, so they are
           replaced only here, in the panel, and the room is left alone */
        'Our Song 🎵': 'أغنيتنا 🎵',
        'Our Moments 📸': 'لحظاتنا 📸',
        'Daily Msg & Days ⏳': 'رسالة اليوم والأيام ⏳',
        'What We Feel 💬': 'اللي بنحسه 💬',
        'Heartbeats in Sync 💫': 'نبضنا سوا 💫',
        'Our Love Letters 💌': 'جوابات حبنا 💌',
        'Our Next Memory ✨': 'ذكرانا الجاية ✨',
        'Our First Date 💕': 'أول يوم 💕',
        'Save layout order': 'احفظ ترتيب الأقسام',
        'Reset': 'رجّع الافتراضي',
        'Re-Sync All Data to Cloud': 'زامن كل البيانات على السحابة',
        'Open master HQ': 'افتح لوحة الإدارة',
        'The two names at the top of the room.': 'الاسمين اللي فوق في أول الأوضة.',
        'is where the rose from your room stands in place of the &, because it is the one the two of you grow. Both of you see the choice.': 'هنا بتبقى الوردة اللي من أوضتكم بدل الـ &، لأنها اللي بتنموها سوا. انتوا الاتنين بتشوفوا الاختيار.',
        'Text style': 'شكل الخط',
        "These shape Arabic: Cairo · Changa · Tajawal · Alexandria · Almarai · Amiri · Aref Ruqaa · El Messiri · Lemonada · Marhey · Noto Kufi Arabic · Reem Kufi. The rest are Latin only, so Arabic text keeps its Arabic face.": "الخطوط دي فيها حروف عربي: Cairo · Changa · Tajawal · Alexandria · Almarai · Amiri · Aref Ruqaa · El Messiri · Lemonada · Marhey · Noto Kufi Arabic · Reem Kufi. الباقي لاتيني بس، فالكلام العربي هيفضل بشكله.",
        'Subtitle': 'سطر تحت',
        'Write a message for your partner to find later...': 'اكتب رسالة لشريكك يلاقيها بعدين...',

        /* head */
        'Admin settings': 'إعدادات الأدمن',
        'Master key': 'المفتاح الرئيسي',
        'Report a problem': 'قولنا على مشكلة',
        'Log out': 'خروج',
        'Show all': 'كل الحكاية',
        'Show less': 'أقل',
        'Close settings': 'إقفال الإعدادات',
        'Settings sections': 'أقسام الإعدادات',

        /* the section tabs */
        'Theme, story and type': 'الشكل والحكاية والخط',
        'Section order': 'ترتيب الأقسام',
        'Music': 'الأغنية',
        'Gallery': 'الصور',
        'Wallet cards': 'الكروت',
        'Background': 'الخلفية',
        'Moods': 'المزاج',
        'Dates': 'التواريخ',
        'Time capsule': 'كبسولة الزمن',
        'Profile': 'البروفايل',
        'Reset and sync': 'تصفير ومزامنة',

        /* tab 1 - branding */
        'Something wrong?': 'فيه حاجة غلط؟',
        'Tell us what happened. We read every one.': 'قولنا إيه اللي حصل. إحنا بنقرا كل واحد.',
        'What went wrong?': 'إيه اللي حصل؟',
        'Send': 'ابعت',
        'Theme': 'الشكل',
        'Our page': 'صفحتنا',
        'pink': 'بينك',
        'Paper': 'ورقة',
        'ink': 'حبر',
        'Night': 'ليل',
        'dark': 'غامق',
        'Clay': 'طيني',
        'olive': 'زيتوني',
        'Between us room': 'أوضة بيننا',
        'Pink': 'بينك',
        'default': 'الأساسي',
        'Cream': 'كريمي',
        'warm paper': 'ورق دافي',
        'How the two of you are shown': 'شكل الاتنين',
        'One line': 'سطر واحد',
        'editorial': 'تحريري',
        'The plate': 'الشريحة',
        'badge shape': 'شكل الشارة',
        'Plant between': 'النبتة في النص',
        'Floating': 'عايم',
        'Trigger Image': 'صورة الزرار',
        'Choose Trigger': 'اختار الزرار',
        'Image': 'صورة',
        'Your story': 'حكايتك',
        'Write your story...': 'اكتب حكايتك...',
        'Bold': 'عريض',
        'Italic': 'مايل',
        'Underline': 'تحته خط',
        'Page type': 'نوع الصفحة',
        'Name': 'الاسم',
        'Font': 'الخط',
        'Nunito (Default)': 'نونيتو (الأساسي)',
        /* the third font picker, the line under the names, has its own list and
           its own default. The room's own table never sees a select - it skips
           them on purpose - so the panel's dictionary is the only place this
           label can be turned. */
        /* a Latin name first and Arabic inside brackets mirrors the brackets in
           a right-to-left line, so the default is separated by the dot the rest
           of the panel uses instead of a bracket */
        'Dancing Script (Default)': 'Dancing Script · الأساسي',
        'Montserrat (ExtraBold)': 'مونتسيرات (عريض جداً)',
        'Changa (ExtraBold)': 'تشانجا (عريض جداً)',
        'Tajawal (Black)': 'تجوّل (أسود)',
        'Why You Mad Custom Font 🔒': 'خطك إنت 🔒',
        'Header': 'العنوان',
        'Font (Message)': 'خط الرسالة',
        'Photo Motion & Performance': 'حركة الصور والأداء',
        '⚡ Ultra-Fast 60-120 FPS': '⚡ سريع جداً 60-120 إطار',
        '🌸 Smooth & Floating': '🌸 ناعم وعايم',
        '🃏 Classic Tinder': '🃏 كلاسيك',
        '📱 Battery Saver': '📱 توفير البطارية',
        'Start Date / Days Together': 'تاريخ البداية / الأيام مع بعض',
        'Save date': 'احفظ التاريخ',
        'Save': 'احفظ',
        'branding': 'الهوية',

        /* section order */
        'Page Layout & Section Order': 'ترتيب الصفحة والأقسام',
        'The song and music player': 'الأغنية والمشغّل',
        'Photo and memory cards': 'الصور والذكريات',
        'The daily message and the day counter': 'رسالة اليوم والعدّاد',
        'Our words and feelings': 'كلامنا وإحساسنا',
        'Mood and live heartbeat': 'المزاج والقلب',
        'The love letters box': 'صندوق الرسايل',
        'Plans and wishes': 'الخطط والأمنيات',
        'The first date card': 'أول يوم',
        'Reset to Default': 'رجّع للأساسي',

        /* music */
        'Supported formats:': 'الصيغ المدعومة:',
        'Music URL': 'لينك الأغنية',
        'Spotify, YouTube, or .mp3 URL': 'لينك سبوتيفاي أو يوتيوب أو mp3',
        'Song': 'الأغنية',
        'Title': 'الاسم',
        'Artist': 'الفنان',
        'Style': 'الستايل',
        'Glass Clear': 'زجاج شفاف',
        'Vibrant Glow': 'لمعة قوية',
        'Deep Noir': 'أسود غامق',
        'Retro Frosted': 'قديم مطفي',
        'Now Playing': 'شكل المشغّل',
        'Lyrics': 'الكلمات',
        'Paste lyrics here if auto-fetch fails...': 'الصق الكلمات هنا لو مجابتش لوحدها...',
        '& fetch music': 'وهات الأغنية',

        /* gallery */
        'Upload New Memory': 'ارفع ذكرى جديدة',
        'Click to Choose Media': 'اختار صورة أو فيديو',
        'Memory Caption / Note': 'تعليق على الذكرى',
        'Add a short note...': 'اكتب سطر صغير...',
        'Place (Optional)': 'المكان (اختياري)',
        'Date (Optional)': 'التاريخ (اختياري)',
        'e.g. Zamalek': 'مثلاً الزمالك',
        'Upload to Vault': 'ارفع للخزنة',

        /* identity */
        'Identity & Experience': 'الهوية والتجربة',
        'Account Security Management': 'أمان الحساب',
        'Your Public Display Name': 'اسمك اللي بيظهر',
        'Enter Name...': 'اكتب الاسم...',
        'Your Secure Password': 'الباسورد',
        'Enter Password...': 'اكتب الباسورد...',
        'Update my profile': 'حدّث البروفايل',
        'Leaving?': 'خروج من الجهاز؟',
        'Signing out closes this vault on this device. Your name and password bring it back, and nothing in it is lost.': 'لو خرجت، الخزنة دي هتقفل على الجهاز ده. الاسم والباسورد هيرجعوها، ومفيش حاجة فيها بتضيع.',
        'Card Background': 'خلفية الكارت',
        /* what was left in English after the first pass */
        'Floating Trigger Image': 'صورة الزرار العايم',
        'Choose Trigger Image': 'اختار صورة الزرار',
        "Only you can write this. My Love has their own story: it shows on the page, and you cannot edit it.": 'ده ليك إنت لوحدك. حكاية الطرف التاني ليه لوحده: بتظهر على الصفحة ومش تقدر تعدّلها.',
        "Only you can write this. Your partner has their own story: it shows on the page, and you cannot edit it.": 'ده ليك إنت لوحدك. حكاية الطرف التاني ليه لوحده: بتظهر على الصفحة ومش تقدر تعدّلها.',
        'Name Font': 'خط الاسم',
        'Header Font (Message)': 'خط العنوان (الرسالة)',
        'Save branding': 'احفظ الهوية',
        '• Spotify share or embed URL': '• لينك سبوتيفاي (شير أو إمبيد)',
        '• YouTube video URL': '• لينك فيديو يوتيوب',
        '• Direct MP3 / audio file URL': '• لينك ملف mp3 أو صوت',
        'Paste any of the above and press Save.': 'الصق واحد من اللي فوق واضغط احفظ.',
        'Audio / Music URL': 'لينك الأغنية',
        'Song Title': 'اسم الأغنية',
        'Artist Name': 'اسم الفنان',
        'Player style': 'ستايل المشغّل',
        'Lyrics (Manual Fallback)': 'الكلمات (لو مجابتش لوحدها)',
        'Save & fetch music': 'احفظ وهات الأغنية',
        'Card 1': 'كارت ١',
        'Card 2': 'كارت ٢',
        'Upload Card 1 Bg': 'ارفع خلفية كارت ١',
        'Upload Card 2 Bg': 'ارفع خلفية كارت ٢',
        'Wallet Font': 'خط الكروت',
        'Save wallet cards': 'احفظ الكروت',
        'Choose Wallpaper': 'اختار الخلفية',
        'Upload New Background': 'ارفع خلفية جديدة',
        'Blur the wallpaper': 'بلور الخلفية',
        'Softens the photo behind the room': 'بينعّم الصورة اللي ورا الأوضة',
        'Frosted box behind the text': 'بوكس مطفي ورا الكلام',
        'Off puts the text straight on the photo': 'لو مقفول، الكلام بيقعد على الصورة على طول',
        'Blur strength': 'قوة البلور',
        'Dim the background': 'غمّق الخلفية',
        'Darkens the photo so the text reads (blur is its own switch above)': 'بيغمّق الصورة عشان الكلام يتقرا (البلور ليه مفتاح لوحده فوق)',
        'Pixel Hearts Background': 'خلفية قلوب بكسل',
        'Sparse Minecraft-style pink hearts pattern': 'قلوب بينك متباعدة بشكل ماين كرافت',
        'Save Design': 'احفظ التصميم',
        'Emergency "Why Mad" Image': 'صورة "زعلان ليه"',
        'Choose Mood Image': 'اختار صورة المزاج',
        'Reasons (One per line)': 'الأسباب (كل سبب في سطر)',
        'Mood Font': 'خط المزاج',
        'Save mood settings': 'احفظ إعدادات المزاج',
        'Gift Unlock Date': 'تاريخ فتح الهدية',
        'Save Date': 'احفظ التاريخ',
        'Targeted Time Capsule': 'كبسولة زمن لشخص معين',
        'Seal and send': 'اقفل وابعت',
        'Clears the copy of this page kept in this browser and reloads it from your vault. Nothing in the vault is deleted.': 'بيمسح النسخة المحفوظة من الصفحة في المتصفح ده وبيعيد تحميلها من الخزنة. مفيش حاجة في الخزنة بتتمسح.',
        'Reload from the vault': 'حمّل تاني من الخزنة',
        'Trigger Firework Override': 'تشغيل الفايرورك يدوي',
        'Master Admin Restricted': 'مقفول للأدمن بس',
        'The room keeps its own palette. Pink is what it has always been; Cream is the same room on warm paper. Both of you see the choice.': 'الأوضة بتحتفظ بألوانها. البينك هو اللي كانت عليه دايمًا؛ الكريمي نفس الأوضة على ورق دافي. الاتنين بيشوفوا الاختيار.'
    };

    function storedLang() {
        try {
            var id = window.currentUser || 'vault';
            var side = window.currentSide || 'A';
            var v = localStorage.getItem('zk_lang_' + id + '_' + side);
            if (v) return v;
            return localStorage.getItem('zk_lang_' + id + '_A') || '';
        } catch (e) { return ''; }
    }
    /* The panel follows the site. An explicit choice for this person and side
       wins; with nothing stored, the page's own language decides - and the page
       is English unless it says otherwise, because that is what the site is. */
    function siteLang() {
        try {
            var l = String(document.documentElement.getAttribute('data-zk-lang') || '').toLowerCase();
            if (l) return l.indexOf('ar') === 0 ? 'ar' : 'en';
        } catch (e) { }
        return 'en';
    }
    function wantsArabic() {
        var stored = storedLang();
        if (stored === 'ar' || stored === 'en') return stored === 'ar';
        return siteLang() === 'ar';
    }

    function ar(text) {
        if (!text) return null;
        var key = String(text).replace(/\s+/g, ' ').trim();
        return Object.prototype.hasOwnProperty.call(AR, key) ? AR[key] : null;
    }

    /* Two labels carry a name or a number inside them, so they never match a
       whole string: the note about the other side's story, and the day counter.
       Both are matched by shape, and the Arabic keeps the name and the number. */
    function arPattern(text) {
        var t = String(text || '');
        var m = t.match(/^Only you can write this\. (.+?) has their own story: it shows on the page, and you cannot edit it\.$/);
        if (m) return 'إنت بس اللي تقدر تكتب ده. حكاية ' + m[1] + ' لوحدها: بتظهر على الصفحة، ومش هتقدر تعدّلها.';
        m = t.match(/^❤️\s*(\d+)\s*Days$/);
        if (m) return '❤️ ' + m[1] + ' يوم';
        return null;
    }

    function markArabic(el) {
        try { el.setAttribute('dir', 'auto'); } catch (e) { }
    }

    /* text nodes: only the ones whose whole trimmed text is a known label, so a
       sentence with a name or a number in it is never half-replaced */
    function walkText(root) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var node, changed = 0;
        while ((node = walker.nextNode())) {
            var value = ar(node.nodeValue);
            if (value === null) {
                var trimmed = String(node.nodeValue || '').replace(/\s+/g, ' ').trim();
                var patterned = arPattern(trimmed);
                if (patterned === null) continue;
                var lead = /^\s/.test(node.nodeValue) ? ' ' : '';
                node.nodeValue = lead + patterned;
                markArabic(node.parentElement || root);
                changed++;
                continue;
            }
            var keep = /^\s/.test(node.nodeValue) ? ' ' : '';
            node.nodeValue = keep + value;
            markArabic(node.parentElement || root);
            changed++;
        }
        return changed;
    }

    function walkAttrs(root) {
        var changed = 0;
        var els = root.querySelectorAll('[placeholder],[title],[aria-label]');
        Array.prototype.forEach.call(els, function (el) {
            ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
                var value = ar(el.getAttribute(attr));
                if (value === null) return;
                el.setAttribute(attr, value);
                changed++;
            });
        });
        return changed;
    }

    /* The panel builds and re-builds its own content: opening it fills the
       visible tab, and switching tabs, changing the theme or saving a field
       replaces whole blocks with fresh English markup. So this is not a
       one-time pass - every change inside the panel is translated again, on a
       short debounce. A second pass over already-Arabic text changes nothing,
       so it settles. */
    var scheduled = false;
    function translateNow() {
        var panel = document.getElementById('admin-panel');
        if (!panel) return 0;
        if (!wantsArabic()) return 0;
        var n = walkText(panel) + walkAttrs(panel);
        try { panel.setAttribute('lang', 'ar'); } catch (e) { }
        return n;
    }
    window.zkAdminArabic = function () { return translateNow(); };

    function schedule() {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () { scheduled = false; translateNow(); }, 60);
    }

    function hook() {
        var panel = document.getElementById('admin-panel');
        if (!panel) return;
        try {
            new MutationObserver(function () {
                if (panel.classList.contains('open')) schedule();
            }).observe(panel, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
        } catch (e) { }
        /* a tab switch re-renders a whole pane in one go, and some panes are
           drawn a beat later; a click therefore re-checks now, then twice more */
        panel.addEventListener('click', function () {
            schedule();
            setTimeout(schedule, 150);
            setTimeout(schedule, 450);
        }, true);
        panel.addEventListener('change', function () { setTimeout(schedule, 150); }, true);
        if (panel.classList.contains('open')) schedule();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hook);
    } else {
        hook();
    }
})();
