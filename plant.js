/* ==========================================================================
   ATHAR · the plant, thinking

   What this file does, in order of who it protects:

   1. It reads the Know Me answers of ONE person and turns them into traits.
      Traits are the only thing anything else is allowed to act on.
   2. It suggests, asks, remembers and counts - for that same person. Nothing
      it writes ever carries the other one's words, and no suggestion is ever
      produced from a complaint: a suggestion is looked up in a written table
      by a trait of the person receiving it.
   3. Conflict mode and the wall write only to the private side of whoever
      opened them. The wall's shared flag says "ready", never why.
   4. Everything degrades honestly: if the database refuses a write because
      the rules are not published yet, the answer stays on this device and the
      screen says so instead of pretending.

   The plant never says it understands anyone. It says what it noticed, then
   asks.
   ========================================================================== */
(function () {
    'use strict';

    var P = window.ATHAR_PLANT || {};

    /* The bank is a deferred script: this file can be on the page before it is,
       and a copy taken at load time would stay empty for the whole visit. Every
       screen that reads it asks for it here first. */
    function refreshBank() {
        if (window.ATHAR_PLANT && window.ATHAR_PLANT !== P) P = window.ATHAR_PLANT;
        return P;
    }
    var GROUPS = window.ATHAR_KNOWME_GROUPS || [];
    var BANK = window.ATHAR_KNOWME_BANK || [];

    var T = {
        ar: {
            hubTitle: 'النبتة',
            hubLead: 'أنا هنا. مش عايزة حاجة، بس بقولك.',
            cardProfile: 'اللي النبتة تعرفه عنك',
            cardProfileSub: 'من إجاباتك انت. مش من حد تاني.',
            cardSuggest: 'حاجة تفرحها',
            cardSuggestSub: 'حاجة صغيرة، مربوطة باللي هو بيحبه.',
            cardConflict: 'مالك النهارده؟',
            cardConflictSub: 'كلام بيني وبينك. مش هيوصل لحد.',
            cardWall: 'نتكلم؟',
            cardWallSub: 'لو انتوا الاتنين عايزين، نكسر الصمت.',
            cardMemory: 'ذاكرة النبتة',
            cardMemorySub: 'اللي فاكره عنك، واللي مش فاكره.',
            cardRewards: 'اللي كسبتوه',
            cardRewardsSub: 'حاجات صغيرة من غير ما حد يخسر حاجة.',
            profileTitle: 'اللي النبتة تعرفه عنك',
            profileLead: 'دي حاجات لاحظتها من إجاباتك. مش تشخيص، وممكن تتغير.',
            profileEmpty: 'لسه مفيش حاجة. خلّص التعارف الأول، وأنا هفهم.',
            profileNote: 'مفيش حد تاني شايف دي. ولا هيشوفها.',
            profileEdit: 'غيّر إجابة',
            suggestTitle: 'حاجة تفرحها',
            suggestLead: 'حاجة واحدة صغيرة النهاردة.',
            suggestNoReason: 'حاجة صغيرة، من غير سبب. مش هقولك ليه.',
            suggestPlain: 'حاجة صغيرة، مش مربوطة بحاجة معينة.',
            suggestDone: 'عملتها',
            suggestNot: 'مش ده',
            suggestNoted: 'تمام. مش هسأل تاني.',
            suggestThanks: 'جميل. مش هطلب منك حاجة تانية النهاردة.',
            conflictTitle: 'مالك النهارده؟',
            conflictLead: 'مش لازم تشرح كل حاجة. اختار اللي قريب.',
            conflictOwn: 'اكتبها بنفسك',
            conflictNext: 'كمّل',
            conflictClose: 'سيبه هنا',
            conflictEnd: 'خلاص. اللي قلته هنا مش هيروح لحد.',
            conflictMore: 'عايز تكمّل كلام؟',
            conflictUnderstood: 'عايز أفهم إيه اللي فيا',
            conflictHowTalk: 'عايز أعرف أتكلم إزاي',
            wallTitle: 'نتكلم؟',
            wallLead: 'أربع أسئلة، إجاباتك مش هتظهر لحد. لو انتوا الاتنين عايزين، هقولكم.',
            wallNotNow: 'سيبها بعدين',   /* the questions already offer "مش دلوقتي" as an answer */
            wallBoth: 'يمكن انتوا الاتنين مستنيين نفس الخطوة، بس محدش عايز يبدأ. إيه رأيكم نجرب نكسر الصمت؟',
            wallChallenges: 'حاجات صغيرة ممكن تبدأوا بيها',
            wallNoPressure: 'مفيش حد لازم يعتذر هنا. دي خطوة، مش حكم.',
            wallWaiting: 'إجاباتك محفوظة. لو هو كمان قال أيوه، هتلاقي رسالة هنا.',
            memoryTitle: 'ذاكرة النبتة',
            memoryLead: 'ده اللي فاكره. تقدر تمسح أي حاجة.',
            memoryAnswers: 'إجاباتك',
            memoryLiked: 'حاجات عجبتك',
            memoryDone: 'حاجات عملتها',
            memorySeen: 'أيام شفتك فيها',
            memoryNever: 'مش بفاكر شكاوى، ولا كلام حد عن التاني. ولا بستخدم حاجة عشان أزعّل حد.',
            memoryClear: 'امسح اللي فاكره',
            memoryCleared: 'اتمسح. نبدأ من جديد.',
            rewardsTitle: 'اللي كسبتوه',
            rewardsLead: 'مفيش حاجة بتضيع لو غبتوا. مفيش عقاب هنا.',
            rewardsNext: 'الباقي',
            rewardsNone: 'لسه. أول حاجة بتيجي مع أول إجابة.',
            deviceNote: 'محفوظ على الجهاز ده. لسه محتاج تفعيل في الداتابيز عشان يتحفظ في مكانه.',
            back: 'رجوع',
            close: 'اقفل',
            notThis: 'مش ده',
            empty: 'مفيش حاجة هنا لسه.'
        },
        en: {
            hubTitle: 'The plant',
            hubLead: 'I am here. Not asking for anything, just saying so.',
            cardProfile: 'What the plant knows about you',
            cardProfileSub: 'From your answers. Nobody else’s.',
            cardSuggest: 'Something to make them happy',
            cardSuggestSub: 'One small thing, shaped by what they like.',
            cardConflict: 'What is wrong today?',
            cardConflictSub: 'Between you and me. It goes nowhere.',
            cardWall: 'Shall we talk?',
            cardWallSub: 'If you both want to, we break the silence.',
            cardMemory: 'The plant’s memory',
            cardMemorySub: 'What I keep about you, and what I do not.',
            cardRewards: 'What you have earned',
            cardRewardsSub: 'Small things, and nobody loses anything.',
            profileTitle: 'What the plant knows about you',
            profileLead: 'These are things I noticed from your answers. Not a diagnosis, and they can change.',
            profileEmpty: 'Nothing yet. Finish the introduction and I will start to see.',
            profileNote: 'Nobody else sees this. Nobody will.',
            profileEdit: 'Change an answer',
            suggestTitle: 'Something to make them happy',
            suggestLead: 'One small thing today.',
            suggestNoReason: 'One small thing, no reason. I will not tell you why.',
            suggestPlain: 'One small thing, not tied to anything in particular.',
            suggestDone: 'I did it',
            suggestNot: 'Not this',
            suggestNoted: 'Fine. I will not ask again.',
            suggestThanks: 'Good. I will not ask for anything else today.',
            conflictTitle: 'What is wrong today?',
            conflictLead: 'You do not have to explain everything. Pick what is closest.',
            conflictOwn: 'Write it myself',
            conflictNext: 'Next',
            conflictClose: 'Leave it here',
            conflictEnd: 'That is it. What you said here goes nowhere.',
            conflictMore: 'Do you want to keep talking?',
            conflictUnderstood: 'I want to understand what is in me',
            conflictHowTalk: 'I want to know how to talk about it',
            wallTitle: 'Shall we talk?',
            wallLead: 'Four questions, and your answers are shown to nobody. If you both want to, I will say so.',
            wallNotNow: 'Leave it for now',   /* "Not now" is already one of the answers */
            wallBoth: 'You may both be waiting for the same step, and neither wants to start. Shall we try breaking the silence?',
            wallChallenges: 'Small things you could start with',
            wallNoPressure: 'Nobody has to apologise here. This is a step, not a verdict.',
            wallWaiting: 'Your answers are kept. If they say yes too, a message will be here.',
            memoryTitle: 'The plant’s memory',
            memoryLead: 'This is what I keep. You can clear any of it.',
            memoryAnswers: 'Your answers',
            memoryLiked: 'Things you liked',
            memoryDone: 'Things you did',
            memorySeen: 'Days I saw you',
            memoryNever: 'I do not keep complaints, or anything one of you said about the other. And I never use what I keep to upset anyone.',
            memoryClear: 'Clear what I keep',
            memoryCleared: 'Gone. We start again.',
            rewardsTitle: 'What you have earned',
            rewardsLead: 'Nothing is lost if you are away. There is no punishment here.',
            rewardsNext: 'Still to come',
            rewardsNone: 'Not yet. The first one comes with the first answer.',
            deviceNote: 'Saved on this device. The database still needs switching on for it to be kept in its place.',
            back: 'Back',
            close: 'Close',
            notThis: 'Not this',
            empty: 'Nothing here yet.'
        }
    };

    var state = {
        vault: '', side: 'A', lang: 'ar',
        screen: 'hub',
        traits: [],          // [{t, ar, en, from}]
        memory: { liked: [], done: [], days: [] },
        counts: { daily: 0, memories: 0, challenges: 0, days: 0, wall: 0 },
        suggestion: null,
        conflict: null,
        wall: null,
        rewards: [],
        partner: { seen: false, ready: false },
        localOnly: false,
        guest: false,
        line: ''
    };

    var el = {};
    var watchers = {};

    /* ---------- helpers ---------- */

    function $(id) { return document.getElementById(id); }
    function t(k) { var tab = T[state.lang] || T.ar; return (tab[k] != null ? tab[k] : (T.ar[k] != null ? T.ar[k] : k)); }
    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function isAr(s) {
        var str = String(s == null ? '' : s);
        return (str.match(/[\u0600-\u06FF]/g) || []).length > 0 && (str.match(/[A-Za-z]/g) || []).length === 0;
    }
    function dir(s) { return isAr(s) ? ' dir="rtl"' : ' dir="auto"'; }
    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function dayKey(d) {
        d = d || new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function lang() {
        if (state.lang === 'ar' || state.lang === 'en') return state.lang;
        return 'ar';
    }
    function L(obj) { return obj ? (lang() === 'en' ? (obj.en || obj.ar) : (obj.ar || obj.en)) : ''; }

    function vaultId() {
        var vid = null;
        try { if (window.SanctuaryEngine && SanctuaryEngine.getActiveUID) vid = SanctuaryEngine.getActiveUID(); } catch (e) { }
        if (!vid) { try { vid = window.currentUser || null; } catch (e) { } }
        if (!vid || vid === 'undefined' || vid === 'null' || vid === 'guest') return '';
        return String(vid);
    }
    function mySide() { try { return window.currentSide === 'B' ? 'B' : 'A'; } catch (e) { return 'A'; } }
    function otherSide() { return mySide() === 'A' ? 'B' : 'A'; }
    function db() {
        try {
            if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return null;
            return firebase.database();
        } catch (e) { return null; }
    }
    function isGuest() {
        try { var s = JSON.parse(localStorage.getItem('zekra_session_id') || 'null'); return !!(s && String(s.role || '').toLowerCase() === 'guest'); } catch (e) { return false; }
    }

    /* ---------- storage: private, meta, local ---------- */

    function privPath(p) { return 'knowme/' + state.vault + '/' + state.side + '/' + p; }
    function metaPath(p) { return 'plant_meta/' + state.vault + '/' + state.side + '/' + p; }

    function localKey(p) { return 'zk_plant_' + (state.vault || 'vault') + '_' + state.side + '_' + p.replace(/\//g, '_'); }

    function getLocal(p) {
        try { return JSON.parse(localStorage.getItem(localKey(p)) || 'null'); } catch (e) { return null; }
    }
    function setLocal(p, v) {
        try { localStorage.setItem(localKey(p), JSON.stringify(v)); } catch (e) { }
    }

    /* write private data: the database first, the device when it refuses */
    function privSet(p, v) {
        setLocal(p, v);
        var d = db();
        if (!d || !state.vault) { state.localOnly = true; return; }
        try {
            d.ref(privPath(p)).set(v).then(function () {
                if (state.localOnly) { state.localOnly = false; paint(); }
            }).catch(function () { state.localOnly = true; paint(); });
        } catch (e) { state.localOnly = true; }
    }
    function privGet(p) {
        var d = db();
        if (!d || !state.vault) return Promise.resolve(getLocal(p));
        return d.ref(privPath(p)).once('value').then(function (snap) {
            var v = snap && snap.val();
            if (v == null) return getLocal(p);
            state.localOnly = false;
            return v;
        }).catch(function () {
            state.localOnly = true;
            return getLocal(p);
        });
    }
    function metaSet(v) {
        var d = db();
        if (!d || !state.vault) return;
        /* one write carries all of it: the flag the other side reads, and the
           one suggestion this person has chosen for them today */
        var row = { ready: !!v.ready, at: v.at || Date.now() };
        if (state.gift) row.gift = state.gift;
        try { d.ref('plant_meta/' + state.vault + '/' + state.side).set(row).catch(function () { }); } catch (e) { }
    }
    function metaGet(side) {
        var d = db();
        if (!d || !state.vault) return Promise.resolve(null);
        return d.ref('plant_meta/' + state.vault + '/' + side).once('value')
            .then(function (s) { return s && s.val(); }).catch(function () { return null; });
    }

    /* ---------- the profile: answers to traits ---------- */

    function deriveTraits(answers) {
        var out = [], seen = {};
        Object.keys(answers || {}).forEach(function (qid) {
            var row = answers[qid];
            if (!row) return;
            var v = row.v;
            var keys = [];
            if (row.t === 'many') keys = String(v).split(',').map(function (k) { return qid + ':' + k; });
            else keys = [qid + ':' + v];
            keys.forEach(function (key) {
                var hit = P.traits && P.traits[key];
                if (!hit) return;
                if (seen[hit.t]) return;
                seen[hit.t] = true;
                out.push({ t: hit.t, ar: hit.ar, en: hit.en, from: qid });
            });
        });
        return out;
    }

    function loadProfile() {
        refreshBank();
        var answers = (window.KnowMe && window.KnowMe.answers) ? window.KnowMe.answers() : {};
        state.traits = deriveTraits(answers || {});
        /* The traits are derived from the answers on every load and nothing ever
           reads them back, so the old write to knowme/<vault>/<side>/traits is
           gone: that path is not in the rules, so every session's write was
           refused and filled the console with permission_denied. */
    }

    /* ---------- the suggestion: a written mapping, never a model ---------- */

    /* The suggestion that reaches you is chosen on the OTHER person's device,
       from their own traits, and only the chosen entry travels: no trait, no
       answer, no reason. That is what makes it land on them instead of on you,
       and it is also why the plant can say "no reason" and mean it. */
    function suggestionFor() {
        var today = dayKey();
        var gift = state.partner && state.partner.gift;
        if (gift && gift.id && (!gift.day || gift.day === today)) {
            var hit = findSuggestion(gift.id);
            if (hit) return { s: hit, from: 'them' };
        }
        /* nothing came from the other side yet: a plain small thing, with no
           claim that it was chosen for anyone */
        var generic = (P.generic || []);
        if (!generic.length) return null;
        var n = Math.floor(Date.now() / 86400000);
        return { s: generic[n % generic.length], from: 'plain' };
    }

    function findSuggestion(id) {
        var all = P.suggestions || {};
        var keys = Object.keys(all);
        for (var i = 0; i < keys.length; i++) {
            var list = all[keys[i]];
            for (var j = 0; j < list.length; j++) if (list[j].id === id) return list[j];
        }
        return null;
    }

    /* what this person offers the other one, chosen from their OWN traits on
       their OWN device. Only the entry's id is published, once a day. */
    function publishGift() {
        if (!state.traits.length || !state.vault) return;
        var pool = [];
        state.traits.forEach(function (tr) {
            var list = (P.suggestions || {})[tr.t];
            if (list) list.forEach(function (s) { pool.push(s); });
        });
        if (!pool.length) return;
        var today = dayKey();
        var mine = state.gift;
        if (mine && mine.day === today) return;
        var n = Math.floor(Date.now() / 86400000);
        var chosen = pool[n % pool.length];
        state.gift = { id: chosen.id, day: today };
        metaSet({ ready: !!(state.wall && state.wall.ready), at: Date.now() });
    }

    /* ---------- the voice ---------- */

    function voiceLine() {
        var V = P.voice || {};
        var hour = new Date().getHours();
        var mood = 'curious';
        if (hour >= 5 && hour < 12) mood = 'morning';
        else if (hour >= 22 || hour < 5) mood = 'night';
        if ((state.counts.wall || 0) > 0) mood = 'proud';
        if (state.partner && state.partner.ready) mood = 'proud';
        var bank = V[mood] || V.curious || { ar: ['أنا هنا.'], en: ['I am here.'] };
        return pick(lang() === 'en' ? bank.en : bank.ar);
    }

    function noticedLine() {
        if (!state.traits.length) return '';
        var tr = state.traits[Math.floor(Math.random() * state.traits.length)];
        var tmpl = pick(lang() === 'en' ? P.voice.noticedLine.en : P.voice.noticedLine.ar);
        var thing = lang() === 'en' ? tr.en : tr.ar;
        /* mid-sentence, so it does not start with a capital */
        if (lang() === 'en' && thing) thing = thing.charAt(0).toLowerCase() + thing.slice(1);
        return tmpl.replace('{thing}', thing);
    }

    /* ---------- the sheet ---------- */

    function buildSheet() {
        if ($('zk-plant')) return;
        var wrap = document.createElement('div');
        wrap.id = 'zk-plant';
        wrap.className = 'zk-knowme zk-plant';
        wrap.hidden = true;
        wrap.innerHTML =
            '<div class="zk-km-sheet" role="dialog" aria-modal="true">' +
            '<header class="zk-km-head">' +
            '<button type="button" class="zk-km-icon-btn" id="zk-plant-back" aria-label="Back"><i class="ri-arrow-left-line"></i></button>' +
            '<div class="zk-km-progress"><span class="zk-km-progress-text" id="zk-plant-title"></span><span class="zk-km-progress-track"><i style="width:100%"></i></span></div>' +
            '<button type="button" class="zk-km-icon-btn" id="zk-plant-close" aria-label="Close"><i class="ri-close-line"></i></button>' +
            '</header>' +
            '<div class="zk-km-body" id="zk-plant-body"></div>' +
            '</div>';
        document.body.appendChild(wrap);
        el.wrap = wrap;
        el.body = $('zk-plant-body');
        el.title = $('zk-plant-title');
        $('zk-plant-close').addEventListener('click', close);
        $('zk-plant-back').addEventListener('click', function () {
            if (state.screen === 'hub') close(); else { state.screen = 'hub'; paint(); }
        });
        wrap.addEventListener('click', function (ev) { if (ev.target === wrap) close(); });
    }

    /* The plant reacts in the room, not only in this sheet: one interaction
       stamp and a repaint is the whole of the coupling, so nothing here can
       move the plant backwards or undo what the couple did. */
    function nudgePlant() {
        try { if (window.ZKPlantMood && window.ZKPlantMood.record) window.ZKPlantMood.record(); } catch (e) { }
        try { if (window.ZKPlantMood && window.ZKPlantMood.repaint) window.ZKPlantMood.repaint(); } catch (e) { }
    }

    /* the first time a reward is earned it is worth saying out loud; after that
       it is just part of what they have */
    function noteNewRewards() {
        var got = (state.rewards || []).map(function (r) { return r.id; });
        var seen = [];
        try { seen = JSON.parse(localStorage.getItem('zk_plant_rewards_' + state.vault + '_' + state.side) || '[]'); } catch (e) { seen = []; }
        var fresh = got.filter(function (id) { return seen.indexOf(id) < 0; });
        if (fresh.length) {
            try { localStorage.setItem('zk_plant_rewards_' + state.vault + '_' + state.side, JSON.stringify(got)); } catch (e) { }
            state.newReward = fresh[fresh.length - 1];
            nudgePlant();
        }
    }

    function open(screen) {
        buildSheet();
        nudgePlant();
        state.lang = currentLang();
        el.wrap.hidden = false;
        state.screen = screen || 'hub';
        /* The profile and the summary are built from Know Me's answers, and
           that module loads on demand. Waiting for it is what keeps this from
           saying "nothing yet" to someone who answered everything. */
        var reread = function () {
            refreshBank();
            var done = function () { loadProfile(); paint(); };
            /* load() may hand back a promise or nothing at all, depending on
               whether there is a database to read: both are fine, but only one
               of them can be waited on */
            try {
                if (window.KnowMe && window.KnowMe.load) {
                    var p = window.KnowMe.load();
                    if (p && typeof p.then === 'function') { p.then(done).catch(done); return; }
                }
            } catch (e) { }
            done();
        };
        /* a new visit may be a new day, or the first since a stretch of
           silence: what she has to say is worked out again here, not reused */
        try { if (window.ATHAR_PLANT_VOICE) window.ATHAR_PLANT_VOICE.refresh(); } catch (e) { }
        var need = [];
        if (!window.ATHAR_PLANT) need.push('plant-bank.js?v=1');
        if (!window.KnowMe) need.push('know-me.js?v=1');
        if (need.length && window.__zkWhenReady) window.__zkWhenReady(need, reread);
        loadAll().then(paint);
    }
    function close() { if (el.wrap) el.wrap.hidden = true; if (window.KnowMe && window.KnowMe.refresh) window.KnowMe.refresh(); }

    function currentLang() {
        try {
            var mine = localStorage.getItem('zk_knowme_lang_' + (state.vault || 'vault') + '_' + state.side);
            if (mine === 'ar' || mine === 'en') return mine;
        } catch (e) { }
        return roomIsArabic() ? 'ar' : 'en';
    }

    /* ---------- loading ---------- */

    function loadAll() {
        loadProfile();
        return Promise.all([
            privGet('memory').then(function (v) { if (v) state.memory = v; }),
            privGet('counts').then(function (v) { if (v) state.counts = v; }),
            privGet('wall').then(function (v) { state.wall = v || null; }),
            metaGet(otherSide()).then(function (v) { state.partner = { seen: !!v, ready: !!(v && v.ready), gift: (v && v.gift) || null }; })
        ]).then(function () {
            state.suggestion = suggestionFor();
            state.rewards = rewardsEarned();
            noteNewRewards();
            publishGift();
            state.line = voiceLine();
        });
    }

    function rewardsEarned() {
        var got = [], c = state.counts || {};
        (P.rewards || []).forEach(function (r) {
            var ok = true;
            Object.keys(r.at).forEach(function (k) {
                if ((c[k] || 0) < r.at[k]) ok = false;
            });
            if (ok) got.push(r);
        });
        return got;
    }

    /* ---------- painting ---------- */

    function paint() {
        if (!el.body) return;
        state.lang = currentLang();
        el.wrap.setAttribute('dir', state.lang === 'en' ? 'ltr' : 'rtl');
        el.title.textContent = state.screen === 'hub' ? t('hubTitle') : t(screenTitleKey());
        if (state.screen === 'hub') return paintHub();
        if (state.screen === 'profile') return paintProfile();
        if (state.screen === 'suggest') return paintSuggest();
        if (state.screen === 'conflict') return paintConflict();
        if (state.screen === 'wall') return paintWall();
        if (state.screen === 'memory') return paintMemory();
        if (state.screen === 'rewards') return paintRewards();
    }
    function screenTitleKey() {
        return { profile: 'profileTitle', suggest: 'suggestTitle', conflict: 'conflictTitle', wall: 'wallTitle', memory: 'memoryTitle', rewards: 'rewardsTitle' }[state.screen] || 'hubTitle';
    }

    function rowCard(id, title, sub, icon) {
        return '<button type="button" class="zk-plant-row" data-go="' + id + '">' +
            '<span class="zk-plant-row-ico"><i class="' + icon + '"></i></span>' +
            '<span class="zk-plant-row-copy"><b>' + esc(title) + '</b><small' + dir(sub) + '>' + esc(sub) + '</small></span>' +
            '<i class="ri-arrow-left-s-line zk-plant-row-arrow"></i>' +
            '</button>';
    }

    function paintHub() {
        var lead = state.line || t('hubLead');
        /* The plant speaks first. When it has something true to say about
           today - a question nobody answered, a run of days about to end, a
           stretch with nothing in it - that is the line. When it does not,
           the greeting it always had stays exactly as it was. */
        try {
            if (window.ATHAR_PLANT_VOICE) {
                var spoken = window.ATHAR_PLANT_VOICE.line();
                if (spoken) lead = spoken;
            }
        } catch (e) { }
        var body = '<div class="zk-km-screen">' +
            '<div class="zk-plant-head">' +
            '<span class="zk-km-plant" aria-hidden="true">🌿</span>' +
            '<p class="zk-plant-line"' + dir(lead) + '>' + esc(lead) + '</p>' +
            '</div>';

        if (state.traits.length) {
            var noticed = noticedLine();
            if (noticed) body += '<p class="zk-km-soft"' + dir(noticed) + '>' + esc(noticed) + '</p>';
        }
        body += '<div class="zk-plant-list">';
        body += rowCard('profile', t('cardProfile'), t('cardProfileSub'), 'ri-user-heart-line');
        body += rowCard('suggest', t('cardSuggest'), t('cardSuggestSub'), 'ri-gift-line');
        body += rowCard('conflict', t('cardConflict'), t('cardConflictSub'), 'ri-chat-3-line');
        body += rowCard('wall', t('cardWall'), t('cardWallSub'), 'ri-door-open-line');
        body += rowCard('memory', t('cardMemory'), t('cardMemorySub'), 'ri-book-2-line');
        body += rowCard('rewards', t('cardRewards'), t('cardRewardsSub'), 'ri-seedling-line');
        body += '</div>';
        if (state.localOnly) body += '<p class="zk-km-note">' + esc(t('deviceNote')) + '</p>';
        body += '</div>';
        el.body.innerHTML = body;
        bindGo();
        /* her own answer buttons, under her own line: the module draws them
           itself so nothing that was here before had to move */
        try { if (window.ATHAR_PLANT_VOICE) window.ATHAR_PLANT_VOICE.mount(el.body); } catch (e) { }
    }

    function bindGo() {
        Array.prototype.forEach.call(el.body.querySelectorAll('[data-go]'), function (b) {
            b.addEventListener('click', function () { state.screen = b.getAttribute('data-go'); paint(); });
        });
    }

    /* The ten things his spec asks the profile to say, each one assembled from
       written trait sentences only. Nothing is inferred at runtime, no model
       reads an answer, and a dimension with nothing behind it is left out
       rather than filled in. The two dimensions that are the person's own
       words quote their answer. */
    function buildSummary() {
        refreshBank();
        var S = P.summary || [];
        if (!S.length || !state.traits.length) return [];
        var byTrait = {};
        state.traits.forEach(function (tr) { (byTrait[tr.t] = byTrait[tr.t] || []).push(tr); });
        var answers = {};
        try { answers = (window.KnowMe && window.KnowMe.answers) ? window.KnowMe.answers() : {}; } catch (e) { answers = {}; }
        var out = [];
        S.forEach(function (dim) {
            var lines = [];
            (dim.from || []).forEach(function (tid) {
                (byTrait[tid] || []).forEach(function (tr) {
                    var line = lang() === 'en' ? tr.en : tr.ar;
                    if (line && lines.indexOf(line) < 0 && lines.length < 3) lines.push(line);
                });
            });
            if (!lines.length && dim.q) {
                var row = answers[dim.q];
                var v = (row && row.v) ? String(row.v).replace(/^~/, '').trim() : '';
                if (v) lines.push(v);
            }
            if (lines.length) out.push({ ar: dim.ar, en: dim.en, lines: lines });
        });
        return out;
    }

    function paintProfile() {
        /* the answers may have landed after this sheet was opened: read them
           again here rather than showing an empty profile to someone who has
           answered everything */
        if (!state.traits.length) { try { loadProfile(); } catch (e) { } }
        var summary = buildSummary();
        var body = '<div class="zk-km-screen">' +
            '<p class="zk-km-line"' + dir(t('profileLead')) + '>' + esc(t('profileLead')) + '</p>';
        if (summary.length) {
            body += '<div class="zk-plant-summary">' + summary.map(function (d) {
                var name = lang() === 'en' ? d.en : d.ar;
                return '<div class="zk-sum-dim"><h4' + dir(name) + '>' + esc(name) + '</h4>' +
                    d.lines.map(function (l) { return '<p' + dir(l) + '>' + esc(l) + '</p>'; }).join('') +
                    '</div>';
            }).join('') + '</div>';
        }
        if (!state.traits.length) {
            body += '<p class="zk-km-soft">' + esc(t('profileEmpty')) + '</p>';
        } else {
            body += '<ul class="zk-plant-traits">' + state.traits.map(function (tr) {
                var line = lang() === 'en' ? tr.en : tr.ar;
                return '<li><i class="ri-leaf-line"></i><span' + dir(line) + '>' + esc(line) + '</span></li>';
            }).join('') + '</ul>';
        }
        body += '<p class="zk-km-soft">' + esc(t('profileNote')) + '</p>';
        body += '<div class="zk-km-actions"><button type="button" class="zk-btn-cream zk-km-wide" id="zk-plant-toquiz">' + esc(t('profileEdit')) + '</button></div>';
        body += '</div>';
        el.body.innerHTML = body;
        var q = $('zk-plant-toquiz');
        if (q) q.addEventListener('click', function () {
            close();
            /* the Know Me module may still be on its way: the tap waits for it
               and then opens it, instead of doing nothing */
            if (window.__zkWhenReady) window.__zkWhenReady(['know-me.js?v=1'], function () { if (window.KnowMe) window.KnowMe.open(); });
            else if (window.KnowMe) window.KnowMe.open();
        });
    }

    function paintSuggest() {
        var s = state.suggestion;
        var body = '<div class="zk-km-screen">';
        if (!s) {
            body += '<p class="zk-km-soft">' + esc(t('profileEmpty')) + '</p>';
        } else {
            var text = lang() === 'en' ? s.s.en : s.s.ar;
            var why = s.from === 'them' ? t('suggestNoReason') : t('suggestPlain');
            body += '<div class="zk-plant-suggest">' +
                '<span class="zk-plant-suggest-ico">🌱</span>' +
                '<p class="zk-plant-suggest-text"' + dir(text) + '>' + esc(text) + '</p>' +
                '<p class="zk-km-soft">' + esc(why) + '</p>' +
                '</div>';
            body += '<div class="zk-km-actions">' +
                '<button type="button" class="zk-btn-rose zk-km-wide" id="zk-sg-done">' + esc(t('suggestDone')) + '</button>' +
                '<button type="button" class="zk-btn-cream zk-km-wide" id="zk-sg-not">' + esc(t('suggestNot')) + '</button>' +
                '</div>';
        }
        body += '</div>';
        el.body.innerHTML = body;
        var done = $('zk-sg-done'), not = $('zk-sg-not');
        if (done) done.addEventListener('click', function () {
            state.memory.done = (state.memory.done || []).concat([s.s.id]);
            privSet('memory', state.memory);
            nudgePlant();
            el.body.innerHTML = '<div class="zk-km-screen zk-km-centre"><span class="zk-km-plant">🌸</span><p class="zk-km-line">' + esc(t('suggestThanks')) + '</p></div>';
        });
        if (not) not.addEventListener('click', function () {
            /* "not this" costs nothing and records nothing: no counter, no
               memory entry, no message to anyone */
            el.body.innerHTML = '<div class="zk-km-screen zk-km-centre"><span class="zk-km-plant">🌿</span><p class="zk-km-line">' + esc(t('suggestNoted')) + '</p></div>';
        });
    }

    /* ---------- conflict mode ---------- */

    function startConflict() {
        var C = P.conflict;
        state.conflict = {
            step: 0,
            cause: null,
            branch: null,
            qIndex: 0,
            answers: [],
            own: ''
        };
        state.screen = 'conflict';
        paint();
    }

    function paintConflict() {
        var C = P.conflict;
        if (!state.conflict) return startConflict();
        var st = state.conflict;
        var body = '<div class="zk-km-screen zk-plant-chat">';

        if (st.step === 0) {
            body += '<p class="zk-plant-say"' + dir(L({ ar: pick(C.openers.ar), en: pick(C.openers.en) })) + '>' + esc(L({ ar: pick(C.openers.ar), en: pick(C.openers.en) })) + '</p>';
            body += '<p class="zk-km-soft">' + esc(t('conflictLead')) + '</p>';
            body += '<div class="zk-km-opts" data-role="cause">' + (lang() === 'en' ? C.causes.en : C.causes.ar).map(function (c, i) {
                return '<button type="button" class="zk-km-opt" data-i="' + i + '"><span' + dir(c) + '>' + esc(c) + '</span></button>';
            }).join('') + '</div>';
            body += '</div>';
            el.body.innerHTML = body;
            el.body.querySelectorAll('[data-role="cause"] .zk-km-opt').forEach(function (b) {
                b.addEventListener('click', function () {
                    var i = Number(b.getAttribute('data-i'));
                    var keys = ['attention', 'words', 'misunderstanding', 'unappreciated', 'jealousy', 'unknown', 'own'];
                    st.cause = keys[i] || 'unknown';
                    if (st.cause === 'own') { st.step = 'own'; paint(); return; }
                    st.branch = C.branches[st.cause] || C.branches.unknown;
                    st.step = 1; st.qIndex = 0; paint();
                });
            });
            return;
        }

        if (st.step === 'own') {
            body += '<p class="zk-plant-say">' + esc(t('conflictOwn')) + '</p>' +
                '<textarea class="zk-km-text" id="zk-cf-own" rows="4" maxlength="300" placeholder="…"></textarea>' +
                '<div class="zk-km-actions"><button type="button" class="zk-btn-rose zk-km-wide" id="zk-cf-own-next">' + esc(t('conflictNext')) + '</button></div></div>';
            el.body.innerHTML = body;
            $('zk-cf-own-next').addEventListener('click', function () {
                st.own = String(($('zk-cf-own') || {}).value || '').slice(0, 300);
                st.step = 2; paint();
            });
            return;
        }

        if (st.step === 1) {
            var qs = lang() === 'en' ? st.branch.en : st.branch.ar;
            var opts = (lang() === 'en' ? st.branch.options.en : st.branch.options.ar)[st.qIndex] || [];
            body += '<p class="zk-plant-say"' + dir(qs[st.qIndex]) + '>' + esc(qs[st.qIndex]) + '</p>';
            body += '<div class="zk-km-opts" data-role="branch">' + opts.map(function (o, i) {
                return '<button type="button" class="zk-km-opt" data-i="' + i + '"><span' + dir(o) + '>' + esc(o) + '</span></button>';
            }).join('') + '</div>';
            body += '</div>';
            el.body.innerHTML = body;
            el.body.querySelectorAll('[data-role="branch"] .zk-km-opt').forEach(function (b) {
                b.addEventListener('click', function () {
                    st.answers.push(Number(b.getAttribute('data-i')));
                    st.qIndex++;
                    if (st.qIndex >= qs.length) { st.step = 2; }
                    paint();
                });
            });
            return;
        }

        /* the end: a choice, never a demand */
        body += '<p class="zk-plant-say">' + esc(t('conflictEnd')) + '</p>' +
            '<p class="zk-km-soft">' + esc(t('conflictMore')) + '</p>' +
            '<div class="zk-km-opts">' +
            '<button type="button" class="zk-km-opt" data-end="close"><span>' + esc(t('conflictClose')) + '</span></button>' +
            '<button type="button" class="zk-km-opt" data-end="understood"><span>' + esc(t('conflictUnderstood')) + '</span></button>' +
            '<button type="button" class="zk-km-opt" data-end="howtalk"><span>' + esc(t('conflictHowTalk')) + '</span></button>' +
            '</div></div>';
        el.body.innerHTML = body;
        el.body.querySelectorAll('[data-end]').forEach(function (b) {
            b.addEventListener('click', function () {
                var what = b.getAttribute('data-end');
                finishConflict(what);
            });
        });
    }

    function finishConflict(what) {
        var st = state.conflict || {};
        /* what is kept: that a session happened, and the family it belonged to.
           Never the words, never the cause text. */
        var rec = {
            at: Date.now(),
            family: (P.conflict.branches[st.cause] || {}).family || 'unknown',
            ended: what
        };
        privGet('conflict').then(function (prev) {
            var list = Array.isArray(prev) ? prev : [];
            list.push(rec);
            privSet('conflict', list.slice(-20));
        });
        state.counts.conflict = (state.counts.conflict || 0) + 1;
        privSet('counts', state.counts);

        var line = what === 'howtalk' ? L({ ar: 'لو حبيت، قول حاجة صغيرة. مش لازم كل حاجة النهاردة.', en: 'If you want, say one small thing. Not everything today.' })
            : what === 'understood' ? L({ ar: 'اللي فيك مش محتاج اسم. ساعات الإحساس بييجي قبل الكلمة.', en: 'What is in you does not need a name. Sometimes the feeling comes before the word.' })
                : L({ ar: 'خلاص. اللي قلته هنا مش هيروح لحد.', en: 'That is it. What you said here goes nowhere.' });
        el.body.innerHTML = '<div class="zk-km-screen zk-km-centre"><span class="zk-km-plant">🌿</span>' +
            '<p class="zk-km-line"' + dir(line) + '>' + esc(line) + '</p>' +
            '<div class="zk-km-actions"><button type="button" class="zk-btn-cream zk-km-wide" id="zk-cf-back">' + esc(t('close')) + '</button></div></div>';
        $('zk-cf-back').addEventListener('click', close);
        state.conflict = null;
    }

    /* ---------- break the wall ---------- */

    function paintWall() {
        var W = P.wall;
        var st = state.wall;
        var qs = lang() === 'en' ? W.questions.en : W.questions.ar;
        var body = '<div class="zk-km-screen">';

        if (state.partner && state.partner.ready && st && st.ready) {
            body += '<p class="zk-plant-say"' + dir(t('wallBoth')) + '>' + esc(t('wallBoth')) + '</p>' +
                '<p class="zk-km-soft">' + esc(t('wallNoPressure')) + '</p>' +
                '<h3 class="zk-plant-h">' + esc(t('wallChallenges')) + '</h3>' +
                '<ul class="zk-plant-challenges">' + (lang() === 'en' ? W.challenges.en : W.challenges.ar).map(function (c) {
                    return '<li><i class="ri-checkbox-circle-line"></i><span' + dir(c) + '>' + esc(c) + '</span></li>';
                }).join('') + '</ul></div>';
            el.body.innerHTML = body;
            return;
        }

        if (st && st.ready) {
            body += '<p class="zk-plant-say">' + esc(t('wallWaiting')) + '</p></div>';
            el.body.innerHTML = body;
            return;
        }

        var idx = st && typeof st.i === 'number' ? st.i : 0;
        if (idx >= qs.length) return;

        var opts = (lang() === 'en' ? W.answers.en : W.answers.ar)[idx] || [];
        body += '<p class="zk-km-line"' + dir(t('wallLead')) + '>' + esc(t('wallLead')) + '</p>' +
            '<p class="zk-plant-say"' + dir(qs[idx]) + '>' + esc(qs[idx]) + '</p>' +
            '<div class="zk-km-opts" data-role="wall">' + opts.map(function (o, i) {
                return '<button type="button" class="zk-km-opt" data-i="' + i + '"><span' + dir(o) + '>' + esc(o) + '</span></button>';
            }).join('') + '</div>' +
            '<div class="zk-km-actions"><button type="button" class="zk-btn-cream zk-km-wide" id="zk-wall-later">' + esc(t('wallNotNow')) + '</button></div>' +
            '</div>';
        el.body.innerHTML = body;

        el.body.querySelectorAll('[data-role="wall"] .zk-km-opt').forEach(function (b) {
            b.addEventListener('click', function () {
                var i = Number(b.getAttribute('data-i'));
                var answers = (state.wall && state.wall.answers) ? state.wall.answers.slice() : [];
                answers[idx] = i;
                var next = { i: idx + 1, answers: answers, ready: false, at: Date.now() };
                /* ready only when the first answer is yes and the second is not a no */
                if (idx === qs.length - 1) {
                    next.ready = answers[0] === 0 && answers[1] !== 2;
                    next.i = qs.length;
                }
                state.wall = next;
                privSet('wall', next);
                if (next.ready) {
                    state.counts.wall = 1;
                    privSet('counts', state.counts);
                    metaSet({ ready: true, at: Date.now() });
                }
                paint();
            });
        });
        var later = $('zk-wall-later');
        if (later) later.addEventListener('click', close);
    }

    /* ---------- memory ---------- */

    function paintMemory() {
        var m = state.memory || {};
        var body = '<div class="zk-km-screen">' +
            '<p class="zk-km-line"' + dir(t('memoryLead')) + '>' + esc(t('memoryLead')) + '</p>' +
            '<div class="zk-plant-mem">' +
            '<div class="zk-plant-mem-row"><span>' + esc(t('memoryAnswers')) + '</span><b>' + (state.traits.length ? '✓' : '—') + '</b></div>' +
            '<div class="zk-plant-mem-row"><span>' + esc(t('memoryDone')) + '</span><b>' + ((m.done || []).length) + '</b></div>' +
            '<div class="zk-plant-mem-row"><span>' + esc(t('memorySeen')) + '</span><b>' + (state.counts.days || 0) + '</b></div>' +
            '</div>' +
            '<p class="zk-km-note">' + esc(t('memoryNever')) + '</p>' +
            '<div class="zk-km-actions"><button type="button" class="zk-btn-cream zk-km-wide" id="zk-mem-clear">' + esc(t('memoryClear')) + '</button></div>' +
            '</div>';
        el.body.innerHTML = body;
        $('zk-mem-clear').addEventListener('click', function () {
            state.memory = { liked: [], done: [], days: [] };
            state.counts = { daily: 0, memories: 0, challenges: 0, days: 0, wall: 0 };
            privSet('memory', state.memory);
            privSet('counts', state.counts);
            privSet('conflict', []);
            el.body.innerHTML = '<div class="zk-km-screen zk-km-centre"><span class="zk-km-plant">🌿</span><p class="zk-km-line">' + esc(t('memoryCleared')) + '</p></div>';
        });
    }

    /* ---------- rewards ---------- */

    function paintRewards() {
        var got = state.rewards || [];
        var all = P.rewards || [];
        var body = '<div class="zk-km-screen">' +
            '<p class="zk-km-line"' + dir(t('rewardsLead')) + '>' + esc(t('rewardsLead')) + '</p>';
        if (!got.length) {
            body += '<p class="zk-km-soft">' + esc(t('rewardsNone')) + '</p>';
        } else {
            body += '<ul class="zk-plant-rewards">' + got.map(function (r) {
                return '<li><i class="ri-award-line"></i><span' + dir(lang() === 'en' ? r.en : r.ar) + '>' + esc(lang() === 'en' ? r.en : r.ar) + '</span></li>';
            }).join('') + '</ul>';
        }
        var left = all.filter(function (r) { return got.indexOf(r) < 0; });
        if (left.length) {
            body += '<h3 class="zk-plant-h">' + esc(t('rewardsNext')) + '</h3><ul class="zk-plant-next">' +
                left.slice(0, 3).map(function (r) {
                    return '<li><i class="ri-lock-line"></i><span' + dir(lang() === 'en' ? r.en : r.ar) + '>' + esc(lang() === 'en' ? r.en : r.ar) + '</span></li>';
                }).join('') + '</ul>';
        }
        body += '</div>';
        el.body.innerHTML = body;
    }

    /* ---------- the card in the plant tab ---------- */

    function paintCard() {
        var host = $('zk-knowme-mount');
        if (!host) return;
        var card = host.querySelector('.zk-km-card');
        if (!card) return;               /* Know Me owns the card until it exists */
        var line = state.traits.length
            ? (state.line || '')
            : L({ ar: 'أنا هنا. لو حبيت أتعرف عليك، اضغط.', en: 'I am here. If you want me to know you, tap.' });
        var foot = card.querySelector('.zk-km-card-foot');
        if (!foot) return;
        /* The way into the plant does not wait for fifty answers. Every screen
           behind it has its own line for a person who has not answered yet
           (the profile says so, the memories say so), so hiding the door until
           the quiz is done hid the whole product from anyone new. */
        if (!foot.querySelector('[data-plant]')) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'zk-btn-rose';
            b.setAttribute('data-plant', '1');
            b.textContent = L({ ar: 'النبتة', en: 'The plant' });
            b.addEventListener('click', function () { open('hub'); });
            foot.insertBefore(b, foot.firstChild);
        }
        var p = card.querySelector('.zk-km-card-line');
        if (p && state.traits.length && line) { p.textContent = line; p.setAttribute('dir', isAr(line) ? 'rtl' : 'auto'); }
        if (state.newReward) {
            var chip = card.querySelector('.zk-km-reward');
            if (!chip) {
                chip = document.createElement('p');
                chip.className = 'zk-km-reward';
                if (p && p.parentNode) p.parentNode.appendChild(chip);
            }
            chip.textContent = (lang() === 'en' ? state.newReward.en : state.newReward.ar);
            chip.setAttribute('dir', isAr(chip.textContent) ? 'rtl' : 'auto');
        }
    }

    /* ---------- the day counts itself when the question is answered ---------- */

    function countDailyIfAnswered(answeredHere) {
        if (!answeredHere && !window.ZKQuestionMine) return;
        try {
            var dk = 'zk_daily_seen_' + state.vault;
            var seenDaily = JSON.parse(localStorage.getItem(dk) || '{}');
            if (seenDaily[dayKey()]) return;
            seenDaily[dayKey()] = 1;
            localStorage.setItem(dk, JSON.stringify(seenDaily));
            state.counts.daily = Object.keys(seenDaily).length;
            privSet('counts', state.counts);
            state.rewards = rewardsEarned();
            noteNewRewards();
            paintCard();
            if (el.wrap && !el.wrap.hidden) paint();
        } catch (e) { }
    }

    function watchDailyAnswer() {
        var d = db();
        try { console.log('[diag] watchDailyAnswer db=' + !!d + ' vault=' + state.vault + ' day=' + dayKey() + ' side=' + state.side); } catch (e) { }
        if (!d || !state.vault) return;
        try {
            d.ref('dq/' + state.vault + '/' + dayKey() + '/' + state.side).on('value', function (snap) {
                /* the room's own flag is set by a different listener, so it can
                   still be false in the same turn as the write: the answer in
                   the snapshot is the fact, not the flag */
                var v = snap && snap.val();
                try { console.log('[diag] dq listener fired: ' + JSON.stringify(v)); } catch (e) { }
                countDailyIfAnswered(!!(v && typeof v.t === 'string' && v.t.trim()));
            });
        } catch (e) { }
    }

    /* ---------- daily: the question of the day from the plant's bank ---------- */

    function dailyToday() {
        var bank = P.daily || [];
        if (!bank.length) return null;
        var n = Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 86400000);
        var skip = 0;
        try { skip = Number(localStorage.getItem('zk_daily_skip_' + state.vault + '_' + dayKey()) || 0); } catch (e) { skip = 0; }
        var item = bank[(n + skip) % bank.length];
        return { item: item, text: lang() === 'en' ? item.en : item.ar };
    }

    /* The room speaks the room's language, not the sheet's: a question in
       Arabic under an English card would be the same mix as a label that never
       moved. */
    function roomIsArabic() {
        try {
            var tab = document.getElementById('zk-tab-btn-space');
            var txt = tab ? tab.textContent : '';
            return /[\u0600-\u06FF]/.test(txt);
        } catch (e) { return false; }
    }
    function roomLang() { return roomIsArabic() ? 'ar' : 'en'; }

    function currentSkip() {
        try { return Number(localStorage.getItem('zk_daily_skip_' + state.vault + '_' + dayKey()) || 0); } catch (e) { return 0; }
    }
    function rerenderDaily() {
        try { if (window.zkRenderDailyQuestion) { window.zkRenderDailyQuestion(); return; } } catch (e) { }
        try { if (typeof window.render === 'function') window.render(); } catch (e) { }
    }
    function setSkip(n) {
        try { localStorage.setItem('zk_daily_skip_' + state.vault + '_' + dayKey(), String(n)); } catch (e) { }
        var d = db();
        if (d && state.vault) {
            try { d.ref('dq/' + state.vault + '/' + dayKey() + '/q').set(n).catch(function () { }); } catch (e) { }
        }
        rerenderDaily();
    }
    function watchDailyIndex() {
        var d = db();
        if (!d || !state.vault) return;
        try {
            d.ref('dq/' + state.vault + '/' + dayKey() + '/q').on('value', function (snap) {
                var v = snap && snap.val();
                if (typeof v !== 'number') return;
                try { localStorage.setItem('zk_daily_skip_' + state.vault + '_' + dayKey(), String(v)); } catch (e) { }
                rerenderDaily();
            }, function () { /* not readable yet: this device keeps its own skip */ });
        } catch (e) { }
    }

    /* "not this" sits beside Save on the day's question. It costs nothing and
       records nothing: no counter, no memory, no message to the other side. */
    function addNotThis() {
        var save = $('zk-dq-save');
        if (!save || $('zk-dq-not')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'zk-dq-not';
        b.className = 'zk-plant-notthis';
        b.textContent = (roomLang() === 'ar') ? 'مش ده' : 'Not this';
        b.addEventListener('click', function () { setSkip(currentSkip() + 1); });
        save.parentNode.appendChild(b);
    }

    /* the page's own question-of-the-day asks this, so the room and the plant
       never show two different questions on the same day */
    window.ATHAR_DAILY = {
        today: function () {
            var bank = P.daily || [];
            if (!bank.length) return null;
            var n = Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 86400000);
            var item = bank[(n + currentSkip()) % bank.length];
            return roomLang() === 'ar' ? item.ar : item.en;
        }
    };

    /* ---------- boot ---------- */

    function boot() {
        /* the voice module repaints through this when its line arrives */
        window.PLANT_PAINT = paint;
        state.vault = vaultId();
        state.side = mySide();
        state.guest = isGuest();
        state.lang = currentLang();
        loadProfile();
        privGet('memory').then(function (v) { if (v) state.memory = v; paintCard(); });
        privGet('counts').then(function (v) { if (v) { state.counts = v; } paintCard(); });
        metaGet(otherSide()).then(function (v) { state.partner = { seen: !!v, ready: !!(v && v.ready), gift: (v && v.gift) || null }; paintCard(); });
        document.addEventListener('athar:lang', function () { state.lang = currentLang(); if (el.wrap && !el.wrap.hidden) paint(); });
        /* a day the plant saw you: counted once per day, privately */
        try {
            var seen = JSON.parse(localStorage.getItem('zk_plant_seen_' + state.vault + '_' + state.side) || 'null') || {};
            var today = dayKey();
            if (!seen[today]) {
                seen[today] = 1;
                var keys = Object.keys(seen).slice(-60);
                var trimmed = {}; keys.forEach(function (k) { trimmed[k] = 1; });
                localStorage.setItem('zk_plant_seen_' + state.vault + '_' + state.side, JSON.stringify(trimmed));
                state.counts.days = keys.length;
                privSet('counts', state.counts);
            } else if (!state.counts.days) {
                state.counts.days = Object.keys(seen).length;
            }
        } catch (e) { }
        try {
            var dk = 'zk_daily_seen_' + state.vault;
            var seenDaily = JSON.parse(localStorage.getItem(dk) || '{}');
            if (window.ZKQuestionMine && !seenDaily[dayKey()]) {
                seenDaily[dayKey()] = 1;
                localStorage.setItem(dk, JSON.stringify(seenDaily));
                state.counts.daily = Object.keys(seenDaily).length;
                privSet('counts', state.counts);
            }
        } catch (e) { }
        setTimeout(paintCard, 800);
        setTimeout(function () { addNotThis(); watchDailyIndex(); }, 1200);
        /* The daily question is one of the five things the day counts, so the
           count has to move the moment it is answered - not on the next open,
           which is where it used to wait. Until now the reward for the first
           answer only appeared after a reload, which reads as a button that
           did nothing. */
        watchDailyAnswer();
        setTimeout(addNotThis, 4000);
        document.addEventListener('athar:lang', function () {
            var b = $('zk-dq-not');
            if (b) b.textContent = (roomLang() === 'ar') ? 'مش ده' : 'Not this';
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.Plant = {
        refreshCard: function () { loadProfile(); paintCard(); },
        open: open,
        /* her answer buttons sometimes have to leave the sheet and put the
           cursor in the room's own question */
        close: close,
        hub: function () { open('hub'); },
        conflict: function () { buildSheet(); el.wrap.hidden = false; startConflict(); },
        lang: currentLang,
        daily: dailyToday
    };
})();
