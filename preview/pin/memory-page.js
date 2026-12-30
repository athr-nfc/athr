/* ذاكرة · what the plant keeps, and who can see each line of it.

   Two sections, and the audience is written on every row rather than in a
   footnote: what both of them made, and what is only yours. Nothing here reads
   the other person's private side, and nothing is derived about them from it.

   Reads: the moments count the room already publishes, the room's name, your
   own Know Me answers (knowme/<vault>/<side>), your own answer to today's
   question. Writes: exactly one - taking back your own Know Me answers, which
   the rules already allow for that side alone.
*/
(function () {
    'use strict';

    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

    /* The words are the room's, not this file's: room-words.js holds them in
       both languages and athar:lang says when the room changed language. */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }
    function plural(n, one, many) { return t(n === 1 ? one : many, { n: n }); }

    function db() { return window.firebaseData || null; }
    function vaultId() {
        try {
            if (window.SanctuaryEngine && typeof SanctuaryEngine.getActiveUID === 'function') {
                var u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return String(u);
            }
        } catch (e) { /* fall through */ }
        return null;
    }
    function side() {
        try {
            var p = window.ZekraPresence && window.ZekraPresence.state ? window.ZekraPresence.state() : null;
            if (p && p.side) return p.side;
        } catch (e) { /* fall through */ }
        try { return localStorage.getItem('zekra_partner_side') === 'B' ? 'B' : 'A'; } catch (e) { return 'A'; }
    }

    /* shared: what both of them can already read. private: the person's own side
       only - this file never asks for the other side, so it cannot show it. */
    function compute(sig) {
        sig = sig || {};
        var moments = Math.max(0, Number(sig.moments) || 0);
        var name = String(sig.name || '').trim();
        var knowme = sig.knowme || null;
        var dq = sig.dq || null;

        var shared = [];
        shared.push({
            key: 'moments',
            label: t('mem.moments'),
            value: moments > 0 ? plural(moments, 'mem.momentOne', 'mem.momentsMany') : t('mem.nothingKept'),
            who: t('mem.bothSee'),
            filled: moments > 0
        });
        shared.push({
            key: 'name',
            label: t('mem.roomName'),
            value: name || t('mem.notNamed'),
            who: t('mem.bothSee'),
            filled: !!name
        });

        var mine = [];
        var answers = knowme && knowme.answers ? Object.keys(knowme.answers).length : 0;
        mine.push({
            key: 'knowme',
            label: t('mem.knowMe'),
            value: answers > 0 ? plural(answers, 'mem.answerOne', 'mem.answers') : t('mem.nothingAnswered'),
            who: t('mem.onlyYou'),
            canRemove: answers > 0,
            filled: answers > 0
        });
        mine.push({
            key: 'dq',
            label: t('mem.dqLabel'),
            value: dq ? t('mem.answeredToday') : t('mem.notAnswered'),
            who: t('mem.onlyYou'),
            canRemove: false,
            filled: !!dq
        });

        /* the head can never claim more than the rows below it show: a row
           counts only when it actually holds something */
        var sharedFilled = shared.filter(function (r) { return r.filled; }).length;
        var mineFilled = mine.filter(function (r) { return r.filled; }).length;
        var head;
        if (!sharedFilled && !mineFilled) head = t('mem.headNothing');
        else if (sharedFilled && mineFilled) head = t('mem.headBoth', { shared: sharedFilled, mine: mineFilled });
        else if (sharedFilled) head = t('mem.headShared', { shared: sharedFilled });
        else head = t('mem.headMine', { mine: mineFilled });
        return { shared: shared, mine: mine, head: head, counts: { shared: sharedFilled, mine: mineFilled, answers: answers, moments: moments } };
    }

    function paint(sheet) {
        var s = sheet || compute(window.__ZK_MEMORY_SIGNALS || {});
        function rows(list, extra) {
            return list.map(function (r) {
                return '<div class="zk-mem-row" data-row="' + r.key + '">' +
                    '<div class="zk-mem-main"><span class="zk-mem-label">' + esc(r.label) + '</span>' +
                    '<span class="zk-mem-value">' + esc(r.value) + '</span></div>' +
                    '<div class="zk-mem-foot"><span class="zk-mem-who">' + esc(r.who) + '</span>' +
                    (r.canRemove && extra ? '<button type="button" class="zk-mem-remove" data-remove="' + r.key + '">' + esc(t('mem.takeBack')) + '</button>' : '') +
                    '</div></div>';
            }).join('');
        }
        var sharedHost = $('zk-mem-shared');
        if (sharedHost) sharedHost.innerHTML = rows(s.shared, false);
        var mineHost = $('zk-mem-mine');
        if (mineHost) mineHost.innerHTML = rows(s.mine, true);
        var count = $('zk-mem-count');
        if (count) count.textContent = s.head;
        return s;
    }

    async function load() {
        var v = vaultId();
        var d = db();
        var sig = { moments: 0, name: '', knowme: null, dq: null };
        var badge = $('zk-moments-count-badge');
        if (badge) { var n = parseInt(String(badge.textContent || '').trim(), 10); if (isFinite(n) && n > 0) sig.moments = n; }
        /* plant-name.js publishes the name as a plain string on window.ZKPlantName
           and keeps its card API on window.ZKPlantNameCard - asking the string for
           a .get() is how this row lied for a day. The room's own heading is the
           second source, for the moment before the string is set. */
        try {
            var live = String(window.ZKPlantName || '').trim();
            if (!live) {
                var heading = $('zk-room-plant-name');
                if (heading) live = String(heading.textContent || '').trim();
            }
            sig.name = live;
        } catch (e) { /* no name yet */ }
        if (d && v) {
            try {
                var mineSide = side();
                var snap = await d.ref('knowme/' + v + '/' + mineSide).once('value');
                sig.knowme = snap && snap.val ? snap.val() : null;
                var day = new Date();
                var key = day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0');
                var a = await d.ref('dq/' + v + '/' + key + '/' + mineSide).once('value');
                sig.dq = a && a.val ? a.val() : null;
            } catch (e) { /* refused: the rows still say what is not known */ }
        }
        window.__ZK_MEMORY_SIGNALS = sig;
        return paint();
    }

    async function takeBack() {
        var v = vaultId();
        var d = db();
        if (!v || !d) return false;
        try {
            await d.ref('knowme/' + v + '/' + side()).remove();
            await load();
            return true;
        } catch (e) { return false; }
    }

    /* the one sentence a browser dialog shows: it is asked in the room's
       language like every other line */
    function langConfirm() {
        var ar = false;
        try { ar = (window.RoomWords ? RoomWords.lang() : 'en') === 'ar'; } catch (e) { ar = false; }
        return ar
            ? 'ده بيشيل إجابات التعارف بتاعتك من النبتة. إنت بس اللي شايفها، فمحدش تاني هيخسر حاجة.'
            : 'This removes your Know Me answers from the plant. Only you can see them, so nobody else loses anything.';
    }

    function boot() {
        try { load(); } catch (e) { /* the rows still paint from what is known */ }
        var host = $('zk-mem-mine');
        if (host && host.addEventListener) {
            host.addEventListener('click', function (ev) {
                var btn = ev.target && ev.target.closest ? ev.target.closest('[data-remove]') : null;
                if (!btn) return;
                if (!window.confirm(langConfirm())) return;
                takeBack();
            });
        }
        document.addEventListener('athar:today', function () { load(); });
        document.addEventListener('athar:lang', function () { load(); });
        setInterval(function () { load(); }, 30000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.MemoryPage = { compute: compute, paint: paint, load: load, takeBack: takeBack, side: side };
})();
