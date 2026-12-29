/* حالة · what the room knows about the two of them right now.

   A plain list of facts, each with where it came from: who was last here, what
   the day holds, what is waiting on whom, what is kept. No model, no storage,
   no database writes - every line is read from the same sources the cards
   below already use, so the sheet cannot say anything the room does not know.

   An empty row always says where to put the thing; a blank row is not allowed.
*/
(function () {
    'use strict';

    var MIN = 60 * 1000;
    var HOUR = 60 * MIN;
    var DAY = 24 * HOUR;

    function $(id) { return document.getElementById(id); }

    /* The words are the room's, not this file's: room-words.js holds them in
       both languages and athar:lang says when the room changed language. */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }

    function when(ts, now) {
        var at = Number(ts) || 0;
        if (!at) return t('knows.never');
        var gap = (Number(now) || Date.now()) - at;
        if (gap < 0) gap = 0;
        if (gap < 2 * MIN) return t('knows.justNow');
        if (gap < HOUR) return t('knows.minAgo', { n: Math.round(gap / MIN) });
        if (gap < DAY) return t('knows.hourAgo', { n: Math.round(gap / HOUR) });
        var days = Math.floor(gap / DAY);
        if (days === 1) return t('knows.yesterday');
        return t('knows.daysAgo', { n: days });
    }

    function plural(n, one, many) { return t(n === 1 ? one : many, { n: n }); }

    /* sig: { now, today: {done,total,items:[{a,b}]}, presence: {side,A,B}, moments } */
    function compute(sig) {
        sig = sig || {};
        var now = Number(sig.now) || Date.now();
        var today = sig.today || null;
        var presence = sig.presence || null;
        var moments = Math.max(0, Number(sig.moments) || 0);

        var side = (presence && presence.side) || 'A';
        var otherSide = side === 'A' ? 'B' : 'A';
        var mineAt = (presence && presence[side] && Number(presence[side].at)) || 0;
        var theirAt = (presence && presence[otherSide] && Number(presence[otherSide].at)) || 0;

        var items = (today && Array.isArray(today.items)) ? today.items : [];
        var total = (today && Number(today.total)) || 5;
        var done = Math.max(0, Math.min(total, (today && Number(today.done)) || 0));
        var mine = items.filter(function (it) { return it && it.a; }).length;
        var theirs = items.filter(function (it) { return it && it.b; }).length;
        var onThem = items.filter(function (it) { return it && it.a && !it.b; }).length;
        var onMe = items.filter(function (it) { return it && it.b && !it.a; }).length;
        if (!items.length) { mine = done; theirs = 0; }

        var rows = [];

        rows.push({
            key: 'you',
            label: t('knows.labelYou'),
            value: mineAt ? when(mineAt, now) : t('knows.notRecorded'),
            src: t('knows.srcRoom')
        });
        rows.push({
            key: 'them',
            label: t('knows.labelThem'),
            value: theirAt ? when(theirAt, now)
                : (theirs > 0 ? t('knows.doneToday') : t('knows.notHereYet')),
            src: t('knows.srcRoom')
        });

        rows.push({
            key: 'today',
            label: t('knows.labelToday'),
            value: done > 0
                ? t('knows.doneOf', { done: done, total: total, mine: mine, theirs: theirs })
                : t('knows.nothingDone'),
            src: t('knows.srcFive')
        });

        var waiting = [];
        if (onThem) waiting.push(t(onThem === 1 ? 'knows.thingOnThem' : 'knows.thingsOnThem', { n: onThem }));
        if (onMe) waiting.push(t(onMe === 1 ? 'knows.thingOnYou' : 'knows.thingsOnYou', { n: onMe }));
        rows.push({
            key: 'waiting',
            label: t('knows.labelWaiting'),
            value: waiting.length ? waiting.join(' · ') : (done >= total ? t('knows.dayDone') : t('knows.halfDone')),
            src: t('knows.srcAnswered')
        });

        rows.push({
            key: 'kept',
            label: t('knows.labelKept'),
            value: moments > 0 ? t(moments === 1 ? 'knows.momentOne' : 'knows.moments', { n: moments }) : t('knows.nothingKept'),
            src: t('knows.srcKept')
        });

        var newest = Math.max(mineAt, theirAt);
        return { rows: rows, newest: newest, numbers: { done: done, total: total, mine: mine, theirs: theirs, onThem: onThem, onMe: onMe, moments: moments } };
    }

    function readSignals() {
        var today = null;
        try {
            if (window.ZekraCompanion && typeof window.ZekraCompanion.today === 'function') today = window.ZekraCompanion.today();
        } catch (e) { /* fall through */ }
        if (!today && window.ZKToday) today = window.ZKToday;

        var presence = null;
        try {
            if (window.ZekraPresence && typeof window.ZekraPresence.state === 'function') presence = window.ZekraPresence.state();
        } catch (e) { presence = null; }

        var moments = 0;
        var badge = $('zk-moments-count-badge');
        if (badge) {
            var n = parseInt(String(badge.textContent || '').trim(), 10);
            if (isFinite(n) && n > 0) moments = n;
        }
        return { now: Date.now(), today: today, presence: presence, moments: moments };
    }

    function paint(sheet) {
        var s = sheet || compute(readSignals());
        var list = $('of-knows-list');
        if (list) {
            list.innerHTML = s.rows.map(function (row) {
                return '<div class="of-knows-row" data-row="' + row.key + '">' +
                    '<span class="of-knows-label">' + row.label + '</span>' +
                    '<span class="of-knows-value">' + row.value + '</span>' +
                    '<span class="of-knows-src">' + row.src + '</span>' +
                    '</div>';
            }).join('');
        }
        var whenEl = $('of-knows-when');
        if (whenEl) whenEl.textContent = s.newest ? t('knows.asOf', { when: when(s.newest, Date.now()) }) : t('knows.nothingRecorded');
        return s;
    }

    function refresh() { return paint(); }

    function boot() {
        paint();
        document.addEventListener('athar:today', refresh);
        document.addEventListener('athar:lang', refresh);
        try {
            if (window.ZekraPresence && typeof window.ZekraPresence.on === 'function') window.ZekraPresence.on(refresh);
        } catch (e) { /* the sheet still paints from what it has */ }
        setInterval(refresh, 20000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.StateSheet = { compute: compute, read: readSignals, paint: paint, refresh: refresh, when: when };
})();
