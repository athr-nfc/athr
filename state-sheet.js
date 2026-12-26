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

    function when(ts, now) {
        var t = Number(ts) || 0;
        if (!t) return 'never';
        var gap = (Number(now) || Date.now()) - t;
        if (gap < 0) gap = 0;
        if (gap < 2 * MIN) return 'just now';
        if (gap < HOUR) return Math.round(gap / MIN) + ' min ago';
        if (gap < DAY) return Math.round(gap / HOUR) + ' h ago';
        var days = Math.floor(gap / DAY);
        if (days === 1) return 'yesterday';
        return days + ' days ago';
    }

    function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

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
            label: 'You, last here',
            value: mineAt ? when(mineAt, now) : 'not recorded yet',
            src: 'from presence'
        });
        rows.push({
            key: 'them',
            label: 'Them, last here',
            value: theirAt ? when(theirAt, now)
                : (theirs > 0 ? 'not seen in the room · something done today' : 'they have not been here yet'),
            src: 'from presence'
        });

        rows.push({
            key: 'today',
            label: 'Today',
            value: done > 0
                ? done + ' of ' + total + ' done · ' + mine + ' by you · ' + theirs + ' by them'
                : 'Nothing done yet · open TODAY TASK',
            src: "from today's five things"
        });

        var waiting = [];
        if (onThem) waiting.push(plural(onThem, 'thing', 'things') + ' on them');
        if (onMe) waiting.push(plural(onMe, 'thing', 'things') + ' on you');
        rows.push({
            key: 'waiting',
            label: 'Waiting',
            value: waiting.length ? waiting.join(' · ') : (done >= total ? 'Nothing · the day is done' : 'Nothing is half-done'),
            src: 'from who has answered'
        });

        rows.push({
            key: 'kept',
            label: 'Kept',
            value: moments > 0 ? plural(moments, 'moment kept', 'moments kept') : 'Nothing kept yet · add the first in Together',
            src: 'from the moments feed'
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
        if (whenEl) whenEl.textContent = s.newest ? 'as of ' + when(s.newest, Date.now()) : 'nothing recorded yet';
        return s;
    }

    function refresh() { return paint(); }

    function boot() {
        paint();
        document.addEventListener('athar:today', refresh);
        try {
            if (window.ZekraPresence && typeof window.ZekraPresence.on === 'function') window.ZekraPresence.on(refresh);
        } catch (e) { /* the sheet still paints from what it has */ }
        setInterval(refresh, 20000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.StateSheet = { compute: compute, read: readSignals, paint: paint, refresh: refresh, when: when };
})();
