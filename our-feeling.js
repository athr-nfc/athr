/* OUR FEELING · the tab that holds the four doors.

   It reads, it never writes. No storage, no database, no rules: the two
   chapters that have no behaviour yet stay inert until the repair agent is
   built and tested, and this file must not grow a save path before that.

   What it does:
   - the four doors scroll to their chapter inside the room;
   - the day's tasks chapter shows the same count the TODAY TASK tab shows,
     from the one description of today the companion publishes;
   - the plant memory door says how much is kept, from the same number the
     moments feed already counts;
   - the way in opens TODAY TASK. */
(function () {
    'use strict';

    function $(id) { return document.getElementById(id); }

    /* the words are the room's: room-words.js holds them in both languages */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }

    function todayState() {
        try {
            if (window.ZekraCompanion && typeof window.ZekraCompanion.today === 'function') {
                var s = window.ZekraCompanion.today();
                if (s && typeof s.done === 'number') return s;
            }
        } catch (e) { /* fall through to the published copy */ }
        if (window.ZKToday && typeof window.ZKToday.done === 'number') return window.ZKToday;
        return null;
    }

    function waitingLine(n) {
        if (n === 1) return t('of.oneWaiting');
        if (n === 2) return t('of.twoWaiting');
        return t('of.manyWaiting', { n: n });
    }

    function dotsHtml(s) {
        var items = (s && s.items && s.items.length) ? s.items : [{}, {}, {}, {}, {}];
        return items.map(function (it) {
            var k = (it.a && it.b) ? 'is-both' : (it.a ? 'is-mine' : (it.b ? 'is-theirs' : ''));
            return '<span class="of-dot ' + k + '"></span>';
        }).join('');
    }

    function paintTasks() {
        var s = todayState();
        var line = $('of-tasks-line');
        var note = $('of-tasks-note');
        var dots = $('of-tasks-dots');
        var door = $('of-door-state-tasks');
        if (!s) {
            if (line) line.textContent = t('of.fiveWaiting');
            if (door) door.textContent = t('of.five');
            return;
        }
        var total = s.total || 5;
        var done = Math.max(0, Math.min(total, s.done || 0));
        var remaining = total - done;
        if (line) line.textContent = remaining > 0 ? waitingLine(remaining) : t('of.allDone', { total: total });
        if (note) note.textContent = t('of.doneNote', { done: done, total: total });
        if (dots) dots.innerHTML = dotsHtml(s);
        if (door) door.textContent = t('of.doneToday', { done: done, total: total });
    }

    function paintMemory() {
        var door = $('of-door-state-memory');
        if (!door) return;
        var badge = $('zk-moments-count-badge');
        var n = badge ? parseInt(String(badge.textContent || '').trim(), 10) : NaN;
        door.textContent = (isFinite(n) && n > 0)
            ? t('of.kept', { n: n })
            : t('of.nothingKept');
    }

    function paint() { paintTasks(); paintMemory(); }

    function wireDoors() {
        var doors = document.querySelectorAll('[data-of-door]');
        Array.prototype.forEach.call(doors, function (door) {
            door.addEventListener('click', function () {
                var chapter = $('of-sec-' + door.getAttribute('data-of-door'));
                if (!chapter) return;
                try { chapter.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
                catch (e) { chapter.scrollIntoView(); }
            });
        });
    }

    function wireToday() {
        var open = $('of-open-today');
        if (!open) return;
        open.addEventListener('click', function () {
            try {
                if (window.ZekraCompanion && typeof window.ZekraCompanion.open === 'function') {
                    window.ZekraCompanion.open('rituals');
                    return;
                }
            } catch (e) { /* fall through to the tab button */ }
            var tab = $('zk-tab-btn-rituals');
            if (tab) tab.click();
        });
    }

    function boot() {
        wireDoors();
        wireToday();
        paint();
        document.addEventListener('athar:today', paint);
        document.addEventListener('athar:lang', paint);
        var tab = $('zk-tab-btn-moments');
        if (tab) tab.addEventListener('click', function () { setTimeout(paint, 60); });
        /* the moments count is written by the room's own render, so it is
           asked again on a slow clock while the room is open */
        setInterval(paint, 8000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.OurFeeling = { refresh: paint };
})();
