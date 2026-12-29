/* ATHAR · Together

   The daily block for the couple's room: five things for today, the plant's
   one line, one round of Who knows who with the two answers sealed until both
   are in, Surprise me, and a place to write your own question.

   Everything lives in the vault's own database folder and nothing is seeded:
   a fresh vault opens on an empty block and fills itself from the bank. */

(function () {
    'use strict';

    var BANK = window.ATHAR_TOGETHER_BANK || [];
    var TYPE_AR = { photo: 'Photo', writing: 'Writing', guessing: 'Guessing', memory: 'Memory', music: 'Music', creative: 'Creative', question: 'Question' };

    /* The five slots, and which kinds of item can fill each one. */
    var SLOTS = [
        { key: 'challenge', label: 'slotChallenge', hint: 'slotChallengeHint', types: ['creative', 'photo'] },
        { key: 'game', label: 'slotGame', hint: 'slotGameHint', types: ['guessing'] },
        { key: 'question', label: 'slotQuestion', hint: 'slotQuestionHint', types: ['question'] },
        { key: 'surprise', label: 'slotSurprise', hint: 'slotSurpriseHint', types: ['music', 'memory', 'writing'] },
        { key: 'bonus', label: 'slotBonus', hint: 'slotBonusHint', types: ['photo', 'music', 'memory', 'creative'] }
    ];

    var state = {
        ready: false,
        vault: '',
        side: 'A',
        names: { A: '', B: '' },
        day: '',
        dayLoaded: false, // the day's own snapshot has been read
        set: {},          // slot -> itemId
        done: {},         // slot -> {A: ts, B: ts}
        used: {},         // itemId -> dayKey
        usedLoaded: false,
        custom: {},       // itemId -> {t, ar, en}
        points: { A: 0, B: 0 },
        round: null,      // {id, q, guessSide, flags, result}
        answers: { A: null, B: null },
        history: [],
        openSlot: null,
        busy: false,
        error: ''
    };

    var listeners = [];
    var db = null;

    /* ---------- small helpers ---------- */

    function $(id) { return document.getElementById(id); }

    /* a line whose words are Arabic is an Arabic paragraph; a line built around
       English chrome is an English one, whatever names it carries. Without this
       the panel inherits the room's Arabic direction and punctuation jumps to
       the wrong end of plain English. */
    function isArabicLine(s) {
        var str = String(s == null ? '' : s);
        var ar = (str.match(/[\u0600-\u06FF]/g) || []).length;
        var la = (str.match(/[A-Za-z]/g) || []).length;
        return ar > 0 && la === 0;
    }

    /* A name carries a space on each side so an Arabic prefix never touches
       a Latin run. That space is invisible in HTML except before punctuation,
       where it opened a gap: "ليلى , and". */
    function tidy(s) {
        return String(s == null ? '' : s)
            .replace(/[ \t]{2,}/g, ' ')
            .replace(/[ \t]+([,.;:!?\u061F\u060C])/g, '$1')
            .replace(/^[ \t]+|[ \t]+$/g, '');
    }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) {
            text = tidy(text);
            n.textContent = text;
            n.setAttribute('dir', isArabicLine(text) ? 'rtl' : 'ltr');
        }
        return n;
    }

    function dayKey(d) {
        d = d || new Date();
        var y = d.getFullYear();
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + day;
    }

    function dayNumber(d) {
        var t = (d || new Date());
        return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000);
    }

    /* A stable per-vault order, so two couples never walk the bank the same way
       but the same couple always walks it in the same order. */
    function hash(str) {
        var h = 2166136261;
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0);
    }

    function itemById(id) {
        if (!id) return null;
        if (state.custom[id]) {
            var c = state.custom[id];
            return { id: id, t: c.t, ar: c.ar, en: c.en, mine: true };
        }
        for (var i = 0; i < BANK.length; i++) if (BANK[i].id === id) return BANK[i];
        return null;
    }

    function allItems() {
        var out = BANK.slice();
        Object.keys(state.custom).forEach(function (id) {
            var c = state.custom[id];
            out.push({ id: id, t: c.t, ar: c.ar, en: c.en, mine: true });
        });
        return out;
    }

    /* A name dropped into a sentence is its own run, and it keeps a space on
       both sides whatever the bank wrote around {p}: an Arabic word ending in a
       connecting letter and a Latin name next to it otherwise read as one word
       ("بيضايقLayla" instead of "بيضايق Layla"). FSI ... PDI is what keeps the
       Latin name left-to-right and in place inside an Arabic sentence, and an
       Arabic name right-to-left inside an English one. */
    function isolate(s) {
        return '\u2068' + s + '\u2069';
    }

    /* ---------- the block's own words ---------- */
    /* Only these labels are ours. Everything a couple types - the question they
       write, their guess, their true answer - is theirs and is never touched.
       The room's language decides, and athar:lang says when it changed; that is
       the route Know Me already takes. A label used to be built by gluing an
       English prefix to a name, so no exact-match table could ever reach it and
       it stayed English in an Arabic room. */
    var LBL = {
        en: {
            quickGame: 'Quick game · one round',
            usedOf: '{used} of {total} used · this vault has its own order · nothing repeats until the bank is empty',
            guessWrittenBy: 'Guess written by {name}',
            trueAnswerFrom: 'True answer from {name}',
            pointTo: 'The point goes to {name}',
            noPoint: 'No point this round',
            points: 'Points · {a} {pa} · {b} {pb}',
            yourGuessAbout: 'Your guess about {name}',
            intro: '{guesser} writes a guess about {answerer}, and {answerer} writes the true answer. Neither of you sees the other\'s words until both are sealed.',
            byHand: 'Written by hand, in Arabic and English. Each vault gets its own order, and nothing repeats until the bank is empty.',
            questionsTypes: '{n} questions · 7 types',
            slotChallenge: 'Main challenge', slotChallengeHint: 'One thing to make today',
            slotGame: 'Quick game', slotGameHint: 'Who knows who, one round',
            slotQuestion: 'Daily question', slotQuestionHint: 'Each of you answers alone',
            slotSurprise: 'Surprise', slotSurpriseHint: 'One extra on top of the five',
            slotBonus: 'Bonus', slotBonusHint: 'If you still have a minute',
            typePhoto: 'Photo', typeWriting: 'Writing', typeGuessing: 'Guessing',
            typeMemory: 'Memory', typeMusic: 'Song', typeCreative: 'Creative', typeQuestion: 'Question',
            surpriseMe: 'Surprise me', openRound: 'Open the round', sealIt: 'Seal it',
            needChallenge: 'Take one photo of what it asks, then mark it done.',
            needGame: 'One round: each of you writes a guess, then both open together.',
            needQuestion: 'Each of you writes an answer alone, and neither sees it first.',
            needSurprise: 'One extra on top of the five. Draw another any time.',
            needBonus: 'If you still have a minute, this is the last one.',
            actPhoto: 'Photograph', actWrite: 'Write', actPlay: 'Play', actDraw: 'Draw one', actOpen: 'Open',
            yourTrueAnswer: 'Your true answer', yourGuess: 'Your guess',
            guessSealed: 'Guess sealed', theBank: 'The bank', addToBank: 'Add to the bank',
            waiting: 'Waiting', todayRound: "Today's round",
            waitingForGuess: 'Waiting for {name} to write a guess. Your box opens here the moment it is sealed.',
            signInToOpen: 'Sign in to the vault to open today.',
            verdictMatch: '{guesser} guessed exactly what {answerer} answered, so the point is theirs.',
            verdictNoMatch: 'The guess and the answer are not the same, so nobody takes a point today.',
            guessHidden: 'Your guess stays hidden from {answerer} until {answerer} writes the true answer. Hand the phone over.',
            bothSealed: 'Both answers are sealed. Opening them now.',
            guessSealedNote: '{guesser} sealed a guess. Write your true answer without seeing it.',
            errToday: 'Part of today did not answer just now.',
            errRound: 'The round did not answer just now.',
            errFive: "Today's five could not be saved just now.",
            errGuess: 'Your guess did not reach the vault just now.',
            errScore: 'The score did not update just now.',
            nothingLost: 'Nothing is lost - try again in a moment.',
            sameQuestionEn: 'Same question in English (optional)',
            roundsSoFar: 'Rounds so far',
            doneOf: '{done} of {total} done',
            /* the six that were only ever written in Arabic: in an English room
               they fell through to the key and printed "sealedHint" under the
               guess box. A table with one side filled is a table that leaks its
               own field names. */
            eyebrowToday: 'Today',
            titleFive: "Today's five",
            titleWhoKnows: 'Who knows who',
            aboutName: 'About {name}',
            roundOpens: 'The round opens with the daily question.',
            sealedHint: 'Sealed means nobody reads it until both of you have written yours.'
        },
        ar: {
            quickGame: 'لعبة سريعة · دور واحد',
            usedOf: 'اتعمل {used} من {total} · كل أوضة ليها ترتيبها · ومفيش حاجة بتتكرر غير لما البنك يخلص',
            guessWrittenBy: 'التخمين من {name}',
            trueAnswerFrom: 'الإجابة الصح من {name}',
            pointTo: 'النقطة راحت لـ{name}',
            noPoint: 'مفيش نقطة الدور ده',
            points: 'النقط · {a} {pa} · {b} {pb}',
            yourGuessAbout: 'تخمينك عن {name}',
            intro: '{guesser} بيكتب تخمين عن {answerer}، و{answerer} بتكتب الإجابة الصح. محدش فيكم هيشوف كلام التاني غير لما الاتنين يقفلوا.',
            byHand: 'مكتوب بالإيد، بالعربي والإنجليزي. كل أوضة ليها ترتيبها، ومفيش حاجة بتتكرر غير لما البنك يخلص.',
            questionsTypes: '{n} سؤال · ٧ أنواع',
            slotChallenge: 'التحدي الأساسي', slotChallengeHint: 'حاجة تعملها النهاردة',
            slotGame: 'لعبة سريعة', slotGameHint: 'مين يعرف مين، دور واحد',
            slotQuestion: 'سؤال النهاردة', slotQuestionHint: 'كل واحد يجاوب لوحده',
            slotSurprise: 'مفاجأة', slotSurpriseHint: 'حاجة زيادة على الخمسة',
            slotBonus: 'بونس', slotBonusHint: 'لو لسه عندك دقيقة',
            typePhoto: 'صورة', typeWriting: 'كتابة', typeGuessing: 'تخمين',
            typeMemory: 'ذكرى', typeMusic: 'أغنية', typeCreative: 'إبداع', typeQuestion: 'سؤال',
            surpriseMe: 'فاجئني', openRound: 'افتح', sealIt: 'اقفله',
            needChallenge: 'صوّر الحاجة اللي مكتوب فوق، وبعدها علّم إنك خلصت.',
            needGame: 'كل واحد يكتب تخمينه، وبعدين تفتحوا الاتنين مع بعض.',
            needQuestion: 'كل واحد يكتب إجابته لوحده، ومحدش يشوف إجابة التاني قبل ما يكتب.',
            needSurprise: 'حاجة زيادة على الخمسة. تقدر تسحب غيرها في أي وقت.',
            needBonus: 'لو لسه فاضل معاك دقيقة، دي الأخيرة.',
            actPhoto: 'صوّر', actWrite: 'اكتب', actPlay: 'العب', actDraw: 'اسحب واحدة', actOpen: 'افتح',
            yourTrueAnswer: 'إجابتك الصح', yourGuess: 'تخمينك',
            guessSealed: 'التخمين اتقفل', theBank: 'البنك', addToBank: 'ضيفه للبنك',
            waiting: 'مستني', todayRound: 'دور النهاردة',
            waitingForGuess: 'مستنيين {name} يكتب تخمين. صندوقك هيفتح هنا أول ما يتقفل',
            signInToOpen: 'سجّل دخول للخزنة عشان تفتح النهاردة.',
            verdictMatch: '{guesser} عرف نفس إجابة {answerer} بالظبط، فالنقطة ليه.',
            verdictNoMatch: 'التخمين والإجابة مش زي بعض، فمفيش حد واخد نقطة النهاردة.',
            guessHidden: 'تخمينك مخفي عن {answerer} لحد ما يكتب الإجابة الصح. سلّم الموبايل.',
            bothSealed: 'الإجابتين اتقفلوا. بنفتحهم دلوقتي.',
            guessSealedNote: '{guesser} قفل تخمينه. اكتب إجابتك الصح من غير ما تشوفه.',
            errToday: 'حاجة من النهاردة ماردتش دلوقتي.',
            errRound: 'الدورة ماردتش دلوقتي.',
            errFive: 'الخمسة مش اتحفظوا دلوقتي.',
            errGuess: 'تخمينك موصلش للخزنة دلوقتي.',
            errScore: 'النقاط متحدّثتش دلوقتي.',
            nothingLost: 'مفيش حاجة ضاعت، جرّب تاني بعد شوية.',
            sameQuestionEn: 'نفس السؤال بالإنجليزي (اختياري)',
            roundsSoFar: 'الجولات اللي فاتت',
            doneOf: '{done} من {total} خلصوا',
            eyebrowToday: 'النهاردة',
            titleFive: 'خمسة للنهاردة',
            titleWhoKnows: 'مين يعرف مين',
            aboutName: 'عن {name}',
            sealedHint: 'مقفول يعني محدش بيقراه غير لما انتوا الاتنين تكتبوا.',
            roundOpens: 'الدور بيفتح بسؤال النهاردة.'
        }
    };

    function roomIsArabic() {
        try {
            var root = document.documentElement;
            var attr = root.getAttribute('data-zk-lang');
            if (attr === 'ar' || attr === 'en') return attr === 'ar';
            var lang = String(root.getAttribute('lang') || '').toLowerCase();
            if (lang.indexOf('ar') === 0) return true;
            var tab = document.getElementById('zk-tab-btn-space');
            return !!(tab && /[\u0600-\u06FF]/.test(tab.textContent || ''));
        } catch (e) { return false; }
    }

        var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    function arDigits(v) { return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; }); }
