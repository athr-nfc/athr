/* ==========================================================================
   Question of the day.

   One question, the same one for both of them, chosen from the date so it
   needs nothing in the database to agree.

   What is true of the privacy here, because it is easy to overclaim: neither
   of them is SHOWN the other's answer until both have answered, and the
   panel does not render it, count it, or hint at it before then. Both
   answers do live in the shared vault state, so this is a rule about what
   the page shows, not a secret kept from the data. Anyone who opens the
   console can read both. Making it a real secret needs each answer under its
   own key with a rule that only lets one side read the other's after their
   own exists, and the app reading that key on its own instead of reading the
   whole vault. That is written down, not built.
   ========================================================================== */
(function () {
    'use strict';

    var KEY = 'dailyQ';
    var KEEP = 14;

    // Questions with no flattery in them. They ask for something true.
    // The Arabic is written, not translated: same question, said the way a
    // person says it out loud in Egypt. Index for index with the English.
    var QUESTIONS = [
        'What is one small thing I did this week that you noticed?',
        'What do you want more of from me?',
        'When did you last feel proud of us?',
        'What is something you have not told me yet?',
        'Which ordinary day with me would you live again?',
        'What is one thing you are carrying alone right now?',
        'Where do you want to be with me in a year?',
        'What did I get right lately, and how did it land?',
        'What is one thing you miss about how we were?',
        'What would make this week easier for you?',
        'What do you wish I asked you about?',
        'What is a small thing I could do tomorrow?'
    ];

    var QUESTIONS_AR = [
        'إيه الحاجة الصغيرة اللي عملتها الأسبوع ده ولفتت نظرك؟',
        'إيه اللي نفسك أعمله أكتر؟',
        'إيه آخر حاجة خلّت الفخر بينا يبان؟',
        'إيه الحاجة اللي لسه ما وصلتنيش؟',
        'لو في يوم عادي بينا نعيشه تاني، يبقى أنهي يوم؟',
        'إيه الحاجة اللي على قلبك ومش بتتقال؟',
        'نفسك نكون فين مع بعض بعد سنة؟',
        'إيه آخر حاجة عملتها وكان ليها وقع حلو؟',
        'إيه حاجة من أيام زمان نفسنا ترجع؟',
        'إيه اللي يخلي الأسبوع ده أسهل عليك؟',
        'نفسك أسألك عن إيه؟',
        'إيه حاجة صغيرة أقدر أعملها بكرة؟'
    ];

    var COPY = {
        en: {
            label: "Today's question",
            youSaid: 'You said',
            said: ' said',
            placeholder: 'Your answer…',
            send: 'Answer',
            hint: 'Neither of you is shown the other\u2019s answer until you have both answered.',
            waiting: 'The answer opens when the other side has written theirs.'
        },
        ar: {
            label: 'سؤال النهارده',
            youSaid: 'ردّك',
            said: 'ردّ ',
            placeholder: 'ردّك هنا…',
            send: 'رد',
            hint: 'محدش فيكم هيشوف رد الطرف التاني غير لما الاتنين يردّوا.',
            waiting: 'الرد بيتفتح لما يوصل رد الطرف التاني.'
        }
    };

    function isArabic() {
        try {
            var el = document.documentElement;
            var lang = String(el.getAttribute('lang') || '').toLowerCase();
            if (lang.indexOf('ar') === 0) return true;
            if (String(el.getAttribute('dir') || '').toLowerCase() === 'rtl') return true;
            var stored = String(localStorage.getItem('zk_lang') || '').toLowerCase();
            if (stored) return stored.indexOf('ar') === 0;
        } catch (e) { /* nothing declared: English */ }
        return false;
    }

    function copy() { return COPY[isArabic() ? 'ar' : 'en']; }

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function dayKey(d) {
        d = d || new Date();
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }

    function questionFor(key) {
        var parts = String(key).split('-').map(Number);
        var t = Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
        var days = Math.floor(t / 86400000);
        var list = isArabic() ? QUESTIONS_AR : QUESTIONS;
        return list[((days % list.length) + list.length) % list.length];
    }

    function mySide() {
        var s = String(localStorage.getItem('zekra_partner_side') || 'A').toUpperCase();
        return s === 'B' ? 'B' : 'A';
    }

    function otherSide(s) { return s === 'A' ? 'B' : 'A'; }

    function names() {
        var zk = window.__zkPartnerNames || {};
        var clean = function (v) {
            var s = String(v || '').trim();
            if (!s || s === 'A' || s === 'B' || s.toLowerCase() === 'beloved' || s === 'your person') return '';
            return s;
        };
        return { A: clean(zk.a), B: clean(zk.b) };
    }

    function nameFor(side) {
        var n = names()[side];
        return n || (side === mySide() ? 'you' : 'them');
    }

    function all() {
        var v = window.vaultState && window.vaultState[KEY];
        return (v && typeof v === 'object') ? v : {};
    }

    function today() {
        var t = all()[dayKey()];
        return (t && typeof t === 'object') ? t : {};
    }

    function summary() {
        var t = today();
        var me = mySide(), them = otherSide(me);
        var mine = t[me] && t[me].text ? t[me] : null;
        var theirs = t[them] && t[them].text ? t[them] : null;
        return {
            question: questionFor(dayKey()),
            arabic: isArabic(),
            mine: mine,
            theirs: theirs,
            answered: !!mine,
            both: !!(mine && theirs)
        };
    }

    function write(text) {
        var s = summary();
        // one answer per side per day: a second one never replaces the first
        if (s.answered) return false;
        var clean = String(text || '').trim().slice(0, 400);
        if (!clean) return false;
        var me = mySide();
        var map = Object.assign({}, all());
        var day = Object.assign({}, map[dayKey()] || {});
        day[me] = { text: clean, at: Date.now() };
        map[dayKey()] = day;
        // keep the last two weeks and let the rest go
        var keys = Object.keys(map).sort().slice(-KEEP);
        var trimmed = {};
        keys.forEach(function (k) { trimmed[k] = map[k]; });
        window.vaultState = window.vaultState || {};
        window.vaultState[KEY] = trimmed;
        render();
        try { window.dispatchEvent(new Event('zk-dailyq-change')); } catch (e) {}
        return true;
    }

    var host = null;

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function render() {
        if (!host) return;
        var card = host.querySelector('.zk-dq-card');
        if (!card) return;
        var s = summary();
        card.innerHTML = '';

        var close = el('button', 'zk-dq-close', '\u00D7');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close');
        close.addEventListener('click', hide);
        card.appendChild(close);

        var c = copy();
        card.setAttribute('dir', s.arabic ? 'rtl' : 'ltr');
        card.setAttribute('lang', s.arabic ? 'ar' : 'en');

        card.appendChild(el('p', 'zk-dq-label', c.label));
        card.appendChild(el('p', 'zk-dq-question', s.question));

        if (!s.answered) {
            var field = el('textarea', 'zk-dq-input');
            field.rows = 3;
            field.maxLength = 400;
            field.placeholder = c.placeholder;
            field.setAttribute('dir', s.arabic ? 'rtl' : 'ltr');
            card.appendChild(field);
            var send = el('button', 'zk-dq-send', c.send);
            send.type = 'button';
            send.addEventListener('click', function () {
                if (write(field.value)) hide();
            });
            card.appendChild(send);
            var hint = el('p', 'zk-dq-hint', c.hint);
            card.appendChild(hint);
            return;
        }

        card.appendChild(el('p', 'zk-dq-who', c.youSaid));
        card.appendChild(el('p', 'zk-dq-answer', s.mine.text));

        if (!s.both) {
            card.appendChild(el('p', 'zk-dq-waiting', c.waiting));
            return;
        }

        card.appendChild(el('p', 'zk-dq-who', s.arabic
            ? c.said + nameFor(otherSide(mySide()))
            : nameFor(otherSide(mySide())) + c.said));
        card.appendChild(el('p', 'zk-dq-answer', s.theirs.text));
    }

    // the page hides overlays it does not know about on boot, so the panel
    // carries its own display rather than trusting the cascade
    function paint(on) {
        if (!host) return;
        host.hidden = false;
        if (on) host.style.setProperty('display', 'flex', 'important');
        else host.style.setProperty('display', 'none', 'important');
    }

    function show() {
        if (!host) return;
        render();
        paint(true);
        requestAnimationFrame(function () { host.classList.add('is-open'); });
        setTimeout(function () { if (host.classList.contains('is-open')) paint(true); }, 400);
        var field = host.querySelector('.zk-dq-input');
        if (field) setTimeout(function () { field.focus(); }, 60);
    }

    function hide() {
        if (!host) return;
        host.classList.remove('is-open');
        setTimeout(function () { if (!host.classList.contains('is-open')) paint(false); }, 180);
    }

    function mount() {
        if (document.getElementById('zk-dq')) { host = document.getElementById('zk-dq'); return; }
        host = el('div', 'zk-dq');
        host.id = 'zk-dq';
        host.hidden = true;
        host.setAttribute('role', 'dialog');
        host.setAttribute('aria-modal', 'true');
        var card = el('div', 'zk-dq-card');
        host.appendChild(card);
        host.addEventListener('click', function (e) { if (e.target === host) hide(); });
        document.body.appendChild(host);
    }

    window.ZKDailyQuestion = { summary: summary, open: show, close: hide };

    function boot() {
        mount();
        render();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
