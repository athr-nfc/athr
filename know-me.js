/* ==========================================================================
   ATHAR · Know Me

   The first introduction: the questions in the bank, in five small groups, asked by the
   plant, one at a time. Every answer can be skipped and every answer can be
   changed later, and none of them is ever shown to the other side.

   Privacy is not a promise this file makes; it is a shape of the database.
   The answers live at knowme/<vault>/<side>, and the rules there let only that
   side's own sign-in read or write it - the partner has no read at any depth,
   not even after both have answered. The only thing the other side can see is
   knowme_meta/<vault>/<side>, which says "started" or "finished" and how many,
   never what.

   If those rules are not deployed yet the write is refused, and the answers
   stay on this device instead of being lost - with a line that says so, so
   nobody is told their words are private in the cloud when they are not.

   What a person writes is theirs: it is stored as typed, shown as typed, and
   never translated. Only our own words - the questions, the buttons, the
   plant's lines - follow the room's language.
   ========================================================================== */
(function () {
    'use strict';

    var GROUPS = window.ATHAR_KNOWME_GROUPS || [];
    var BANK = window.ATHAR_KNOWME_BANK || [];
    var TOTAL = BANK.length;

    var T = {
        ar: {
            cardTitle: 'النبتة تتعرف عليك',
            cardTitleGo: 'كمّل من حيث ما وقفت',
            cardTitleDone: 'النبتة بقت تعرفك',
            cardEyebrow: 'التعارف',
            cardNew: '{total} سؤال، خمس مجموعات صغيرة، وأي سؤال ينفع يتخطى.',
            cardStarted: 'بدأت التعارف · {n} من {total}',
            cardDone: 'النبتة بقت تعرفك · {n} من {total}',
            cardBtnNew: 'نبدأ',
            cardBtnGo: 'نكمل',
            cardBtnDone: 'إجاباتي',
            partnerStarted: 'الطرف التاني بدأ التعارف',
            partnerDone: 'الطرف التاني خلّص التعارف',
            introEyebrow: 'التعارف',
            ofTotal: '{n} من {total}',
            introTitle: 'قبل ما نبدأ',
            introLine1: '{total} سؤال، مقسومين على خمس مجموعات صغيرة، عشان ميبقاش شكل استمارة.',
            introLine2: 'إجاباتك مش هتظهر للطرف التاني. مفيش حاجة منها هتوصله، وأنا مش هحكي.',
            introLine3: 'أي سؤال ينفع يتخطى، وأي إجابة ينفع تتعدّل بعدين.',
            introStart: 'يلا نبدأ',
            introLater: 'مش دلوقتي',
            groupOf: 'المجموعة {g} من ٥',
            qOf: 'سؤال {i} من {n}',
            next: 'التالي',
            skip: 'تخطي',
            freeLabel: 'أو اكتب بكلمتك',
            freePh: 'لو مش موجود فوق، اكتبه هنا',
            olderKept: 'إجاباتك القديمة لسه محفوظة زي ما هي. دي المجموعة الجديدة، أقصر، وأي سؤال فيها ينفع يتخطى.',
            back: 'رجوع',
            save: 'حفظ',
            picked: '{n} إجابة مختارة',
            pickUpTo: 'اختار لحد {n}',
            scaleHint: 'من ١ لـ ٥',
            openPh: 'اكتب براحتك…',
            groupDoneTitle: 'خلصت {g}',
            groupDoneLine: 'وصلت {n} من {total}. لو تعبان خد نفسك، وإحنا مش مستعجلين.',
            groupDoneNext: 'نكمّل المجموعة اللي بعدها',
            groupDoneLater: 'مش دلوقتي',
            allDoneTitle: 'بقيت أعرفك شوية',
            allDoneLine: 'شكراً إنك حكيتلي. إجاباتك عندي، ومش هتطلع من هنا.',
            allDoneNote: 'أي إجابة ينفع تتعدّل في أي وقت.',
            allDoneBtn: 'إجاباتي',
            allDoneClose: 'تمام',
            profileTitle: 'إجاباتي',
            profileSub: 'دي إجاباتك. مفيش حد تاني بيشوفها.',
            profileEmpty: 'لسه مفيش إجابات.',
            profileEdit: 'تعديل',
            profileAnswerEmpty: 'سؤالك اللي فوّتته',
            profileSkipped: 'فوّتته',
            profileDelete: 'مسح كل إجاباتي',
            profileDeleteSure: 'متأكد؟ مش هينفع نرجّعها.',
            profileDeleteYes: 'أيوه',
            profileDeleteNo: 'لأ، سيبها',
            profileDeleted: 'اتمسحت. لو حبيت تبدأ تاني أنا هنا.',
            sealTitle: 'الخصوصية',
            sealLine: 'إجاباتك في مكان، والطرف التاني مالوش طريق ليه.',
            sealBtn: 'نجرّب نتأكد',
            sealChecking: 'بجرّب أقرا إجابات الطرف التاني…',
            sealOk: 'جرّبت أقرا إجابات الطرف التاني، والقراءة اترفضت. مقدرتش أشوف حاجة.',
            sealBad: 'المشكلة: قدرت أقرا إجابات الطرف التاني. لازم نوقف ونصلّح ده قبل أي حاجة.',
            sealUnknown: 'معرفتش أتأكد دلوقتي ({why}).',
            localOnly: 'إجاباتك محفوظة على الجهاز ده. لسه محتاجة تفعيل في الداتابيز عشان تتحفظ في مكانها.',
            guest: 'الكارت ده للفرجة بس · التعارف بيتكتب من صفحتكم',
            close: 'اقفل',
            partnerLine: 'مش هتظهر للطرف التاني',
            nameYou: 'انت'
        },
        en: {
            cardTitle: 'Let the plant get to know you',
            cardTitleGo: 'Carry on where you left off',
            cardTitleDone: 'The plant knows you now',
            cardEyebrow: 'Know me',
            cardNew: '{total} questions, five small groups, and any of them can be skipped.',
            cardStarted: 'Started · {n} of {total}',
            cardDone: 'The plant knows you now · {n} of {total}',
            cardBtnNew: 'Start',
            cardBtnGo: 'Carry on',
            cardBtnDone: 'My answers',
            partnerStarted: 'They have started',
            partnerDone: 'They have finished',
            introEyebrow: 'Know me',
            ofTotal: '{n} of {total}',
            introTitle: 'Before we start',
            introLine1: '{total} questions, split into five small groups, so it never feels like a form.',
            introLine2: 'Your answers are not shown to the other side. They will not learn anything from them, and I will not tell them.',
            introLine3: 'You can skip any question, and change any answer later.',
            introStart: "Let's start",
            introLater: 'Not now',
            groupOf: 'Group {g} of 5',
            qOf: 'Question {i} of {n}',
            next: 'Next',
            skip: 'Skip',
            freeLabel: 'Or say it your own way',
            freePh: 'If none of these fit, write it here',
            olderKept: 'Your earlier answers are still here, untouched. This is the new, shorter set, and any question in it can be skipped.',
            back: 'Back',
            save: 'Save',
            picked: '{n} picked',
            pickUpTo: 'Pick up to {n}',
            scaleHint: '1 to 5',
            openPh: 'In your own words…',
            groupDoneTitle: 'That is {g} done',
            groupDoneLine: 'You are at {n} of {total}. Rest if you want to, there is no hurry.',
            groupDoneNext: 'On to the next group',
            groupDoneLater: 'I will come back later',
            allDoneTitle: 'I know you a little now',
            allDoneLine: 'Thank you for telling me. Your answers stay with me, and they do not leave this room.',
            allDoneNote: 'You can change any answer, any time.',
            allDoneBtn: 'My answers',
            allDoneClose: 'Done',
            profileTitle: 'My answers',
            profileSub: 'These are yours. Nobody else sees them.',
            profileEmpty: 'Nothing answered yet.',
            profileEdit: 'Edit',
            profileAnswerEmpty: 'You skipped this one',
            profileSkipped: 'Skipped',
            profileDelete: 'Delete all my answers',
            profileDeleteSure: 'Sure? This cannot be undone.',
            profileDeleteYes: 'Yes, delete',
            profileDeleteNo: 'No, keep them',
            profileDeleted: 'Gone. Whenever you want to start again, I am here.',
            sealTitle: 'Privacy',
            sealLine: 'Your answers sit somewhere the other side has no way into.',
            sealBtn: 'Check it yourself',
            sealChecking: 'Trying to read the other side’s answers…',
            sealOk: 'I tried to read the other side’s answers and the read was refused. I could not see a thing.',
            sealBad: 'Problem: I could read the other side’s answers. We stop and fix this before anything else.',
            sealUnknown: 'Could not check just now ({why}).',
            localOnly: 'Your answers are saved on this device. They still need the database switched on to be kept in their place.',
            guest: 'This card is for reading · the quiz is written from your own page',
            close: 'Close',
            partnerLine: 'They will not see your answers',
            nameYou: 'You'
        }
    };

    var state = {
        vault: '',
        side: 'A',
        lang: 'ar',
        screen: 'intro',
        g: 0,          // group index in the flow
        i: 0,          // question index inside the group
        editId: null,  // when a single question is opened from the profile
        answers: {},   // qid -> {t, v, at}
        meta: { done: false, n: 0 },
        other: { done: false, n: 0, seen: false },
        localOnly: false,
        guest: false,
        busy: false,
        seal: '',      // '', 'checking', 'ok', 'bad', 'unknown'
        sealWhy: '',
        deleting: false,
        note: ''
    };

    var el = {};       // the sheet's own nodes
    var partnerWatcher = null;

    /* ---------- small helpers ---------- */

    function $(id) { return document.getElementById(id); }
    /* The room counts in its own numerals: "٢٠ من ٢٠", never "20 من 20" beside
       an Arabic ٧ in the line above. Applied to the finished sentence, so every
       number that lands inside an Arabic one is converted, not only the ones a
       string happens to spell out. */
    var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    function arDigits(v) {
        return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; });
    }
    function t(key, vars) {
        var lang = state.lang === 'en' ? 'en' : 'ar';
        var table = T[lang] || T.ar;
        var s = table[key] != null ? table[key] : (T.ar[key] != null ? T.ar[key] : key);
        if (vars) {
            Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
        }
        if (lang === 'ar') s = arDigits(s);
        return s;
    }
    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function isArabicLine(s) {
        var str = String(s == null ? '' : s);
        var ar = (str.match(/[\u0600-\u06FF]/g) || []).length;
        var la = (str.match(/[A-Za-z]/g) || []).length;
        return ar > 0 && la === 0;
    }
    function dirAttr(s) { return isArabicLine(s) ? ' dir="rtl"' : ' dir="auto"'; }

    /* One language per screen. The card follows the room it sits in, and the
       room's own switch is the only thing that decides which language that is:
       if the switch is on the page (ZK_I18N, the Arabic room walker, or its
       picker) the card follows it in both directions. If it is not there yet,
       the room is the English-only room it has been since Dec 17, so the card
       is English too - an Arabic card under "Sweet notes" and "Say hello" is
       the mix he objects to. */
    /* What the room actually reads as, measured on the room's own chrome: the
       tab labels are the one string every version of the room carries and the
       switch translates. This beats guessing from a global or an attribute,
       which can disagree with what is on the screen. */
    function roomIsArabic() {
        try {
            var tab = document.getElementById('zk-tab-btn-space');
            var txt = tab ? tab.textContent : '';
            return /[\u0600-\u06FF]/.test(txt);
        } catch (e) { return false; }
    }

    function roomHasSwitch() {
        try { if (window.ZK_I18N) return true; } catch (e) { }
        try { if (typeof window.zkRoomArabic === 'function') return true; } catch (e) { }
        try { if (document.getElementById('zk-lang-pick')) return true; } catch (e) { }
        return false;
    }

    function langKey() { return 'zk_knowme_lang_' + (state.vault || 'vault') + '_' + state.side; }

    function readLang() {
        /* an explicit choice made in this sheet outranks the room: he asked for
           both languages, and the page he is looking at has no switch of its own */
        try {
            var mine = localStorage.getItem(langKey());
            if (mine === 'ar' || mine === 'en') return mine;
        } catch (e) { }
        return roomIsArabic() ? 'ar' : 'en';
    }

    function vaultId() {
        var vid = null;
        try {
            if (window.SanctuaryEngine && typeof window.SanctuaryEngine.getActiveUID === 'function') {
                vid = window.SanctuaryEngine.getActiveUID();
            }
        } catch (e) { vid = null; }
        if (!vid) { try { vid = window.currentUser || null; } catch (e) { vid = null; } }
        if (!vid || vid === 'undefined' || vid === 'null' || vid === 'guest') return '';
        return String(vid);
    }

    function mySide() {
        try { return (window.currentSide === 'B') ? 'B' : 'A'; } catch (e) { return 'A'; }
    }
    function otherSide() { return mySide() === 'A' ? 'B' : 'A'; }

    function db() {
        try {
            if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return null;
            return firebase.database();
        } catch (e) { return null; }
    }

    function isGuest() {
        try {
            var s = JSON.parse(localStorage.getItem('zekra_session_id') || 'null');
            return !!(s && String(s.role || '').toLowerCase() === 'guest');
        } catch (e) { return false; }
    }

    /* ---------- storage ---------- */

    function draftKey() { return 'zk_knowme_' + (state.vault || 'vault') + '_' + state.side; }
    function seenKey() { return 'zk_knowme_seen_' + (state.vault || 'vault') + '_' + state.side; }

    function loadDraft() {
        try {
            var raw = JSON.parse(localStorage.getItem(draftKey()) || 'null');
            if (raw && raw.answers && typeof raw.answers === 'object') return raw.answers;
        } catch (e) { }
        return {};
    }
    function saveDraft() {
        try {
            localStorage.setItem(draftKey(), JSON.stringify({ answers: state.answers, at: Date.now() }));
        } catch (e) { /* private mode: the session still works, nothing is kept */ }
    }

    function privateRef() {
        var d = db();
        if (!d || !state.vault) return null;
        return d.ref('knowme/' + state.vault + '/' + state.side);
    }
    function metaRef(side) {
        var d = db();
        if (!d || !state.vault) return null;
        return d.ref('knowme_meta/' + state.vault + '/' + (side || state.side));
    }

    /* Only the questions in the bank count. A couple who answered the older
       fifty still has every one of those answers in their own folder, but
       they are not part of this set and must not read as "50 of 20". */
    function answeredCount() {
        var n = 0;
        BANK.forEach(function (q) { if (state.answers[q.id]) n++; });
        return n;
    }

    /* answers that belong to the older set, kept untouched */
    function hasOlderAnswers() {
        var ids = {};
        BANK.forEach(function (q) { ids[q.id] = true; });
        return Object.keys(state.answers).some(function (k) { return !ids[k]; });
    }

    function loadAnswers() {
        state.answers = loadDraft();
        var ref = privateRef();
        if (!ref) { state.localOnly = true; paint(); paintCard(); return; }
        ref.once('value').then(function (snap) {
            var v = snap && snap.val();
            var remote = (v && v.answers && typeof v.answers === 'object') ? v.answers : {};
            /* the remote copy wins where it exists; a draft answer that never
               reached the database is kept rather than thrown away */
            Object.keys(remote).forEach(function (k) { state.answers[k] = remote[k]; });
            state.localOnly = false;
            saveDraft();
            /* answers written while the rules were not deployed yet live only on
               this device; now that the database takes them, they go up rather
               than staying behind */
            Object.keys(state.answers).forEach(function (k) {
                if (!remote[k] && state.answers[k]) {
                    try { ref.child('answers/' + k).set(state.answers[k]).catch(function () { }); } catch (e) { }
                }
            });
            paint();
            /* the card is the first thing seen in the Plant tab, and it was
               painted before the answers arrived: repaint it with the real
               count instead of leaving "Start" on a finished profile */
            paintCard();
        }).catch(function () {
            /* refused: the rules for this node are not deployed yet, or this
               session is a guest. Keep what is on the device and say so. */
            state.localOnly = true;
            paint();
            paintCard();
        });
    }

    function writeMeta() {
        var ref = metaRef();
        if (!ref) return;
        var n = answeredCount();
        try {
            ref.set({ done: n >= TOTAL, n: n, at: Date.now() }).catch(function () { });
        } catch (e) { }
    }

    function saveAnswer(qid, type, value) {
        var row = { t: type, v: value, at: Date.now() };
        state.answers[qid] = row;
        saveDraft();
        var ref = privateRef();
        if (ref) {
            try {
                ref.child('answers/' + qid).set(row).then(function () {
                    if (state.localOnly) { state.localOnly = false; paint(); }
                }).catch(function () {
                    if (!state.localOnly) { state.localOnly = true; paint(); }
                });
            } catch (e) { state.localOnly = true; }
        } else {
            state.localOnly = true;
        }
        writeMeta();
    }

    function deleteAll() {
        state.answers = {};
        saveDraft();
        var ref = privateRef();
        if (ref) { try { ref.child('answers').remove().catch(function () { }); } catch (e) { } }
        writeMeta();
    }

    /* ---------- the bank ---------- */

    function itemsOf(gKey) {
        return BANK.filter(function (q) { return q.g === gKey; });
    }
    function groupByKey(k) {
        for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].k === k) return GROUPS[i];
        return { k: k, ar: k, en: k };
    }
    function qText(q) { return state.lang === 'en' ? (q.en || q.ar) : (q.ar || q.en); }
    function oText(o) { return state.lang === 'en' ? (o.en || o.ar) : (o.ar || o.en); }
    function gName(g) { return state.lang === 'en' ? (g.en || g.ar) : (g.ar || g.en); }

    function answerLabel(q, row) {
        if (!row || row.v == null || row.v === '') return '';
        /* a free answer is written as ~their words, so it is never mistaken
           for an option key */
        if (typeof row.v === 'string' && row.v.charAt(0) === '~') return row.v.slice(1);
        if (q.t === 'scale') return String(row.v) + ' / 5';
        if (q.t === 'many') {
            var keys = String(row.v).split(',').filter(Boolean);
            return keys.map(function (k) {
                if (k.charAt(0) === '~') return k.slice(1);
                var found = (q.o || []).filter(function (o) { return o.k === k; })[0];
                return found ? oText(found) : k;
            }).join(' · ');
        }
        if (q.t === 'open') return String(row.v);
        var hit = (q.o || []).filter(function (o) { return o.k === row.v; })[0];
        return hit ? oText(hit) : String(row.v);
    }

    /* ---------- the card in the plant tab ---------- */

    function paintCard() {
        var host = $('zk-knowme-mount');
        if (!host) return;
        var n = answeredCount();
        var done = n >= TOTAL;
        var started = n > 0;
        var line = !started ? t('cardNew', { total: TOTAL }) : (done ? t('cardDone', { n: n, total: TOTAL }) : t('cardStarted', { n: n, total: TOTAL }));
        /* The heading has to say the same thing as the line under it. It used
           to say "Let the plant get to know you" over "The plant knows you now
           · 50 of 50" - a card that argues with itself. Three states, the same
           three the line has. */
        var title = !started ? t('cardTitle') : (done ? t('cardTitleDone') : t('cardTitleGo'));
        var btn = !started ? t('cardBtnNew') : (done ? t('cardBtnDone') : t('cardBtnGo'));
        var partner = '';
        if (state.other && state.other.seen) partner = state.other.done ? t('partnerDone') : t('partnerStarted');

        host.innerHTML =
            '<div class="zk-km-card" id="zk-km-card" dir="' + (state.lang === 'ar' ? 'rtl' : 'ltr') + '">' +
            '<div class="zk-km-card-top">' +
            '<span class="zk-km-card-orb" aria-hidden="true">🌱</span>' +
            '<div class="zk-km-card-copy">' +
            '<span class="zk-eyebrow">' + esc(t('cardEyebrow')) + '</span>' +
            '<h3 class="zk-km-card-title">' + esc(title) + '</h3>' +
            '<p class="zk-km-card-line"' + dirAttr(line) + '>' + esc(line) + '</p>' +
            '</div>' +
            '</div>' +
            '<div class="zk-km-card-foot">' +
            '<button type="button" class="zk-btn-rose" id="zk-km-open">' + esc(btn) + '</button>' +
            (partner ? '<span class="zk-km-card-partner">' + esc(partner) + '</span>' : '<span class="zk-km-card-partner">' + esc(t('partnerLine')) + '</span>') +
            '</div>' +
            '</div>';

        var open = $('zk-km-open');
        if (open) open.addEventListener('click', function () { openSheet(answeredCount() ? (answeredCount() >= TOTAL ? 'profile' : 'flow') : 'intro'); });
        try { if (window.Plant && window.Plant.refreshCard) window.Plant.refreshCard(); } catch (e) { }
    }

    /* ---------- the sheet ---------- */

    function buildSheet() {
        if ($('zk-knowme')) return;
        var wrap = document.createElement('div');
        wrap.id = 'zk-knowme';
        wrap.className = 'zk-knowme';
        wrap.hidden = true;
        wrap.innerHTML =
            '<div class="zk-km-sheet" role="dialog" aria-modal="true" aria-labelledby="zk-km-title">' +
            '<header class="zk-km-head">' +
            '<button type="button" class="zk-km-icon-btn" id="zk-km-back" aria-label="Back"><i class="ri-arrow-left-line"></i></button>' +
            '<div class="zk-km-progress" id="zk-km-progress"><span class="zk-km-progress-text" id="zk-km-progress-text"></span><span class="zk-km-progress-track"><i id="zk-km-progress-fill"></i></span></div>' +
            '<button type="button" class="zk-km-lang-btn" id="zk-km-lang" aria-label="Language"></button>' +
            '<button type="button" class="zk-km-icon-btn" id="zk-km-close" aria-label="Close"><i class="ri-close-line"></i></button>' +
            '</header>' +
            '<div class="zk-km-body" id="zk-km-body"></div>' +
            '</div>';
        document.body.appendChild(wrap);
        el.wrap = wrap;
        el.body = $('zk-km-body');
        el.back = $('zk-km-back');
        el.close = $('zk-km-close');
        el.progText = $('zk-km-progress-text');
        el.progFill = $('zk-km-progress-fill');
        el.prog = $('zk-km-progress');

        el.close.addEventListener('click', closeSheet);
        el.lang = $('zk-km-lang');
        el.lang.addEventListener('click', function () {
            var next = (readLang() === 'ar') ? 'en' : 'ar';
            try { localStorage.setItem(langKey(), next); } catch (e) { }
            state.lang = next;
            paint();
            paintCard();
        });
        el.back.addEventListener('click', goBack);
        wrap.addEventListener('click', function (ev) {
            if (ev.target === wrap) closeSheet();
        });
    }

    function openSheet(screen) {
        buildSheet();
        el.wrap.hidden = false;
        document.documentElement.classList.add('zk-km-open');
        state.screen = screen || 'intro';
        if (state.screen === 'flow') {
            var at = firstUnanswered();
            state.g = at.g; state.i = at.i; state.editId = null;
        }
        try { localStorage.setItem(seenKey(), '1'); } catch (e) { }
        paint();
    }

    function closeSheet() {
        if (el.wrap) el.wrap.hidden = true;
        document.documentElement.classList.remove('zk-km-open');
        paintCard();
    }

    function firstUnanswered() {
        for (var gi = 0; gi < GROUPS.length; gi++) {
            var items = itemsOf(GROUPS[gi].k);
            for (var qi = 0; qi < items.length; qi++) {
                if (!state.answers[items[qi].id]) return { g: gi, i: qi };
            }
        }
        return { g: GROUPS.length - 1, i: itemsOf(GROUPS[GROUPS.length - 1].k).length - 1 };
    }

    function goBack() {
        if (state.editId) { state.editId = null; state.screen = 'profile'; paint(); return; }
        if (state.screen === 'flow') {
            if (state.i > 0) { state.i--; paint(); return; }
            if (state.g > 0) { state.g--; state.i = itemsOf(GROUPS[state.g].k).length - 1; paint(); return; }
            state.screen = 'intro'; paint(); return;
        }
        if (state.screen === 'profile' || state.screen === 'alldone') { closeSheet(); return; }
        closeSheet();
    }

    function currentItem() {
        var g = GROUPS[state.g];
        if (!g) return null;
        var items = itemsOf(g.k);
        return items[state.i] || null;
    }

    function paint() {
        if (!el.body) return;
        state.lang = readLang();
        var n = answeredCount();
        el.progText.textContent = t('ofTotal', { n: n, total: TOTAL });
        if (el.lang) {
            el.lang.textContent = (state.lang === 'ar') ? 'EN' : 'عربي';
            el.lang.setAttribute('aria-label', (state.lang === 'ar') ? 'English' : 'العربية');
        }
        el.progFill.style.width = Math.max(2, Math.round((n / TOTAL) * 100)) + '%';
        el.prog.style.visibility = (state.screen === 'intro') ? 'hidden' : 'visible';
        el.back.style.visibility = (state.screen === 'intro') ? 'hidden' : 'visible';
        el.wrap.setAttribute('dir', state.lang === 'en' ? 'ltr' : 'rtl');

        if (state.screen === 'intro') return paintIntro();
        if (state.screen === 'flow') return paintQuestion();
        if (state.screen === 'groupdone') return paintGroupDone();
        if (state.screen === 'alldone') return paintAllDone();
        if (state.screen === 'profile') return paintProfile();
    }

    function paintIntro() {
        var partner = (state.other && state.other.seen) ? (state.other.done ? t('partnerDone') : t('partnerStarted')) : '';
        el.body.innerHTML =
            '<div class="zk-km-screen zk-km-intro">' +
            '<span class="zk-km-plant" aria-hidden="true">🌱</span>' +
            '<span class="zk-eyebrow">' + esc(t('introEyebrow')) + '</span>' +
            '<h2 class="zk-km-title" id="zk-km-title">' + esc(t('introTitle')) + '</h2>' +
            '<ul class="zk-km-points">' +
            '<li><span class="zk-km-dot"></span><p' + dirAttr(t('introLine1')) + '>' + esc(t('introLine1', { total: TOTAL })) + '</p></li>' +
            '<li><span class="zk-km-dot"></span><p' + dirAttr(t('introLine2')) + '>' + esc(t('introLine2')) + '</p></li>' +
            '<li><span class="zk-km-dot"></span><p' + dirAttr(t('introLine3')) + '>' + esc(t('introLine3')) + '</p></li>' +
            '</ul>' +
            (partner ? '<p class="zk-km-soft">' + esc(partner) + '</p>' : '') +
            (hasOlderAnswers() ? '<p class="zk-km-soft"' + dirAttr(t('olderKept')) + '>' + esc(t('olderKept')) + '</p>' : '') +
            (state.guest ? '<p class="zk-km-soft">' + esc(t('guest')) + '</p>' : '') +
            (state.localOnly ? '<p class="zk-km-note">' + esc(t('localOnly')) + '</p>' : '') +
            '<div class="zk-km-actions">' +
            '<button type="button" class="zk-btn-rose zk-km-wide" id="zk-km-start">' + esc(t('introStart')) + '</button>' +
            '<button type="button" class="zk-btn-cream zk-km-wide" id="zk-km-later">' + esc(t('introLater')) + '</button>' +
            '</div>' +
            '</div>';
        $('zk-km-start').addEventListener('click', function () {
            if (answeredCount() >= TOTAL) { state.screen = 'profile'; paint(); return; }
            var at = firstUnanswered();
            state.g = at.g; state.i = at.i; state.screen = 'flow'; paint();
        });
        $('zk-km-later').addEventListener('click', closeSheet);
    }

    function paintQuestion() {
        var q = currentItem();
        if (!q) { state.screen = 'alldone'; return paint(); }
        var g = groupByKey(q.g);
        var items = itemsOf(g.k);
        var row = state.answers[q.id] || null;
        var v = row ? row.v : null;
        var editing = !!state.editId;

        var localLine = state.localOnly
            ? '<p class="zk-km-note zk-km-note-top" id="zk-km-local">' + esc(t('localOnly')) + '</p>'
            : '';
        var head = localLine + '<div class="zk-km-qhead">' +
            '<span class="zk-eyebrow">' + esc(gName(g)) + '</span>' +
            '<span class="zk-km-qcount">' + esc(t('qOf', { i: state.i + 1, n: items.length })) + '</span>' +
            '</div>';

        var body = '<p class="zk-km-question"' + dirAttr(qText(q)) + '>' + esc(qText(q)) + '</p>';
        if (q.t === 'many' && q.hint) body += '<p class="zk-km-hint">' + esc(state.lang === 'en' ? q.hint.en : q.hint.ar) + '</p>';

        if (q.t === 'one' || q.t === 'story') {
            body += '<div class="zk-km-opts" data-role="one">' + (q.o || []).map(function (o) {
                var on = v === o.k;
                return '<button type="button" class="zk-km-opt' + (on ? ' is-on' : '') + '" data-k="' + esc(o.k) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span' + dirAttr(oText(o)) + '>' + esc(oText(o)) + '</span></button>';
            }).join('') + '</div>';
        } else if (q.t === 'many') {
            var picked = v ? String(v).split(',').filter(Boolean) : [];
            var max = q.max || 3;
            body += '<div class="zk-km-opts" data-role="many">' + (q.o || []).map(function (o) {
                var on = picked.indexOf(o.k) >= 0;
                return '<button type="button" class="zk-km-opt' + (on ? ' is-on' : '') + '" data-k="' + esc(o.k) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span' + dirAttr(oText(o)) + '>' + esc(oText(o)) + '</span><i class="ri-check-line zk-km-tick"></i></button>';
            }).join('') + '</div>' +
                '<p class="zk-km-hint" id="zk-km-many-state">' + esc(t('picked', { n: picked.length }) + ' · ' + t('pickUpTo', { n: max })) + '</p>';
        } else if (q.t === 'scale') {
            body += '<div class="zk-km-scale">' +
                '<div class="zk-km-scale-track">' + [1, 2, 3, 4, 5].map(function (n) {
                    var on = Number(v) === n;
                    return '<button type="button" class="zk-km-scale-btn' + (on ? ' is-on' : '') + '" data-n="' + n + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + n + '</button>';
                }).join('') + '</div>' +
                '<div class="zk-km-scale-ends"><span' + dirAttr(state.lang === 'en' ? q.lo.en : q.lo.ar) + '>' + esc(state.lang === 'en' ? q.lo.en : q.lo.ar) + '</span><span' + dirAttr(state.lang === 'en' ? q.hi.en : q.hi.ar) + '>' + esc(state.lang === 'en' ? q.hi.en : q.hi.ar) + '</span></div>' +
                '</div>';
        } else if (q.t === 'open') {
            var ph = state.lang === 'en' ? (q.ph && q.ph.en) || t('openPh') : (q.ph && q.ph.ar) || t('openPh');
            body += '<textarea class="zk-km-text" id="zk-km-text" rows="4" maxlength="400" placeholder="' + esc(ph) + '">' + esc(v || '') + '</textarea>';
        }

        /* Every closed question also takes a free answer: an option that is
           not there is not a reason to answer something untrue. It is saved
           with a leading ~ so it can never be read as an option key. */
        if (q.t !== 'open') {
            var freeVal = (typeof v === 'string' && v.charAt(0) === '~') ? v.slice(1) : '';
            body += '<div class="zk-km-free">' +
                '<label class="zk-km-hint" for="zk-km-free-in">' + esc(t('freeLabel')) + '</label>' +
                '<input type="text" class="zk-km-text zk-km-free-in" id="zk-km-free-in" maxlength="140" placeholder="' + esc(t('freePh')) + '" value="' + esc(freeVal) + '"' + dirAttr(state.lang === 'en' ? 'en' : 'ar') + '>' +
                '</div>';
        }

        var actions = '<div class="zk-km-actions">' +
            '<button type="button" class="zk-btn-rose zk-km-wide" id="zk-km-next">' + esc(editing ? t('save') : t('next')) + '</button>' +
            (editing ? '' : '<button type="button" class="zk-btn-cream zk-km-wide" id="zk-km-skip">' + esc(t('skip')) + '</button>') +
            '</div>';

        el.body.innerHTML = '<div class="zk-km-screen">' + head + body + actions + '</div>';

        /* one / story */
        var oneBox = el.body.querySelector('[data-role="one"]');
        if (oneBox) {
            oneBox.addEventListener('click', function (ev) {
                var b = ev.target.closest ? ev.target.closest('.zk-km-opt') : null;
                if (!b) return;
                Array.prototype.forEach.call(oneBox.querySelectorAll('.zk-km-opt'), function (x) {
                    x.classList.toggle('is-on', x === b);
                    x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
                });
            });
        }
        /* many */
        var manyBox = el.body.querySelector('[data-role="many"]');
        if (manyBox) {
            manyBox.addEventListener('click', function (ev) {
                var b = ev.target.closest ? ev.target.closest('.zk-km-opt') : null;
                if (!b) return;
                var max = q.max || 3;
                var on = manyBox.querySelectorAll('.zk-km-opt.is-on');
                if (!b.classList.contains('is-on') && on.length >= max) return;
                b.classList.toggle('is-on');
                b.setAttribute('aria-pressed', b.classList.contains('is-on') ? 'true' : 'false');
                var count = manyBox.querySelectorAll('.zk-km-opt.is-on').length;
                var st = $('zk-km-many-state');
                if (st) st.textContent = t('picked', { n: count }) + ' · ' + t('pickUpTo', { n: max });
            });
        }
        /* scale */
        var scaleBox = el.body.querySelector('.zk-km-scale-track');
        if (scaleBox) {
            scaleBox.addEventListener('click', function (ev) {
                var b = ev.target.closest ? ev.target.closest('.zk-km-scale-btn') : null;
                if (!b) return;
                Array.prototype.forEach.call(scaleBox.querySelectorAll('.zk-km-scale-btn'), function (x) {
                    x.classList.toggle('is-on', x === b);
                    x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
                });
            });
        }

        $('zk-km-next').addEventListener('click', function () { commitCurrent(q); });
        var skip = $('zk-km-skip');
        if (skip) skip.addEventListener('click', function () { advance(q); });
    }

    function readCurrentValue(q) {
        if (q.t !== 'open') {
            var free = $('zk-km-free-in');
            var txt = free ? String(free.value || '').trim() : '';
            if (txt) {
                if (q.t === 'many') {
                    var picked = Array.prototype.map.call(el.body.querySelectorAll('.zk-km-opt.is-on'), function (b) { return b.getAttribute('data-k'); });
                    return picked.concat(['~' + txt]).join(',');
                }
                return '~' + txt;
            }
        }
        if (q.t === 'open') {
            var box = $('zk-km-text');
            return box ? String(box.value || '').trim() : '';
        }
        if (q.t === 'scale') {
            var on = el.body.querySelector('.zk-km-scale-btn.is-on');
            return on ? Number(on.getAttribute('data-n')) : null;
        }
        if (q.t === 'many') {
            var keys = Array.prototype.map.call(el.body.querySelectorAll('.zk-km-opt.is-on'), function (b) { return b.getAttribute('data-k'); });
            return keys.length ? keys.join(',') : null;
        }
        var one = el.body.querySelector('.zk-km-opt.is-on');
        return one ? one.getAttribute('data-k') : null;
    }

    function commitCurrent(q) {
        if (state.busy) return;
        var v = readCurrentValue(q);
        if (v === null || v === '') return;   /* nothing picked: the button does nothing, skip is right there */
        state.busy = true;
        saveAnswer(q.id, q.t, v);
        state.busy = false;
        if (state.editId) {
            state.editId = null;
            state.screen = 'profile';
            paint();
            return;
        }
        advance(q);
    }

    function advance(q) {
        var items = itemsOf(q.g);
        if (state.i + 1 < items.length) { state.i++; paint(); return; }
        /* end of the group */
        if (state.g + 1 < GROUPS.length) { state.screen = 'groupdone'; paint(); return; }
        state.screen = 'alldone'; paint();
    }

    function paintGroupDone() {
        var g = GROUPS[state.g];
        el.body.innerHTML =
            '<div class="zk-km-screen zk-km-centre">' +
            '<span class="zk-km-plant" aria-hidden="true">🌿</span>' +
            '<h2 class="zk-km-title" id="zk-km-title">' + esc(t('groupDoneTitle', { g: gName(g) })) + '</h2>' +
            '<p class="zk-km-line"' + dirAttr(t('groupDoneLine', { n: answeredCount(), total: TOTAL })) + '>' + esc(t('groupDoneLine', { n: answeredCount(), total: TOTAL })) + '</p>' +
            '<div class="zk-km-actions">' +
            '<button type="button" class="zk-btn-rose zk-km-wide" id="zk-km-nextgroup">' + esc(t('groupDoneNext')) + '</button>' +
            '<button type="button" class="zk-btn-cream zk-km-wide" id="zk-km-rest">' + esc(t('groupDoneLater')) + '</button>' +
            '</div>' +
            '</div>';
        $('zk-km-nextgroup').addEventListener('click', function () {
            state.g++; state.i = 0; state.screen = 'flow'; paint();
        });
        $('zk-km-rest').addEventListener('click', closeSheet);
    }

    function paintAllDone() {
        el.body.innerHTML =
            '<div class="zk-km-screen zk-km-centre">' +
            '<span class="zk-km-plant" aria-hidden="true">🌸</span>' +
            '<h2 class="zk-km-title" id="zk-km-title">' + esc(t('allDoneTitle')) + '</h2>' +
            '<p class="zk-km-line"' + dirAttr(t('allDoneLine')) + '>' + esc(t('allDoneLine')) + '</p>' +
            '<p class="zk-km-soft">' + esc(t('allDoneNote')) + '</p>' +
            '<div class="zk-km-actions">' +
            '<button type="button" class="zk-btn-rose zk-km-wide" id="zk-km-mine">' + esc(t('allDoneBtn')) + '</button>' +
            '<button type="button" class="zk-btn-cream zk-km-wide" id="zk-km-done">' + esc(t('allDoneClose')) + '</button>' +
            '</div>' +
            '</div>';
        $('zk-km-mine').addEventListener('click', function () { state.screen = 'profile'; paint(); });
        $('zk-km-done').addEventListener('click', closeSheet);
    }

    function paintProfile() {
        var n = answeredCount();
        var blocks = GROUPS.map(function (g) {
            var items = itemsOf(g.k);
            var rows = items.map(function (q) {
                var row = state.answers[q.id] || null;
                var label = answerLabel(q, row);
                return '<li class="zk-km-row">' +
                    '<div class="zk-km-row-copy">' +
                    '<p class="zk-km-row-q"' + dirAttr(qText(q)) + '>' + esc(qText(q)) + '</p>' +
                    '<p class="zk-km-row-a' + (label ? '' : ' is-empty') + '"' + dirAttr(label || '') + '>' + esc(label || t('profileAnswerEmpty')) + '</p>' +
                    '</div>' +
                    '<button type="button" class="zk-km-edit" data-q="' + esc(q.id) + '">' + esc(t('profileEdit')) + '</button>' +
                    '</li>';
            }).join('');
            var got = items.filter(function (q) { return !!state.answers[q.id]; }).length;
            return '<section class="zk-km-block">' +
                '<div class="zk-km-block-head"><h3>' + esc(gName(g)) + '</h3><span>' + got + ' / ' + items.length + '</span></div>' +
                '<ul class="zk-km-rows">' + rows + '</ul>' +
                '</section>';
        }).join('');

        el.body.innerHTML =
            '<div class="zk-km-screen">' +
            '<div class="zk-km-profile-head">' +
            '<h2 class="zk-km-title" id="zk-km-title">' + esc(t('profileTitle')) + '</h2>' +
            '<p class="zk-km-line"' + dirAttr(t('profileSub')) + '>' + esc(t('profileSub')) + '</p>' +
            '</div>' +
            (n === 0 ? '<p class="zk-km-soft">' + esc(t('profileEmpty')) + '</p>' : '') +
            blocks +
            '<div class="zk-km-seal">' +
            '<span class="zk-eyebrow">' + esc(t('sealTitle')) + '</span>' +
            '<p class="zk-km-line"' + dirAttr(t('sealLine')) + '>' + esc(t('sealLine')) + '</p>' +
            '<button type="button" class="zk-btn-cream" id="zk-km-seal">' + esc(t('sealBtn')) + '</button>' +
            '<p class="zk-km-seal-out" id="zk-km-seal-out"></p>' +
            '</div>' +
            (state.localOnly ? '<p class="zk-km-note">' + esc(t('localOnly')) + '</p>' : '') +
            '<div class="zk-km-danger">' +
            (state.deleting
                ? '<p class="zk-km-line">' + esc(t('profileDeleteSure')) + '</p>' +
                '<div class="zk-km-danger-row"><button type="button" class="zk-km-danger-yes" id="zk-km-del-yes">' + esc(t('profileDeleteYes')) + '</button>' +
                '<button type="button" class="zk-btn-cream" id="zk-km-del-no">' + esc(t('profileDeleteNo')) + '</button></div>'
                : '<button type="button" class="zk-km-danger-link" id="zk-km-del">' + esc(t('profileDelete')) + '</button>') +
            '</div>' +
            '</div>';

        el.body.querySelectorAll('.zk-km-edit').forEach(function (b) {
            b.addEventListener('click', function () {
                var qid = b.getAttribute('data-q');
                for (var gi = 0; gi < GROUPS.length; gi++) {
                    var items = itemsOf(GROUPS[gi].k);
                    for (var qi = 0; qi < items.length; qi++) {
                        if (items[qi].id === qid) {
                            state.g = gi; state.i = qi; state.editId = qid; state.screen = 'flow'; paint(); return;
                        }
                    }
                }
            });
        });

        var seal = $('zk-km-seal');
        if (seal) seal.addEventListener('click', checkSeal);

        var del = $('zk-km-del');
        if (del) del.addEventListener('click', function () { state.deleting = true; paint(); });
        var delNo = $('zk-km-del-no');
        if (delNo) delNo.addEventListener('click', function () { state.deleting = false; paint(); });
        var delYes = $('zk-km-del-yes');
        if (delYes) delYes.addEventListener('click', function () {
            deleteAll(); state.deleting = false; paint();
        });
        paintSealOut();
    }

    function paintSealOut() {
        var out = $('zk-km-seal-out');
        if (!out) return;
        if (!state.seal) { out.textContent = ''; out.className = 'zk-km-seal-out'; return; }
        var msg = '';
        if (state.seal === 'checking') msg = t('sealChecking');
        else if (state.seal === 'ok') msg = t('sealOk');
        else if (state.seal === 'bad') msg = t('sealBad');
        else msg = t('sealUnknown', { why: state.sealWhy || '?' });
        out.textContent = msg;
        out.className = 'zk-km-seal-out is-' + state.seal;
    }

    /* The only honest way to know the rule holds for this session is to try it:
       ask the database for the other side's answers and see whether it answers.
       A refusal is the proof; a successful read is the alarm. */
    function checkSeal() {
        state.seal = 'checking'; paintSealOut();
        var d = db();
        if (!d || !state.vault) { state.seal = 'unknown'; state.sealWhy = 'no database'; paintSealOut(); return; }
        d.ref('knowme/' + state.vault + '/' + otherSide()).once('value').then(function () {
            state.seal = 'bad'; paintSealOut();
        }).catch(function (err) {
            var code = (err && err.code) || '';
            if (/permission|denied/i.test(code)) { state.seal = 'ok'; }
            else { state.seal = 'unknown'; state.sealWhy = code || 'error'; }
            paintSealOut();
        });
    }

    /* ---------- partner progress (never content) ---------- */

    function watchPartner() {
        var ref = metaRef(otherSide());
        if (!ref || partnerWatcher) return;
        try {
            partnerWatcher = ref;
            ref.on('value', function (snap) {
                var v = snap && snap.val();
                state.other = { seen: !!v, done: !!(v && v.done), n: (v && v.n) || 0 };
                paintCard();
            }, function () { /* refused or offline: the card simply says nothing */ });
        } catch (e) { }
    }

    /* ---------- boot ---------- */

    function boot() {
        state.vault = vaultId();
        state.side = mySide();
        state.guest = isGuest();
        state.lang = readLang();
        paintCard();
        loadAnswers();
        watchPartner();
        document.addEventListener('athar:lang', function () {
            state.lang = readLang();
            if (el.wrap && !el.wrap.hidden) paint();
            paintCard();
        });
        /* The room is where this is met, so the invitation waits for the room to
           be opened rather than for a particular tap: one quiet check, and only
           ever once per person on this device. */
        var offered = false;
        var watch = setInterval(function () {
            if (offered) { clearInterval(watch); return; }
            var modal = $('zk-corner-modal');
            if (!modal || modal.hidden) return;
            offered = true;
            clearInterval(watch);
            var seen = '';
            try { seen = localStorage.getItem(seenKey()) || ''; } catch (e) { seen = ''; }
            if (seen) return;
            if (answeredCount() > 0) return;
            if (el.wrap && !el.wrap.hidden) return;
            /* The room lands first: the invitation waits until the person has
               actually seen the place, and it never opens on top of the naming
               card or over another tab. */
            setTimeout(function () {
                var m = $('zk-corner-modal');
                if (!m || m.hidden) return;
                if (m.classList.contains('is-naming')) return;
                var active = m.querySelector('.zk-tab-btn.is-active');
                if (active && active.getAttribute('data-zk-tab') && active.getAttribute('data-zk-tab') !== 'space') return;
                openSheet('intro');
            }, 3200);
        }, 1200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    window.KnowMe = {
        open: function () { openSheet('intro'); },
        refresh: function () { paintCard(); loadAnswers(); },
        answers: function () { return state.answers || {}; },
        /* the answers are read from the vault once, on demand: the plant's
           profile asks for them through this instead of guessing that they
           are already here */
        load: function () { return loadAnswers(); },
        lang: function () { return readLang(); }
    };
})();
