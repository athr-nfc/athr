/* THE FEEL STATE · what the room can honestly say about the two of them now.

   No model, no storage, no database writes. It reads what the room already
   keeps - who was here, what was done today, how much is kept - and says it in
   one line at the top of OUR FEELING. Every word is backed by a number the
   cards below already show, so nothing here can be invented.

   The states, in the order they win:
     new        nothing has happened in this room yet
     together   they were here today too
     quiet      they have not been here for two days or more
     waiting    they have not been here today, and I have already done something
     you-first  they have not been here today, and nothing has been done yet
*/
(function () {
    'use strict';

    var DAY_MS = 24 * 60 * 60 * 1000;

    function $(id) { return document.getElementById(id); }

    /* The words are the room's, not this file's: room-words.js holds them in
       both languages and athar:lang says when the room changed language. */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }

    function dayOf(ts) {
        try {
            var d = new Date(Number(ts));
            if (isNaN(d.getTime())) return null;
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        } catch (e) { return null; }
    }

    function todayKey(now) {
        return dayOf(now || Date.now());
    }

    function daysSince(ts, now) {
        var then = Number(ts) || 0;
        if (!then) return null;
        var days = Math.floor(((now || Date.now()) - then) / DAY_MS);
        return days < 0 ? 0 : days;
    }

    function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

    /* sig: {
         now,          // milliseconds
         today,        // { done, total, items: [{ a, b }] } or null
         presence,     // { A: { at }, B: { at }, side } or null
         moments       // number kept
       } */
    function compute(sig) {
        sig = sig || {};
        var now = Number(sig.now) || Date.now();
        var today = sig.today || null;
        var presence = sig.presence || null;
        var moments = Math.max(0, Number(sig.moments) || 0);
        var total = (today && Number(today.total)) || 5;
        var done = Math.max(0, Math.min(total, (today && Number(today.done)) || 0));

        var items = (today && Array.isArray(today.items)) ? today.items : [];
        var mine = items.filter(function (it) { return it && it.a; }).length;
        var theirs = items.filter(function (it) { return it && it.b; }).length;
        if (!items.length) {
            mine = done;
            theirs = 0;
        }

        var side = (presence && presence.side) || 'A';
        var otherSide = side === 'A' ? 'B' : 'A';
        var mineRow = presence && presence[side];
        var theirRow = presence && presence[otherSide];
        var theirAt = (theirRow && Number(theirRow.at)) || 0;
        var theirToday = !!theirAt && dayOf(theirAt) === todayKey(now);
        /* something they finished today is the same fact as being here: the card
           must never say "waiting on them" while their side of the day is done */
        var theyWereHereToday = theirToday || theirs > 0;
        var theirDays = daysSince(theirAt, now);

        /* a room is new when nobody but me has ever been in it and nothing has
           been kept: my own presence today is not history */
        var anythingYet = theirAt > 0 || done > 0 || moments > 0;

        var state;
        if (!anythingYet) {
            state = {
                key: 'new',
                name: t('feel.newName'),
                why: t('feel.newWhy')
            };
        } else if (theyWereHereToday) {
            state = {
                key: 'together',
                name: t('feel.togetherName'),
                why: t('feel.togetherWhy')
            };
        } else if (theirDays !== null && theirDays >= 2) {
            state = {
                key: 'quiet',
                name: t('feel.quietName', { n: theirDays }),
                why: t('feel.quietWhy', { n: theirDays })
            };
        } else if (done > 0 || mine > 0) {
            state = {
                key: 'waiting',
                name: t('feel.waitingName'),
                why: t('feel.waitingWhy')
            };
        } else {
            state = {
                key: 'you-first',
                name: t('feel.firstName'),
                why: t('feel.firstWhy')
            };
        }

        var chips = [];
        if (state.key === 'together') chips.push(theirToday ? t('feel.chipBoth') : t('feel.chipTheirs'));
        else if (theirDays !== null && theirDays === 1) chips.push(t('feel.chipYesterday'));
        else if (theirDays !== null && theirDays >= 2) chips.push(t('feel.chipDaysAgo', { n: theirDays }));
        else chips.push(t('feel.chipNotYet'));

        chips.push(t('feel.chipDone', { done: done, total: total }));
        if (mine || theirs) chips.push(t('feel.chipBy', { mine: mine, theirs: theirs }));
        chips.push(moments > 0 ? t(moments === 1 ? 'feel.chipMomentOne' : 'feel.chipMoments', { n: moments }) : t('feel.chipNone'));

        return {
            key: state.key,
            name: state.name,
            why: state.why,
            chips: chips,
            numbers: { done: done, total: total, mine: mine, theirs: theirs, moments: moments, theirDays: theirDays }
        };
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

    function paint(state) {
        var s = state || compute(readSignals());
        var card = $('of-feel');
        if (card) {
            card.setAttribute('data-tone', s.key);
            card.setAttribute('title', s.why);
        }
        var name = $('of-feel-name');
        if (name) name.textContent = s.name;
        var why = $('of-feel-why');
        if (why) why.textContent = s.why;
        var chips = $('of-feel-chips');
        if (chips) {
            chips.innerHTML = s.chips.map(function (c) {
                return '<span class="of-feel-chip">' + c + '</span>';
            }).join('');
        }
        /* the door that leads here says the same thing, so the state is visible
           before the chapter is opened */
        var door = document.querySelector('[data-of-door="state"] .of-door-state');
        if (door) door.textContent = s.name;
        return s;
    }

    function refresh() { return paint(); }

    function boot() {
        paint();
        document.addEventListener('athar:today', refresh);
        document.addEventListener('athar:lang', refresh);
        try {
            if (window.ZekraPresence && typeof window.ZekraPresence.on === 'function') {
                window.ZekraPresence.on(refresh);
            }
        } catch (e) { /* the card still paints from what it has */ }
        setInterval(refresh, 15000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.FeelState = { compute: compute, read: readSignals, paint: paint, refresh: refresh };
})();
