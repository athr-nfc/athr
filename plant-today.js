/* ==========================================================================
   ATHAR · today, inside the plant

   The five things a day is made of - a photo, a note, a doodle, a voice, and
   the question - were counted in one place: the small "0/5" badge on the Today
   tab. To see it you had to open the room and then open the tab, so a couple
   could close the room without ever learning that three things were waiting.

   This puts the count inside the plant, in two shapes, chosen by
   window.ZK_TODAY_PLACEMENT before this file loads:

     'card'  a small designed card between the growth card and the buttons:
             the line in the plant's voice, a slim bar, five dots, and the
             finished state in green with the reward line. Adds about 96px.
     'bar'   a full-width band on the growth card's own bottom edge: the
             sentence on the left, the dots on the right, a hairline progress
             line along its top. Adds about 40px.

   Both are unmistakably an addition, and both say the same four things: how
   many are waiting, how many are done, who did what, and a finished state.
   They read the count through the companion that owns it, so the plant and the
   Today tab can never disagree, and they add no data of their own.

   It is a reminder, never a reproach: nothing is locked, nothing is lost, and a
   day that was missed simply reads as a day with things waiting.
   ========================================================================== */
(function () {
    'use strict';

    var PLACEMENT = window.ZK_TODAY_PLACEMENT === 'bar' ? 'bar' : 'card';
    var SEEN_KEY = 'zk_today_seen_v1_';
    var REWARD_MS = 4200;

    var T = {
        ar: {
            eyebrow: 'مهام النهارده',
            remainingOne: 'مهمة واحدة مستنياكم النهارده 🌱',
            remainingTwo: 'مهمتين مستنياكم النهارده 🌱',
            remainingFew: '{n} مهام مستنياكم النهارده 🌱',
            remainingMany: '{n} مهمة مستنياكم النهارده 🌱',
            done: 'خلصتوا مهام النهارده · {n} من {n} 🤍',
            reward: 'حلو! اهتمامكم بيفرق مع النبتة.',
            open: 'افتح مهام النهارده',
            dotDone: 'اتعملت',
            dotMine: 'انت عملتها',
            dotTheirs: 'هو عملها',
            dotNone: 'لسه'
        },
        en: {
            eyebrow: 'TODAY TASK',
            remainingOne: 'One thing is waiting for you today 🌱',
            remainingTwo: 'Two things are waiting for you today 🌱',
            remainingFew: '{n} things are waiting for you today 🌱',
            remainingMany: '{n} things are waiting for you today 🌱',
            done: 'Today is done · {n} of {n} 🤍',
            reward: 'Nice. That one counts for the plant.',
            open: 'Open today',
            dotDone: 'done',
            dotMine: 'you did this one',
            dotTheirs: 'they did this one',
            dotNone: 'still open'
        }
    };

    var lastDone = null;
    var lastDay = '';
    var rewardTimer = null;

    function el(id) { return document.getElementById(id); }

    /* The page's own language, read the way the companion reads it: the room is
       Arabic only when the page itself says so. */
    function isArabic() {
        try {
            var root = document.documentElement;
            var lang = String(root.getAttribute('lang') || '').toLowerCase();
            if (lang.indexOf('ar') === 0) return true;
            if (String(root.getAttribute('dir') || '').toLowerCase() === 'rtl') return true;
            var page = String(root.getAttribute('data-zk-lang') || '').toLowerCase();
            if (page) return page.indexOf('ar') === 0;
        } catch (e) { /* nothing declared: English */ }
        return false;
    }

        var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    function arDigits(v) { return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return AR_DIGITS[Number(d)]; }); }
