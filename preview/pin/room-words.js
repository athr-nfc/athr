/* The room's small panels speak the room's language.

   The cards that say what the room knows - the feeling at the top of OUR
   FEELING, the حالة sheet, the memory sheet - build their lines out of numbers
   and names, so no exact-match table in room-lang.js can ever reach them: by
   the time the text is on the page it is a sentence, not a label. Each of the
   three modules used to hold its words inline in English, which is why an
   Arabic room still said "WHAT THE ROOM KNOWS" and "You, last here".

   So the words live here, in both languages, and each module asks for them by
   name. The room's own language decides, athar:lang says when it changed, and
   the module paints again. Nothing a couple typed passes through this file.
*/
(function () {
    'use strict';

    var T = {
        en: {
            /* feel-state.js */
            'feel.newName': 'A quiet start',
            'feel.newWhy': 'Nothing has happened here yet. The first line is yours.',
            'feel.togetherName': 'Both here today',
            'feel.togetherWhy': 'You have both been in the room today.',
            'feel.quietOne': 'Quiet for a day',
            'feel.quietName': 'Quiet for {n} days',
            'feel.quietWhyOne': 'The last time they were here was a day ago.',
            'feel.quietWhy': 'The last time they were here was {n} days ago.',
            'feel.waitingName': 'Waiting on them',
            'feel.waitingWhy': 'You have already done something today. They have not been here yet.',
            'feel.firstName': 'You are first today',
            'feel.firstWhy': 'Nobody has been here yet today. Whatever you do now, they will find it.',
            'feel.chipBoth': 'both here today',
            'feel.chipTheirs': 'they did something today',
            'feel.chipYesterday': 'they were here yesterday',
            'feel.chipDaysAgo': 'they were last here {n} days ago',
            'feel.chipNotYet': 'they have not been here yet',
            'feel.chipDone': '{done} of {total} done today',
            'feel.chipBy': '{mine} by you · {theirs} by them',
            'feel.chipMomentOne': '{n} moment kept',
            'feel.chipMoments': '{n} moments kept',
            'feel.chipNone': 'nothing kept yet',

            /* our-feeling.js */
            'of.oneWaiting': 'One thing is waiting for you today 🌱',
            'of.twoWaiting': 'Two things are waiting for you today 🌱',
            'of.manyWaiting': '{n} things are waiting for you today 🌱',
            'of.fiveWaiting': 'Five small check-ins, waiting for you.',
            'of.five': 'Five small check-ins',
            'of.allDone': 'Everything is done for today · {total} of {total} 🤍',
            'of.doneNote': '{done} of {total} done',
            'of.doneToday': '{done} of {total} done today',
            'of.kept': '{n} kept',
            'of.nothingKept': 'Nothing kept yet · start it',

            /* journal-versions.js - the versions drawer */
            'jv.title': 'Versions of this page',
            'jv.everyVersion': 'Every version',
            'jv.justNow': 'just now',
            'jv.minAgo': '{n} min ago',
            'jv.hourAgo': '{n} h ago',
            'jv.dayAgo': '{n} day ago',
            'jv.daysAgo': '{n} days ago',
            'jv.partnerA': 'Partner A',
            'jv.partnerB': 'Partner B',
            'jv.before': 'Before',
            'jv.aPartner': 'A partner',
            'jv.emptyPage': 'An empty page',
            'jv.pageNone': 'Page {n} · no versions yet',
            'jv.pageOne': 'Page {n} · {m} version',
            'jv.pageMany': 'Page {n} · {m} versions',
            'jv.emptyList': 'Nothing has been saved on this page yet. The first save starts the list.',
            'jv.restored': ' · restored',
            'jv.onThePage': 'On the page',
            'jv.restore': 'Restore',
            'jv.keep': 'Keep',
            'jv.close': 'Close',

            /* vault-safety.js - the card a couple reads when a vault will not open */
            'vs.waitingTitle': 'Your vault is still being prepared.',
            'vs.signedOutTitle': 'Sign in to open your vault.',
            'vs.brokenTitle': "We couldn't open your vault just now.",
            'vs.waitingLine': 'It opens by itself as soon as the second person joins.',
            'vs.signedOutLine': 'Your room is waiting for you. Signing in with the same Google account brings it back exactly as it was.',
            'vs.brokenLine': 'Nothing has been changed. Your memories are safe.',
            'vs.signIn': 'Sign in',
            'vs.tryAgain': 'Try again',
            'vs.opening': 'Opening…',
            'vs.foot': 'Athr · Your memories are safe',

            /* state-sheet.js */
            'knows.never': 'never',
            'knows.justNow': 'just now',
            'knows.minAgo': '{n} min ago',
            'knows.hourAgo': '{n} h ago',
            'knows.yesterday': 'yesterday',
            'knows.daysAgo': '{n} days ago',
            'knows.labelYou': 'You, last here',
            'knows.labelThem': 'Them, last here',
            'knows.labelToday': 'Today',
            'knows.labelWaiting': 'Waiting',
            'knows.labelKept': 'Kept',
            'knows.notRecorded': 'not recorded yet',
            'knows.doneToday': 'not seen in the room · something done today',
            'knows.notHereYet': 'they have not been here yet',
            'knows.doneOf': '{done} of {total} done · {mine} by you · {theirs} by them',
            'knows.nothingDone': 'Nothing done yet · open TODAY TASK',
            'knows.thingOnThem': '{n} thing on them',
            'knows.thingsOnThem': '{n} things on them',
            'knows.thingOnYou': '{n} thing on you',
            'knows.thingsOnYou': '{n} things on you',
            'knows.dayDone': 'Nothing · the day is done',
            'knows.halfDone': 'Nothing is half-done',
            'knows.momentOne': '{n} moment kept',
            'knows.moments': '{n} moments kept',
            'knows.nothingKept': 'Nothing kept yet · add the first in Together',
            'knows.srcRoom': 'who was in the room',
            'knows.srcFive': "today's five things",
            'knows.srcAnswered': 'who has answered',
            'knows.srcKept': 'what you have kept',
            'knows.asOf': 'as of {when}',
            'knows.nothingRecorded': 'nothing recorded yet',

            /* memory-page.js */
            'mem.moments': 'Moments',
            'mem.momentOne': '{n} moment kept',
            'mem.momentsMany': '{n} moments kept',
            'mem.nothingKept': 'Nothing kept yet · add the first in Together',
            'mem.bothSee': 'both of you can see this',
            'mem.roomName': "The room's name",
            'mem.notNamed': 'Not named yet · set it in the plant settings',
            'mem.knowMe': 'Your Know Me answers',
            'mem.answerOne': '{n} answer kept',
            'mem.answers': '{n} answers kept',
            'mem.nothingAnswered': 'Nothing kept yet · open Know Me to answer',
            'mem.dqLabel': "Your answer to today's question",
            'mem.answeredToday': 'Answered today',
            'mem.notAnswered': 'Not answered yet · open TODAY TASK',
            'mem.onlyYou': 'only you can see this',
            'mem.takeBack': 'Take it back',
            'mem.headNothing': 'Nothing kept yet',
            'mem.headBoth': '{shared} shared · {mine} yours alone',
            'mem.headShared': '{shared} shared',
            'mem.headMine': '{mine} yours alone'
        },
        ar: {
            /* feel-state.js */
            'feel.newName': 'بداية هادية',
            'feel.newWhy': 'لسه مفيش حاجة حصلت هنا. أول سطر بتاعك.',
            'feel.togetherName': 'انتوا الاتنين هنا النهاردة',
            'feel.togetherWhy': 'انتوا الاتنين كنتوا في الأوضة النهاردة.',
            'feel.quietOne': 'هادي من يوم',
            'feel.quietName': 'هادي من {n} أيام',
            'feel.quietWhyOne': 'آخر مرة كانوا هنا كان امبارح.',
            'feel.quietWhy': 'آخر مرة كانوا هنا كان من {n} أيام.',
            'feel.waitingName': 'مستنيينهم',
            'feel.waitingWhy': 'انت عملت حاجة النهاردة. هما لسه مجيوش.',
            'feel.firstName': 'انت أول واحد النهاردة',
            'feel.firstWhy': 'محدش جه النهاردة لسه. أي حاجة تعملها دلوقتي هيلاقوها.',
            'feel.chipBoth': 'الاتنين هنا النهاردة',
            'feel.chipTheirs': 'عملوا حاجة النهاردة',
            'feel.chipYesterday': 'كانوا هنا امبارح',
            'feel.chipDaysAgo': 'آخر مرة كانوا هنا من {n} أيام',
            'feel.chipNotYet': 'لسه مجيوش',
            'feel.chipDone': 'خلصت {done} من {total} النهاردة',
            'feel.chipBy': '{mine} منك · {theirs} منهم',
            'feel.chipMomentOne': '{n} لحظة محفوظة',
            'feel.chipMoments': '{n} لحظات محفوظة',
            'feel.chipNone': 'لسه مفيش حاجة محفوظة',

            /* our-feeling.js */
            'of.oneWaiting': 'حاجة واحدة مستنياك النهاردة 🌱',
            'of.twoWaiting': 'حاجتين مستنيينك النهاردة 🌱',
            'of.manyWaiting': '{n} حاجات مستنياك النهاردة 🌱',
            'of.fiveWaiting': 'خمس حاجات صغيرة مستنياك.',
            'of.five': 'خمس حاجات صغيرة',
            'of.allDone': 'كل حاجة خلصت النهاردة · {total} من {total} 🤍',
            'of.doneNote': 'خلصت {done} من {total}',
            'of.doneToday': 'خلصت {done} من {total} النهاردة',
            'of.kept': '{n} محفوظ',
            'of.nothingKept': 'لسه مفيش حاجة محفوظة · ابدأها',

            /* journal-versions.js - the versions drawer */
            'jv.title': 'نسخ الصفحة دي',
            'jv.everyVersion': 'كل النسخ',
            'jv.justNow': 'دلوقتي',
            'jv.minAgo': 'من {n} دقيقة',
            'jv.hourAgo': 'من {n} ساعة',
            'jv.dayAgo': 'من يوم',
            'jv.daysAgo': 'من {n} أيام',
            'jv.partnerA': 'الطرف الأول',
            'jv.partnerB': 'الطرف التاني',
            'jv.before': 'قبل كده',
            'jv.aPartner': 'حد منكم',
            'jv.emptyPage': 'صفحة فاضية',
            'jv.pageNone': 'صفحة {n} · لسه مفيش نسخ',
            'jv.pageOne': 'صفحة {n} · نسخة واحدة',
            'jv.pageMany': 'صفحة {n} · {m} نسخ',
            'jv.emptyList': 'لسه مفيش حاجة اتحفظت على الصفحة دي. أول حفظ يبدأ القائمة.',
            'jv.restored': ' · اترجعت',
            'jv.onThePage': 'اللي على الصفحة',
            'jv.restore': 'رجّعها',
            'jv.keep': 'سيبها',
            'jv.close': 'اقفل',

            /* vault-safety.js - the card a couple reads when a vault will not open */
            'vs.waitingTitle': 'أوضتكم لسه بتتجهز.',
            'vs.signedOutTitle': 'ادخل عشان تفتح أوضتكم.',
            'vs.brokenTitle': 'معرفناش نفتح أوضتكم دلوقتي.',
            'vs.waitingLine': 'بتفتح لوحدها أول ما الشخص التاني يدخل.',
            'vs.signedOutLine': 'أوضتكم مستنياكم. الدخول بنفس حساب جوجل بيرجعها زي ما كانت بالظبط.',
            'vs.brokenLine': 'مفيش حاجة اتغيرت. ذكرياتكم في أمان.',
            'vs.signIn': 'ادخل',
            'vs.tryAgain': 'جرّب تاني',
            'vs.opening': 'بنفتح…',
            'vs.foot': 'أثر · ذكرياتكم في أمان',

            /* state-sheet.js */
            'knows.never': 'عمرها',
            'knows.justNow': 'دلوقتي',
            'knows.minAgo': 'من {n} دقيقة',
            'knows.hourAgo': 'من {n} ساعة',
            'knows.yesterday': 'امبارح',
            'knows.daysAgo': 'من {n} أيام',
            'knows.labelYou': 'إنت، آخر مرة',
            'knows.labelThem': 'هما، آخر مرة',
            'knows.labelToday': 'النهاردة',
            'knows.labelWaiting': 'مستني',
            'knows.labelKept': 'محفوظ',
            'knows.notRecorded': 'لسه متسجلش',
            'knows.doneToday': 'مش باين في الأوضة · عمل حاجة النهاردة',
            'knows.notHereYet': 'لسه مجيوش',
            'knows.doneOf': 'خلصت {done} من {total} · {mine} منك · {theirs} منهم',
            'knows.nothingDone': 'لسه مفيش حاجة خلصت · افتح مهام النهاردة',
            'knows.thingOnThem': '{n} حاجة عليهم',
            'knows.thingsOnThem': '{n} حاجات عليهم',
            'knows.thingOnYou': '{n} حاجة عليك',
            'knows.thingsOnYou': '{n} حاجات عليك',
            'knows.dayDone': 'مفيش · اليوم خلص',
            'knows.halfDone': 'مفيش حاجة ناقصة',
            'knows.momentOne': '{n} لحظة محفوظة',
            'knows.moments': '{n} لحظات محفوظة',
            'knows.nothingKept': 'لسه مفيش حاجة محفوظة · ضيف أول حاجة في سوا',
            'knows.srcRoom': 'مين كان في الأوضة',
            'knows.srcFive': 'خمسة النهاردة',
            'knows.srcAnswered': 'مين جاوب',
            'knows.srcKept': 'اللي انت حافظه',
            'knows.asOf': 'آخر تحديث: {when}',
            'knows.nothingRecorded': 'لسه مفيش حاجة متسجلة',

            /* memory-page.js */
            'mem.moments': 'لحظات',
            'mem.momentOne': '{n} لحظة محفوظة',
            'mem.momentsMany': '{n} لحظات محفوظة',
            'mem.nothingKept': 'لسه مفيش حاجة محفوظة · ضيف أول حاجة في سوا',
            'mem.bothSee': 'انتوا الاتنين شايفينه',
            'mem.roomName': 'اسم الأوضة',
            'mem.notNamed': 'لسه من غير اسم · حطه من إعدادات النبتة',
            'mem.knowMe': 'إجابات التعارف بتاعتك',
            'mem.answerOne': '{n} إجابة محفوظة',
            'mem.answers': '{n} إجابات محفوظة',
            'mem.nothingAnswered': 'لسه مفيش حاجة محفوظة · افتح التعارف تجاوب',
            'mem.dqLabel': 'إجابتك على سؤال النهاردة',
            'mem.answeredToday': 'جاوبت النهاردة',
            'mem.notAnswered': 'لسه مجاوبتش · افتح مهام النهاردة',
            'mem.onlyYou': 'إنت بس اللي شايفه',
            'mem.takeBack': 'شيله',
            'mem.headNothing': 'لسه مفيش حاجة محفوظة',
            'mem.headBoth': '{shared} مشترك · {mine} بتاعك لوحدك',
            'mem.headShared': '{shared} مشترك',
            'mem.headMine': '{mine} بتاعك لوحدك'
        }
    };

    /* The room decides, the same way room-lang decides: the page's own flag
       first, then the document's language, then English. */
    var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

    function lang() {
        try {
            var attr = String(document.documentElement.getAttribute('data-zk-lang') || '').toLowerCase();
            if (attr === 'ar' || attr === 'en') return attr;
            var l = String(document.documentElement.getAttribute('lang') || '').toLowerCase();
            if (l.indexOf('ar') === 0) return 'ar';
        } catch (e) { /* fall through */ }
        return 'en';
    }

    /* Never the key: a field name on screen is worse than a gap. */
    function t(key, vars) {
        var table = T[lang()] || T.en;
        var s = table[key];
        if (s == null) s = T.en[key];
        if (s == null) return '';
        if (vars) {
            Object.keys(vars).forEach(function (k) {
                s = s.split('{' + k + '}').join(String(vars[k]));
            });
        }
        /* the room's Arabic counts in its own numerals, the same way the plant's
           lines do: "خلصت ٢ من ٥", not "خلصت 2 من 5" */
        if (lang() === 'ar') s = s.replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; });
        return s;
    }

    window.RoomWords = { table: T, lang: lang, t: t };
})();