function tr(key, vars) {
        var lang = roomIsArabic() ? 'ar' : 'en';
        var s = LBL[lang][key];
        if (s == null) s = LBL.en[key];
        /* Never the key. A key that reaches the screen is a field name shown to
           a customer - "sealedHint" under the guess box - so a word missing from
           both tables shows nothing instead, and a test keeps the tables whole. */
        if (s == null) return '';
        if (vars) {
            Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
        }
        if (roomIsArabic()) s = arDigits(s);
        return s;
    }

    function text(item, who) {
        if (!item) return '';
        var s = item.ar || item.en || '';
        var person = state.names[who || 'B'] || 'شريكك';
        return s.replace(/\{p\}/g, function (m, offset, whole) {
            var before = whole.charAt(offset - 1);
            var after = whole.charAt(offset + 3);
            var lead = (before && !/\s/.test(before)) ? ' ' : '';
            var tail = (after && !/\s/.test(after)) ? ' ' : '';
            return lead + isolate(person) + tail;
        });
    }

    function initial(sideKey) {
        var n = (state.names[sideKey] || '').trim();
        return n ? n.charAt(0) : (sideKey === 'A' ? 'أ' : 'ب');
    }

    function nameOf(sideKey) {
        return state.names[sideKey] || (sideKey === 'A' ? 'you' : 'your partner');
    }

    /* an Arabic name inside an English sentence is its own run, or the bidi
       algorithm moves it and the sentence reads backwards */
    /* A name in a sentence gets a space on both sides as well as the isolate.
       An Arabic prefix glued to it - the "and" in "و⁨Amir⁩" - reads as part of
       the name, "Amirg" on screen, because the waw is drawn next to a Latin
       run. Extra spaces collapse in HTML, so this costs nothing anywhere it is
       not needed. */
    function nm(sideKey) {
        return ' ' + isolate(nameOf(sideKey)) + ' ';
    }

    /* ---------- identity ---------- */

    function currentVault() {
        try {
            if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getActiveUID) {
                var u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return String(u);
            }
        } catch (e) { }
        if (window.currentUser && window.currentUser !== 'undefined' && window.currentUser !== 'null') return String(window.currentUser);
        return '';
    }

    function currentSide() {
        if (window.currentSide === 'A' || window.currentSide === 'B') return window.currentSide;
        try {
            var s = localStorage.getItem('zekra_partner_side');
            if (s === 'A' || s === 'B') return s;
        } catch (e) { }
        try {
            if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getCurrentUser) {
                var u = SanctuaryEngine.getCurrentUser();
                if (u && (u.side === 'A' || u.side === 'B')) return u.side;
            }
        } catch (e) { }
        return 'A';
    }

    /* The names the room is actually wearing. The room's own title is the one
       place the couple always recognises - the header carries it, and the room
       record carries it - so the pair is read from there first. A stored name
       that the title does not carry is a leftover from another room, a demo
       seed or an old test, and printing it in a question ("the thing that
       reveals Yahya most" in a room that never held a Yahya) is worse than
       printing no name at all. */
    var NAME_SEP = /\s*(?:&|\+|\u2665|\u2661|\u2764|\u2763|\u2665\ufe0f|\ud83c\udf39|\ud83d\udc95|\ud83d\udc96|\ud83d\udc97|\ud83d\udc93|\ud83d\udc98|\ud83d\udc9d|\ud83d\udc9e|\ud83d\udc9f|\ud83d\udc9b|\ud83d\udc9a|\ud83d\udc99|\ud83e\udd0d|\ud83e\udd0e|\u2728|\ud83d\udcab|\u2b50|\u00d7|\|\/|\u00b7|\band\b|\u0648)\s*/i;

    function nameParts(raw) {
        var txt = String(raw || '').trim();
        if (!txt) return {};
        var parts = txt.split(NAME_SEP).map(function (x) {
            /* a stray mark left on the edge of a name is not part of it */
            return x.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').trim();
        }).filter(Boolean);
        if (parts.length >= 2) return { A: parts[0], B: parts[1], raw: txt };
        return {};
    }

    function headerNames() {
        try {
            var el = document.getElementById('ui-n');
            return nameParts(el ? String(el.textContent || '') : '');
        } catch (e) { return {}; }
    }

    /* The room's own pair, in the order the couple sees it: the header, then
       the room's stored title. Nothing else can introduce a name. */
    function roomPair() {
        var hdr = headerNames();
        if (hdr.A && hdr.B) return hdr;
        var vs = window.vaultState || {};
        var t = nameParts(vs.n);
        if (t.A && t.B) return t;
        return hdr;
    }

    /* Two spellings of one name: the room shows a shortened form in its title
       and the record keeps what was typed. Compared on the first word, case
       and spacing aside, so "yossif" and "Yossif Ahmed" are the same person. */
    function sameName(x, y) {
        var k = function (v) {
            return String(v || '').toLowerCase().replace(/\s+/g, ' ').trim().split(' ')[0];
        };
        var a = k(x), b = k(y);
        if (!a || !b) return false;
        return a === b || a.indexOf(b) === 0 || b.indexOf(a) === 0;
    }

    function currentNames() {
        var pair = roomPair();
        var zk = window.__zkPartnerNames || {};
        var vs = window.vaultState || {};
        var clean = function (v) {
            var s = String(v || '').trim();
            if (!s || s === 'A' || s === 'B' || s === 'Partner A' || s === 'Partner B') return '';
            return s;
        };
        /* A pair read off the room's own title is the whole answer: a stored
           field is only used when the room has no title to read, because a
           stored field is exactly what carried another room's name. */
        if (pair.A && pair.B) {
            var a = clean(pair.A) || '';
            var b = clean(pair.B) || '';
            /* the title reads left to right; the sides are who signed in. The
               stored pair only says which title half belongs to which side,
               so a title written the other way round still names the right
               person without ever introducing a name of its own. */
            var sA = clean(vs.parentA_name);
            var sB = clean(vs.parentB_name);
            if (a && b && a !== b && sA && sB && sameName(a, sB) && sameName(b, sA)) {
                var t = a; a = b; b = t;
            }
            if (a && b && a !== b) return { A: a, B: b };
        }
        var A = clean(pair.A) || clean(zk.a) || clean(vs.parentA_name) || '';
        var B = clean(pair.B) || clean(zk.b) || clean(vs.parentB_name) || '';
        if (A && B && A === B) B = '';
        return { A: A, B: B };
    }

    /* ---------- data ---------- */

    function root() { return db.ref('together/' + state.vault); }

    /* A failure is told to the person in the room's own voice, at the top of the
       tab, and it says which part did not answer: a line under the bank about a
       guess that would not seal is a message about nothing. The error's own text
       - a node path and a permission code - goes to the console. */
    function failed(sentence, err) {
        state.error = sentence;
        try { console.warn('together: ' + sentence, (err && (err.code || err.message)) || err || ''); } catch (e) {}
        render();
    }

    function watch(path, cb, errCb) {
        var ref = root().child(path);
        var fn = ref.on('value', function (snap) { cb(snap.val()); }, function (err) {
            if (errCb) errCb(err); else failed(tr('errToday'), err);
        });
        listeners.push(function () { ref.off('value', fn); });
        return ref;
    }

    function watchAnswers() {
        var round = state.round;
        if (!round) return;
        var mine = 'answers/' + round.id + '/' + state.side;
        watch(mine, function (v) {
            state.answers[state.side] = v || null;
            render();
        });
        var otherSide = state.side === 'A' ? 'B' : 'A';
        var both = round.flags && round.flags.A === true && round.flags.B === true;
        if (both) {
            watch('answers/' + round.id + '/' + otherSide, function (v) {
                state.answers[otherSide] = v || null;
                render();
            });
        }
    }

    function startListening() {
        listeners.forEach(function (off) { try { off(); } catch (e) { } });
        listeners = [];

        watch('day/' + state.day, function (v) {
            state.dayLoaded = true;
            state.set = (v && v.set) || {};
            state.done = (v && v.done) || {};
            if (!state.set || !Object.keys(state.set).length) ensureDay();
            render();
        }, function (err) {
            /* the day could not be read: build the five from the same rule the
               other side uses, so the two of them still see one set */
            state.dayLoaded = true;
            failed(tr('errToday'), err);
            ensureDay();
        });

        watch('deck/used', function (v) {
            state.used = v || {};
            state.usedLoaded = true;
            render();
            ensureDay();
        });
        watch('custom', function (v) { state.custom = v || {}; render(); });
        watch('points', function (v) { state.points = { A: (v && v.A) || 0, B: (v && v.B) || 0 }; render(); });
        watch('history', function (v) { state.history = v ? Object.keys(v).map(function (k) { return v[k]; }) : []; render(); });

        var roundId = 'r' + dayNumber();
        var ref = root().child('rounds/' + roundId);
        var fn = ref.on('value', function (snap) {
            var v = snap.val();
            var prev = state.round;
            state.round = v ? {
                id: roundId,
                q: v.q,
                guessSide: v.guessSide || 'A',
                flags: v.flags || {},
                result: v.result || null
            } : { id: roundId, q: null, guessSide: (dayNumber() % 2 === 0 ? 'A' : 'B'), flags: {}, result: null };
            if (!prev || !prev.flags || (prev.flags.A !== state.round.flags.A) || (prev.flags.B !== state.round.flags.B)) {
                state.answers = { A: null, B: null };
                watchAnswers();
            }
            render();
        }, function (err) {
            failed(tr('errRound'), err);
        });
        listeners.push(function () { ref.off('value', fn); });
    }

    /* The day's five, chosen once per vault per day.

       Two things went wrong here. The set was decided from this device's own
       memory of it (state.set), not from the database, so a second open - or a
       phone whose used list answered before the day did - built a fresh five
       and wrote it over the day's set. And the build marked its picks used as
       it went, so the second build skipped the five that were already on
       screen and put five different ones in their place. Answering one of them
       was enough to make the whole block look new.

       Now the five are computed from the vault and the day alone: a fixed
       order per vault, and the day's place in it. Two devices, a reload, a
       phone with no signal - all of them arrive at the same five, so the set
       cannot drift inside a day even before it is stored. The store is then
       decided by a transaction, so the first set written for the day is the
       one that stays. */
    function dayNumberOf(key) {
        var p = String(key || '').split('-');
        var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
        if (!y || !m || !d) return dayNumber();
        return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    }

    /* A stable per-vault order over the bank, so the day's place in it means
       the same thing on both sides. */
    function poolFor(types, vault) {
        return allItems()
            .filter(function (i) { return types.indexOf(i.t) > -1; })
            .sort(function (a, b) { return hash(vault + '|' + a.id) - hash(vault + '|' + b.id); });
    }

    function pickFor(types, taken, vault, dayNo) {
        var pool = poolFor(types, vault).filter(function (i) { return !taken[i.id]; });
        if (!pool.length) return null;
        /* the day's own place in the order: the next one each day, the bank
           again once it has all been seen */
        var at = ((dayNo % pool.length) + pool.length) % pool.length;
        return pool[at];
    }

    function buildDay() {
        var dayNo = dayNumberOf(state.day);
        var taken = {};
        var set = {};
        SLOTS.forEach(function (slot) {
            var item = pickFor(slot.types, taken, state.vault, dayNo);
            if (item) {
                set[slot.key] = item.id;
                taken[item.id] = true;
            }
        });
        return set;
    }

    function ensureDay() {
        if (!state.vault || state.busy || !state.usedLoaded || !state.dayLoaded) return;
        if (state.set && Object.keys(state.set).length) return;
        var set = buildDay();
        if (!Object.keys(set).length) return;
        state.busy = true;
        var day = state.day;
        /* The day's node is written once. Whoever gets there first decides it;
           anyone who arrives after a set exists leaves the day exactly as it
           is, answers and ticks included. */
        root().child('day/' + day).transaction(function (cur) {
            if (cur && cur.set && Object.keys(cur.set).length) return; // the day already has its five
            var next = {};
            Object.keys(cur || {}).forEach(function (k) { next[k] = cur[k]; });
            next.set = set;
            return next;
        }, function (err, committed, snap) {
            state.busy = false;
            var v = snap && snap.val ? snap.val() : null;
            if (v && v.set) {
                state.set = v.set;
                state.done = v.done || state.done;
            } else if (!err) {
                state.set = set;
            }
            if (err) {
                /* not stored, but the five are still the five: the same rule
                   gives the other side the same ones */
                state.set = set;
                failed(tr('errFive'), err);
            }
            render();
            if (committed) {
                var mine = {};
                Object.keys(set).forEach(function (k) { mine[set[k]] = day; });
                root().child('deck/used').update(mine).catch(function () { });
            }
        });
    }

    /* the room can stay open past midnight: the day's five change once, there */
    function checkDay() {
        if (!state.vault) return;
        var today = dayKey();
        if (today === state.day) return;
        state.day = today;
        state.set = {};
        state.done = {};
        state.dayLoaded = false;
        state.busy = false;
        state.round = null;
        state.answers = { A: null, B: null };
        startListening();
        render();
    }

    function toggleDone(slot, sideKey) {
        var path = 'day/' + state.day + '/done/' + slot + '/' + sideKey;
        var ref = root().child(path);
        var on = state.done[slot] && state.done[slot][sideKey];
        if (on) ref.remove(); else ref.set(Date.now());
    }

    function drawSurprise() {
        if (!state.set) return;
        var taken = {};
        Object.keys(state.set).forEach(function (k) { taken[state.set[k]] = true; });
        var pool = allItems().filter(function (i) { return !taken[i.id] && !state.used[i.id]; });
        if (!pool.length) pool = allItems().filter(function (i) { return !taken[i.id]; });
        if (!pool.length) return;
        pool.sort(function (a, b) { return hash(state.vault + '#' + Date.now() + a.id) - hash(state.vault + '#' + Date.now() + b.id); });
        var pick = pool[0];
        /* one child, not the whole set: a surprise pressed on one side must not
           write over the five the other side is looking at */
        root().child('day/' + state.day + '/set/surprise').set(pick.id);
        root().child('deck/used/' + pick.id).set(state.day);
    }

    function sealGuess(textValue) {
        var round = state.round;
        if (!round || !textValue.trim()) return;
        var guessSide = round.guessSide;
        var mine = root();
        var writes = [];
        if (!round.q) {
            writes.push(mine.child('rounds/' + round.id + '/q').set(state.set.game || ''));
            writes.push(mine.child('rounds/' + round.id + '/guessSide').set(guessSide));
            writes.push(mine.child('rounds/' + round.id + '/at').set(Date.now()));
        }
        writes.push(mine.child('answers/' + round.id + '/' + guessSide).set({ text: textValue.trim(), at: Date.now() }));
        writes.push(mine.child('rounds/' + round.id + '/flags/' + guessSide).set(true));
        Promise.all(writes).catch(function (err) {
            failed(tr('errGuess'), err);
        });
    }

    function sealAnswer(textValue) {
        var round = state.round;
        if (!round || !textValue.trim()) return;
        var answerSide = round.guessSide === 'A' ? 'B' : 'A';
        var mine = root();
        mine.child('answers/' + round.id + '/' + answerSide).set({ text: textValue.trim(), at: Date.now() })
            .then(function () { return mine.child('rounds/' + round.id + '/flags/' + answerSide).set(true); })
            .then(function () {
                // both sealed: the rules let each of us read the other now
                return mine.child('answers/' + round.id + '/' + round.guessSide).once('value');
            })
            .then(function (snap) {
                var other = snap.val() || { text: '' };
                var a = round.guessSide === 'A' ? textValue.trim() : other.text;
                var b = round.guessSide === 'B' ? textValue.trim() : other.text;
                var same = a.trim().toLowerCase() === b.trim().toLowerCase();
                var result = {
                    a: a, b: b, match: same, at: Date.now(),
                    guessSide: round.guessSide,
                    answerSide: answerSide
                };
                return mine.child('rounds/' + round.id + '/result').set(result).then(function () {
                    return mine.child('history/' + round.id).set({
                        q: round.q, a: a, b: b, match: same, at: result.at,
                        guessSide: round.guessSide, answerSide: answerSide
                    });
                }).then(function () {
                    if (!same) return null;
                    return mine.child('points/' + round.guessSide).transaction(function (cur) {
                        return (cur || 0) + 1;
                    });
                });
            })
            .catch(function (err) {
                failed(tr('errScore'), err);
            });
    }

    function addOwn(type, ar, en) {
        if (!ar.trim()) return;
        var id = 'my' + Date.now();
        root().child('custom/' + id).set({
            t: type, ar: ar.trim(), en: (en || ar).trim(), at: Date.now()
        });
    }

    /* ---------- the plant's one line ---------- */

    function plantLine() {
        var a = 0, b = 0;
        SLOTS.forEach(function (s) {
            if (state.done[s.key] && state.done[s.key].A) a++;
            if (state.done[s.key] && state.done[s.key].B) b++;
        });
        var A = nm('A'), B = nm('B');
        if (!a && !b) return 'لسه محدش بدأ النهاردة. أول واحد يبدأ، هبزهر له.';
        if (a && !b) return A + ' بدأ النهاردة، و' + B + ' لسه. السكوت ده أنا بحسّه.';
        if (b && !a) return B + ' سبقتك يا ' + A + '. حاجة واحدة بس وتلحقها.';
        if (a + b === SLOTS.length * 2) return 'خلصتوا الخمسة. النهاردة يوم كامل، والنبتة كبرت شوية معاكم.';
        return 'بقتوا الاتنين هنا النهاردة. ناقص ' + (SLOTS.length * 2 - a - b) + ' لمسات وأنا بكمل يومي مبسوطة.';
    }

    /* ---------- render ---------- */

    function render() {
        var rootEl = $('tg-root');
        if (!rootEl) return;
        var fresh = currentNames();
        if (fresh.A || fresh.B) state.names = fresh;
        rootEl.textContent = '';

        if (!state.vault) {
            rootEl.appendChild(el('p', 'tg-note', tr('signInToOpen')));
            return;
        }

        if (state.error) {
            rootEl.appendChild(el('p', 'tg-note tg-error', state.error + ' ' + tr('nothingLost')));
        }

        rootEl.appendChild(todayCard());
        rootEl.appendChild(roundCard());
        rootEl.appendChild(bankCard());

    }

    function todayCard() {
        var card = el('div', 'tg-card');
        var head = el('div', 'tg-head');
        var left = el('div', '');
        left.appendChild(el('span', 'zk-eyebrow', tr('eyebrowToday')));
        left.appendChild(el('h3', 'tg-title', tr('titleFive')));
        head.appendChild(left);

        /* The card lists five things, so the number on it counts five things.
           It used to count the ten ticks (five things times two people) and
           read "0 of 10 done" over a list of five, which looks like half the
           day has gone missing. A thing is done when both of you have marked
           it - the same bar the plant's own line below uses. */
        var thingsDone = 0;
        SLOTS.forEach(function (s) {
            var d = state.done[s.key] || {};
            if (d.A && d.B) thingsDone++;
        });
        head.appendChild(el('span', 'tg-pill', tr('doneOf', { done: thingsDone, total: SLOTS.length })));
        var badge = $('tg-tab-count');
        if (badge) badge.textContent = thingsDone + '/' + SLOTS.length;
        card.appendChild(head);

        var line = el('p', 'tg-plantline');
        line.setAttribute('dir', 'rtl');
        line.textContent = plantLine();
        line.setAttribute('dir', 'rtl');
        card.appendChild(line);

        var list = el('div', 'tg-rows');
        SLOTS.forEach(function (slot) {
            var item = itemById(state.set[slot.key]);
            var row = el('div', 'tg-row');
            var head2 = el('div', 'tg-rowhead');
            var textWrap = el('div', 'tg-rowtext');
            textWrap.appendChild(el('b', '', tr(slot.label)));
            var answerSide = (state.round && state.round.guessSide === 'A') ? 'B' : 'A';
            /* One grey line per row. When an item is drawn, that line is the
               item itself; when none is drawn yet, the instruction line below
               already says what the row wants, so there is nothing to add. */
            if (item) {
                var q = el('em', '', text(item, slot.key === 'game' ? answerSide : 'B'));
                q.setAttribute('dir', 'rtl');
                textWrap.appendChild(q);
            }
            head2.appendChild(textWrap);

            var chips = el('div', 'tg-chips');
            ['A', 'B'].forEach(function (s) {
                var on = state.done[slot.key] && state.done[slot.key][s];
                var chip = el('button', 'tg-chip' + (on ? ' is-on' : ''), on ? '✓' : initial(s));
                chip.type = 'button';
                chip.title = nameOf(s);
                chip.setAttribute('aria-label', nameOf(s) + (on ? ' done' : ' not done'));
                chip.addEventListener('click', function () { toggleDone(slot.key, s); });
                chips.appendChild(chip);
            });
            head2.appendChild(chips);
            row.appendChild(head2);

            /* One plain line saying what this row wants, then one button that
               starts it. The row used to be a title, a sentence and two
               checkboxes: nothing on it said "tap here", so a first-time
               customer could not tell how to do any of the five. */
            var needKey = 'need' + slot.key.charAt(0).toUpperCase() + slot.key.slice(1);
            row.appendChild(el('p', 'tg-need', tr(needKey)));

            var actType = item ? item.t : '';
            /* with no item drawn yet the slot still knows what it will ask for:
               the challenge and the bonus are photo or make-something, the game
               is a round, the question is written. The label follows the slot,
               not an empty item. */
            var actLabel = (actType === 'photo' || (!item && (slot.key === 'challenge' || slot.key === 'bonus'))) ? tr('actPhoto')
                : (slot.key === 'game' || actType === 'guessing') ? tr('actPlay')
                : (slot.key === 'surprise') ? tr('actDraw')
                : tr('actWrite');
            var act = el('button', 'tg-btn tg-btn-soft', actLabel);
            act.type = 'button';
            act.setAttribute('data-zk-act', slot.key);
            act.addEventListener('click', function () {
                if (slot.key === 'surprise') { drawSurprise(); return; }
                if (actType === 'photo' && window.FileReader) {
                    /* the camera first: on a phone this opens straight into it */
                    var pick = document.createElement('input');
                    pick.type = 'file';
                    pick.accept = 'image/*';
                    pick.setAttribute('capture', 'environment');
                    pick.style.display = 'none';
                    pick.addEventListener('change', function () {
                        var side = currentSide();
                        toggleDone(slot.key, side);
                        if (pick.parentNode) pick.parentNode.removeChild(pick);
                    });
                    document.body.appendChild(pick);
                    pick.click();
                    return;
                }
                var round = document.getElementById('tg-round');
                if (round) round.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            row.appendChild(act);
            list.appendChild(row);
        });
        card.appendChild(list);

        var surprise = el('button', 'tg-btn tg-btn-rose tg-btn-wide', tr('surpriseMe'));
        surprise.type = 'button';
        surprise.addEventListener('click', drawSurprise);
        card.appendChild(surprise);

        var used = Object.keys(state.used).length;
        card.appendChild(el('p', 'tg-note', tr('usedOf', { used: used, total: allItems().length })));
        return card;
    }

    function roundCard() {
        var card = el('div', 'tg-card');
        card.id = 'tg-round';
        var head = el('div', 'tg-head');
        var left = el('div', '');
        left.appendChild(el('span', 'zk-eyebrow', tr('quickGame')));
        left.appendChild(el('h3', 'tg-title', tr('titleWhoKnows')));
        head.appendChild(left);
        var round = state.round || { id: '', q: null, guessSide: 'A', flags: {}, result: null };
        var guessSide = round.guessSide;
        var answerSide = guessSide === 'A' ? 'B' : 'A';
        head.appendChild(el('span', 'tg-pill', tr('aboutName', { name: nm(answerSide) })));
        card.appendChild(head);
        var item = itemById(round.q || state.set.game);
        var guesser = nm(guessSide);
        var answerer = nm(answerSide);

        var intro = el('p', 'tg-who');
        intro.textContent = tidy(tr('intro', { guesser: guesser, answerer: answerer }));
        intro.setAttribute('dir', 'ltr');
        card.appendChild(intro);

        var q = el('p', 'tg-question');
        q.textContent = item ? text(item, answerSide) : tr('roundOpens');
        q.setAttribute('dir', (item && item.ar) ? 'rtl' : 'ltr');
        card.appendChild(q);

        var sealedA = round.flags && round.flags[guessSide] === true;
        var sealedB = round.flags && round.flags[answerSide] === true;

        if (round.result) {
            card.appendChild(answerBlock(tr('guessWrittenBy', { name: guesser }), round.result.a));
            card.appendChild(answerBlock(tr('trueAnswerFrom', { name: answerer }), round.result.b));
            var verdict = el('div', 'tg-verdict' + (round.result.match ? ' is-match' : ''));
            verdict.appendChild(el('b', '', round.result.match ? tr('pointTo', { name: guesser }) : tr('noPoint')));
            verdict.appendChild(el('p', '', round.result.match
                ? tr('verdictMatch', { guesser: guesser, answerer: answerer })
                : tr('verdictNoMatch')));
            card.appendChild(verdict);
            card.appendChild(el('p', 'tg-score', tr('points', { a: nm('A'), pa: state.points.A, b: nm('B'), pb: state.points.B })));
            return card;
        }

        if (!sealedA) {
            if (state.side !== guessSide) {
                /* Where does the answer get written? Here - and it says so out
                   loud instead of leaving a sentence where a field should be.
                   The box is drawn where it will open, closed until it is this
                   side's turn, so nobody has to hunt for it or guess. */
                card.appendChild(el('p', 'tg-note', tr('waitingForGuess', { name: guesser })));
                card.appendChild(field(tr('yourTrueAnswer'), 'tg-answer-waiting', tr('yourTrueAnswer'), sealAnswer, { locked: true }));
                return card;
            }
            card.appendChild(field(tr('yourGuessAbout', { name: answerer }), 'tg-guess', tr('yourGuess'), sealGuess));
            return card;
        }

        if (!sealedB) {
            if (state.side !== answerSide) {
                var sealed = el('div', 'tg-sealed');
                sealed.appendChild(el('b', '', tr('guessSealed')));
                sealed.appendChild(el('p', '', tr('guessHidden', { answerer: answerer })));
                card.appendChild(sealed);
                return card;
            }
            card.appendChild(el('p', 'tg-note', tr('guessSealedNote', { guesser: guesser })));
            card.appendChild(field(tr('yourTrueAnswer'), 'tg-answer', tr('yourTrueAnswer'), sealAnswer));
            return card;
        }

        card.appendChild(el('p', 'tg-note', tr('bothSealed')));
        return card;
    }

    function answerBlock(label, value) {
        var box = el('div', 'tg-answerbox');
        box.appendChild(el('span', 'tg-answerlabel', label));
        var p = el('p', '', value || '');
        p.setAttribute('dir', 'rtl');
        box.appendChild(p);
        return box;
    }

    function field(label, id, placeholder, submit, opts) {
        var locked = !!(opts && opts.locked);
        var wrap = el('div', 'tg-field' + (locked ? ' is-locked' : ''));
        wrap.appendChild(el('label', 'tg-label', label));
        var input = el('input', 'tg-input');
        input.id = id;
        input.type = 'text';
        input.maxLength = 160;
        input.placeholder = placeholder;
        input.setAttribute('dir', 'rtl');
        if (locked) {
            input.disabled = true;
            input.setAttribute('aria-disabled', 'true');
        }
        wrap.appendChild(input);
        var btn = el('button', 'tg-btn tg-btn-rose tg-btn-wide', locked ? tr('waiting') : tr('sealIt'));
        btn.type = 'button';
        if (locked) {
            btn.disabled = true;
            btn.setAttribute('aria-disabled', 'true');
        }
        btn.addEventListener('click', function () {
            if (!input.value.trim()) return;
            btn.disabled = true;
            submit(input.value);
        });
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && input.value.trim()) {
                btn.disabled = true;
                submit(input.value);
            }
        });
        wrap.appendChild(btn);
        wrap.appendChild(el('p', 'tg-note', tr('sealedHint')));
        return wrap;
    }

    function bankCard() {
        var card = el('div', 'tg-card');
        var head = el('div', 'tg-head');
        var left = el('div', '');
        left.appendChild(el('span', 'zk-eyebrow', tr('theBank')));
        left.appendChild(el('h3', 'tg-title', tr('questionsTypes', { n: allItems().length })));
        head.appendChild(left);
        card.appendChild(head);
        card.appendChild(el('p', 'tg-note', tr('byHand')));

        var form = el('div', 'tg-form');
        var select = el('select', 'tg-input');
        Object.keys(TYPE_AR).forEach(function (t) {
            var opt = el('option', '', tr('type' + TYPE_AR[t]));
            opt.value = t;
            if (t === 'question') opt.selected = true;
            select.appendChild(opt);
        });
        form.appendChild(select);
        var ar = el('input', 'tg-input');
        ar.type = 'text';
        ar.placeholder = 'السؤال بالعربي';
        ar.setAttribute('dir', 'rtl');
        form.appendChild(ar);
        var en = el('input', 'tg-input');
        en.type = 'text';
        en.placeholder = tr('sameQuestionEn');
        form.appendChild(en);
        var add = el('button', 'tg-btn tg-btn-soft', tr('addToBank'));
        add.type = 'button';
        add.addEventListener('click', function () {
            if (!ar.value.trim()) return;
            addOwn(select.value, ar.value, en.value);
            ar.value = '';
            en.value = '';
        });
        form.appendChild(add);
        card.appendChild(form);

        if (state.history.length) {
            card.appendChild(el('span', 'zk-eyebrow tg-gap', tr('roundsSoFar')));
            state.history.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 5).forEach(function (h) {
                var row = el('div', 'tg-history');
                row.appendChild(el('b', '', h.match ? 'A point' : 'No point'));
                row.appendChild(el('p', '', (h.a || '') + ' · ' + (h.b || '')));
                card.appendChild(row);
            });
        }
        return card;
    }

    /* ---------- boot ---------- */

    function boot() {
        if (state.ready) return;
        var mount = $('tg-root');
        if (!mount) return;
        if (typeof firebase === 'undefined' || !firebase.database) return;

        state.vault = currentVault();
        state.side = currentSide();
        state.names = currentNames();
        state.day = dayKey();
        if (!state.vault) { render(); return; }

        db = firebase.database();
        state.ready = true;
        startListening();
        render();
        /* a room left open past midnight turns over on its own */
        setInterval(checkDay, 60000);
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) checkDay();
        });
    }

    var tries = 0;
    var timer = setInterval(function () {
        tries++;
        boot();
        if (state.ready || tries > 40) clearInterval(timer);
    }, 500);

    document.addEventListener('DOMContentLoaded', boot);
    /* the room's language changed: our labels follow it at once, without
       waiting for the next open */
    document.addEventListener('athar:lang', function () {
        try { render(); } catch (e) { }
    });
    window.addEventListener('athar:names', function () {
        state.names = currentNames();
        render();
    });
    window.AtharTogether = {
        boot: boot,
        state: state,
        checkDay: checkDay,
        refresh: function () { state.names = currentNames(); state.side = currentSide(); state.vault = currentVault(); render(); }
    };
})();