function t(key, vars) {
        var table = isArabic() ? T.ar : T.en;
        /* never the key: a field name on screen is worse than a gap */
        var s = table[key] != null ? table[key] : (T.en[key] != null ? T.en[key] : '');
        if (vars) {
            Object.keys(vars).forEach(function (k) {
                s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
            });
        }
        if (isArabic()) s = arDigits(s);
        return s;
    }

    /* What the room already knows. The companion owns the four rituals and the
       question; this only asks it, so there is one source of truth. */
    function status() {
        try {
            if (window.ZekraCompanion && typeof window.ZekraCompanion.today === 'function') {
                var s = window.ZekraCompanion.today();
                if (s && typeof s.done === 'number') return s;
            }
        } catch (e) { /* fall through to the last published copy */ }
        var published = window.ZKToday;
        if (published && typeof published.done === 'number') return published;
        return null;
    }

    function compute(s) {
        var total = s.total || 5;
        var done = Math.max(0, Math.min(total, s.done || 0));
        return {
            day: s.day || '',
            total: total,
            done: done,
            remaining: Math.max(0, total - done),
            allDone: done >= total,
            items: Array.isArray(s.items) ? s.items : []
        };
    }

    function vaultId() {
        try {
            if (window.SanctuaryEngine && typeof SanctuaryEngine.getActiveUID === 'function') {
                var u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return String(u);
            }
        } catch (e) { /* nothing yet */ }
        try { if (window.currentUser) return String(window.currentUser); } catch (e) { /* nothing */ }
        return 'vault';
    }

    function seenKey(day) { return SEEN_KEY + vaultId() + '_' + day; }

    function readSeen(day) {
        try {
            var raw = localStorage.getItem(seenKey(day));
            var n = raw == null ? null : Number(raw);
            return (n === null || !isFinite(n)) ? null : n;
        } catch (e) { return null; }
    }

    function writeSeen(day, n) {
        try { localStorage.setItem(seenKey(day), String(n)); } catch (e) { /* private mode */ }
    }

    function remainingLine(n) {
        if (n === 1) return t('remainingOne');
        if (n === 2) return t('remainingTwo');
        if (n >= 3 && n <= 10) return t('remainingFew', { n: n });
        return t('remainingMany', { n: n });
    }


    function dotClass(item) {
        if (item.a && item.b) return 'is-both';
        if (item.a) return 'is-mine';
        if (item.b) return 'is-theirs';
        return 'is-none';
    }

    function dotTitle(item) {
        if (item.a && item.b) return t('dotDone');
        if (item.a) return t('dotMine');
        if (item.b) return t('dotTheirs');
        return t('dotNone');
    }

    function dotsHtml(st, cls) {
        var items = st.items.length ? st.items : [{}, {}, {}, {}, {}];
        return items.map(function (item) {
            return '<span class="' + cls + ' ' + dotClass(item) + '" title="' + dotTitle(item) + '"></span>';
        }).join('');
    }

    function openToday() {
        try {
            if (window.ZekraCompanion && typeof window.ZekraCompanion.open === 'function') {
                window.ZekraCompanion.open('rituals');
                return;
            }
        } catch (e) { /* fall through */ }
        var tab = document.getElementById('zk-tab-btn-rituals');
        if (tab) tab.click();
    }

    function wireTap(host) {
        host.addEventListener('click', function (ev) {
            if (ev && ev.target && ev.target.closest && ev.target.closest('[data-no-open]')) return;
            openToday();
        });
        host.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openToday(); }
        });
    }

    /* --- shape 1: a small designed card ---------------------------------- */

    function CardShape() {
        var host = null, line = null, count = null, fill = null, dots = null, reward = null, speaking = false;

        return {
            mount: function () {
                /* the card belongs to the TODAY TASK tab: it is mounted where the
                   page says, and only falls back to the growth card if that slot
                   is not there */
                var slot = document.getElementById('zk-today-mount');
                var growth = document.querySelector('.zk-room-growth');
                if (!slot && (!growth || !growth.parentNode)) return false;
                host = document.createElement('div');
                host.className = 'zk-today-card';
                host.setAttribute('role', 'button');
                host.setAttribute('tabindex', '0');
                host.innerHTML =
                    '<div class="zk-today-card-top">' +
                    '<span class="zk-today-card-eyebrow"></span>' +
                    '<span class="zk-today-card-count"></span>' +
                    '</div>' +
                    '<p class="zk-today-card-line"></p>' +
                    '<div class="zk-today-card-dots"></div>' +
                    '<div class="zk-today-card-foot">' +
                    '<div class="zk-meter-track zk-today-card-track"><div class="zk-meter-fill" id="zk-today-card-fill"></div></div>' +
                    '<span class="zk-today-card-open"></span>' +
                    '</div>' +
                    '<p class="zk-today-card-reward" hidden></p>';
                if (slot) slot.appendChild(host);
                else growth.parentNode.insertBefore(host, growth.nextSibling);
                line = host.querySelector('.zk-today-card-line');
                count = host.querySelector('.zk-today-card-count');
                fill = host.querySelector('.zk-meter-fill') || host.querySelector('#zk-today-card-fill');
                dots = host.querySelector('.zk-today-card-dots');
                reward = host.querySelector('.zk-today-card-reward');
                wireTap(host);
                return true;
            },
            render: function (st) {
                if (!host) return;
                host.hidden = false;
                host.classList.toggle('is-done', st.allDone);
                host.querySelector('.zk-today-card-eyebrow').textContent = t('eyebrow');
                count.textContent = st.allDone ? '\u2713' : String(st.remaining);
                line.textContent = st.allDone ? t('done', { n: st.total }) : remainingLine(st.remaining);
                fill.style.width = Math.round((st.done / st.total) * 100) + '%';
                dots.innerHTML = dotsHtml(st, 'zk-today-card-dot');
                host.querySelector('.zk-today-card-open').textContent = t('open');
                host.setAttribute('aria-label', st.allDone ? t('done', { n: st.total }) : remainingLine(st.remaining));
                if (!speaking) reward.hidden = true;
            },
            hide: function () { if (host) host.hidden = true; },
            say: function (text) {
                if (!reward) return;
                speaking = true;
                reward.textContent = text;
                reward.hidden = false;
                if (rewardTimer) clearTimeout(rewardTimer);
                rewardTimer = setTimeout(function () {
                    speaking = false;
                    reward.hidden = true;
                    rewardTimer = null;
                }, REWARD_MS);
            }
        };
    }

    /* --- shape 2: a band on the growth card's bottom edge ----------------- */

    function BarShape() {
        var host = null, line = null, count = null, fill = null, dots = null;

        return {
            mount: function () {
                var growth = document.querySelector('.zk-room-growth');
                if (!growth) return false;
                growth.classList.add('zk-growth-has-bar');
                host = document.createElement('div');
                host.className = 'zk-today-bar';
                host.setAttribute('role', 'button');
                host.setAttribute('tabindex', '0');
                host.innerHTML =
                    '<div class="zk-today-bar-row">' +
                    '<span class="zk-today-bar-eyebrow"></span>' +
                    '<span class="zk-today-bar-dots"></span>' +
                    '</div>' +
                    '<div class="zk-today-bar-main">' +
                    '<span class="zk-today-bar-count"></span>' +
                    '<span class="zk-today-bar-line"></span>' +
                    '</div>' +
                    '<div class="zk-today-bar-track"><div class="zk-today-bar-fill" id="zk-today-bar-fill"></div></div>';
                growth.appendChild(host);
                line = host.querySelector('.zk-today-bar-line');
                count = host.querySelector('.zk-today-bar-count');
                fill = host.querySelector('.zk-today-bar-fill') || host.querySelector('#zk-today-bar-fill');
                dots = host.querySelector('.zk-today-bar-dots');
                wireTap(host);
                return true;
            },
            render: function (st) {
                if (!host) return;
                host.hidden = false;
                host.classList.toggle('is-done', st.allDone);
                host.querySelector('.zk-today-bar-eyebrow').textContent = t('eyebrow');
                count.textContent = st.allDone ? '\u2713' : String(st.remaining);
                line.textContent = st.allDone ? t('done', { n: st.total }) : remainingLine(st.remaining);
                fill.style.width = Math.round((st.done / st.total) * 100) + '%';
                dots.innerHTML = dotsHtml(st, 'zk-today-bar-dot');
                host.setAttribute('aria-label', st.allDone ? t('done', { n: st.total }) : remainingLine(st.remaining));
                host.setAttribute('title', st.allDone ? t('done', { n: st.total }) : remainingLine(st.remaining));
            },
            hide: function () { if (host) host.hidden = true; },
            say: function (text) {
                if (!line) return;
                host.classList.add('is-saying');
                line.textContent = text;
                if (rewardTimer) clearTimeout(rewardTimer);
                rewardTimer = setTimeout(function () {
                    host.classList.remove('is-saying');
                    rewardTimer = null;
                    paint(status());
                }, REWARD_MS);
            }
        };
    }

    var shape = PLACEMENT === 'bar' ? BarShape() : CardShape();
    var mounted = false;

    /* the pot is the only thing a customer sees before opening the room, so it
       carries the count: on while something is waiting, gone when the day is
       done, and it never says the same thing twice in a row */
    /* The two badges are a bare number - "5" - so the room's numeral pass has
       no pattern to catch and an Arabic room showed a Latin digit. Painted
       here, in the room's own digits. */
    function num(n) {
        var s = String(n == null ? '' : n);
        var ar = false;
        try { ar = !!(window.RoomLang && window.RoomLang.current && window.RoomLang.current() === 'ar'); } catch (e) { }
        if (!ar) return s;
        var D = ['\u0660', '\u0661', '\u0662', '\u0663', '\u0664', '\u0665', '\u0666', '\u0667', '\u0668', '\u0669'];
        return s.replace(/[0-9]/g, function (d) { return D[Number(d)]; });
    }

    function paintPot(st) {
        var left = st ? st.remaining : 0;
        var waiting = left > 0;
        var label = left + (left === 1 ? ' thing waiting today' : ' things waiting today');

        var badge = document.getElementById('zk-pet-today-badge');
        if (badge) {
            badge.textContent = waiting ? num(left) : '';
            badge.hidden = !waiting;
            if (waiting) badge.setAttribute('title', label);
            else badge.removeAttribute('title');
        }

        /* The same count, on the tab that owns the day. A customer who never
           opened the pot, or never noticed it, still sees how many of today's
           things are waiting - and the number goes quiet when the day is done. */
        var tab = document.getElementById('zk-ritual-progress-badge');
        if (tab) {
            tab.textContent = waiting ? num(left) : '';
            tab.hidden = !waiting;
            tab.classList.toggle('is-waiting', waiting);
            if (waiting) tab.setAttribute('title', label);
            else tab.removeAttribute('title');
        }
    }

    function paint(s) {
        if (!mounted) return;
        if (!s) { shape.hide(); paintPot(null); return; }
        var st = compute(s);
        shape.render(st);
        paintPot(st);

        /* One short line when something is finished - never on the first paint
           of a page, and never twice for the same count, so a reload cannot
           turn a reminder into nagging. */
        if (st.day && st.day !== lastDay) {
            lastDay = st.day;
            lastDone = readSeen(st.day);
        }
        if (lastDone === null) {
            lastDone = st.done;
            writeSeen(st.day, st.done);
        } else if (st.done > lastDone) {
            shape.say(st.allDone ? t('done', { n: st.total }) : t('reward'));
            lastDone = st.done;
            writeSeen(st.day, st.done);
        } else if (st.done < lastDone) {
            lastDone = st.done;
            writeSeen(st.day, st.done);
        }
    }

    function refresh() { paint(status()); }

    function boot() {
        mounted = !!shape.mount();
        if (!mounted) return;
        document.addEventListener('athar:today', function (ev) {
            paint((ev && ev.detail) || status());
        });
        document.addEventListener('athar:lang', refresh);
        refresh();
        /* The question is answered outside the companion's own render, so the
           count is asked again on a slow clock as well as on the event. It
           reads local state only - no request, no write. */
        setInterval(refresh, 5000);
        [400, 1200, 3000].forEach(function (ms) { setTimeout(refresh, ms); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.ZKTodayStrip = { refresh: refresh, status: status, placement: PLACEMENT };
})();
