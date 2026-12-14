/* ==========================================================================
   Today — reads what is alive right now and puts only that on the home.

   It reads the same numbers the room already keeps, so nothing here can
   disagree with the panel it opens. An item that has nothing in it is not
   rendered at all, which is the whole point: day one is the rose and a
   question, not a wall of squares.
   ========================================================================== */
(function () {
    'use strict';

    function byId(id) { return document.getElementById(id); }

    // One rule for every number on this page: words, never digits.
    function words(n) {
        var w = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
        var s = (n >= 0 && n < w.length) ? w[n] : String(n);
        return s.charAt(0).toUpperCase() + s.slice(1);
    }

    function countIn(id) {
        var el = byId(id);
        if (!el) return 0;
        var n = parseInt(String(el.textContent || '').replace(/[^0-9]/g, ''), 10);
        return isNaN(n) ? 0 : n;
    }

    function plantLine() {
        var label = byId('zk-pet-stage-label');
        var stage = label ? String(label.textContent || '').trim() : '';
        // "Stage 3 of 7 · Leafy" -> "Leafy"
        var name = stage.indexOf('·') > -1 ? stage.split('·').pop().trim() : '';
        var notes = countIn('zk-branch-count-sunny');
        var sub = notes > 0
            ? (words(notes).toLowerCase() + (notes === 1 ? ' note between you' : ' notes between you'))
            : 'nothing written yet today';
        return {
            line: name ? 'Our rose is at ' + name : 'Our rose is here',
            sub: sub,
            // grey only when nothing new has been written to it today
            cls: notes > 0 ? 'is-rose' : '',
            go: function () { openRoom(); }
        };
    }

    function topicsLine() {
        var n = countIn('zk-branch-count-talk');
        if (!n) return null;
        return {
            line: words(n) + (n === 1 ? ' thing is waiting to be said' : ' things are waiting to be said'),
            sub: n === 1 ? 'a topic is open between you' : 'topics are open between you',
            cls: 'is-rose',
            go: function () { openRoom(function () { clickBranch('zk-branch-talk'); }); }
        };
    }

    function capsulesLine() {
        var due = 0;
        try {
            var list = (window.vaultState && (window.vaultState.timeCapsules || window.vaultState.capsules)) || null;
            if (list && typeof list === 'object') {
                var now = Date.now();
                Object.keys(list).forEach(function (k) {
                    var c = list[k] || {};
                    var at = Number(c.unlockAt || c.unlockTime || c.at || 0);
                    if (at && at <= now) due++;
                });
            }
        } catch (e) { due = 0; }
        if (!due) return null;
        return {
            line: words(due) + (due === 1 ? ' capsule is ready to open' : ' capsules are ready to open'),
            sub: 'sealed for a day like this one',
            cls: 'is-rose',
            go: function () { openRoom(function () { clickTab('rituals'); }); }
        };
    }

    function questionLine() {
        var api = window.ZKDailyQuestion;
        if (!api || typeof api.summary !== 'function') return null;
        var s = null;
        try { s = api.summary(); } catch (e) { return null; }
        if (!s || !s.question) return null;
        var ar = !!s.arabic;
        var line = s.both
            ? (ar ? 'رديتوا الاتنين النهارده' : 'You both answered today')
            : (s.answered
                ? (ar ? 'ردّك اتسجل، مستنيين رد الطرف التاني' : 'Your answer is sealed until they write theirs')
                : (ar ? 'سؤال النهارده مستني ردك' : 'Today\u2019s question is waiting for you'));
        return {
            line: line,
            sub: s.both ? (ar ? 'رد الطرف التاني' : 'read what they said') : s.question,
            cls: 'is-rose',
            go: function () { if (api.open) api.open(); }
        };
    }

    function notesLine() {
        var n = countIn('zk-openwhen-waiting');
        if (!n) return null;
        return {
            line: words(n) + (n === 1 ? ' note is waiting for you' : ' notes are waiting for you'),
            sub: 'open when you need it',
            cls: 'is-rose',
            go: function () { openRoom(function () { clickBranch('zk-branch-sunny'); }); }
        };
    }

    function openRoom(after) {
        var pet = byId('zk-floating-pet');
        if (pet) pet.click();
        if (typeof after === 'function') setTimeout(after, 420);
    }

    function clickBranch(id) {
        var b = byId(id);
        if (b) b.click();
    }

    function clickTab(name) {
        var t = document.querySelector('.zk-tab-btn[data-zk-tab="' + name + '"]');
        if (t) t.click();
    }

    function item(it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'zk-today-item' + (it.cls ? ' ' + it.cls : '');
        var mark = document.createElement('span');
        mark.className = 'zk-today-mark';
        mark.setAttribute('aria-hidden', 'true');
        var body = document.createElement('span');
        body.className = 'zk-today-body';
        var line = document.createElement('span');
        line.className = 'zk-today-line';
        line.textContent = it.line;
        body.appendChild(line);
        if (it.sub) {
            var sub = document.createElement('span');
            sub.className = 'zk-today-sub';
            sub.textContent = it.sub;
            body.appendChild(sub);
        }
        var go = document.createElement('span');
        go.className = 'zk-today-go';
        go.setAttribute('aria-hidden', 'true');
        go.textContent = '\u203A';
        b.appendChild(mark); b.appendChild(body); b.appendChild(go);
        b.addEventListener('click', it.go);
        return b;
    }

    function render() {
        var host = byId('zk-today');
        if (!host) return;
        var items = [plantLine(), questionLine(), notesLine(), topicsLine(), capsulesLine()].filter(Boolean);
        host.innerHTML = '';
        items.forEach(function (it) { host.appendChild(item(it)); });

        if (items.length === 1) {
            var calm = document.createElement('p');
            calm.className = 'zk-today-calm';
            calm.textContent = 'Nothing waiting today.';
            host.appendChild(calm);
        }
    }

    // Everything that is not alive today, by name. One name opens one
    // section and leaves the rest of the old page out of sight, because the
    // home should not turn into the wall of cards the stream replaced.
    var INDEX = [
        { id: 'sec-msc', name: 'Our song' },
        { id: 'sec-gal', name: 'Our favourite moments' },
        { id: 'sec-stt', name: 'Daily message' },
        { id: 'sec-qts', name: 'Our words' },
        { id: 'sec-vibe', name: 'Live vibe' },
        { id: 'sec-love-notes', name: 'Love notes' },
        { id: 'sec-next-memory', name: 'Bucket list' },
        { id: 'sec-first-date', name: 'Our first date' }
    ];

    function buildIndex(btn) {
        if (byId('zk-index')) return;
        var list = document.createElement('ul');
        list.id = 'zk-index';
        list.className = 'zk-index';
        INDEX.forEach(function (row) {
            var el = byId(row.id);
            if (!el) return;
            var li = document.createElement('li');
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'zk-index-line';
            b.textContent = row.name;
            b.addEventListener('click', function () { openSection(row.id); });
            li.appendChild(b);
            list.appendChild(li);
        });
        btn.parentNode.insertBefore(list, btn.nextSibling);
    }

    function setControl(btn) {
        var open = document.body.classList.contains('zk-list-open') ||
            document.body.classList.contains('zk-one');
        btn.textContent = open ? 'Just today' : 'Everything else';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    function backToToday() {
        document.body.classList.remove('zk-index-open', 'zk-one', 'zk-list-open');
        Array.prototype.forEach.call(document.querySelectorAll('#d-zone > section.zk-shown'), function (el) {
            el.classList.remove('zk-shown');
        });
        var btn = byId('zk-today-more');
        if (btn) setControl(btn);
    }

    function openSection(id) {
        var el = byId(id);
        if (!el) return;
        document.body.classList.remove('zk-list-open');
        document.body.classList.add('zk-index-open', 'zk-one');
        Array.prototype.forEach.call(document.querySelectorAll('#d-zone > section'), function (sec) {
            sec.classList.toggle('zk-shown', sec === el);
        });
        var btn = byId('zk-today-more');
        if (btn) setControl(btn);
        // bring the section to the top of the screen they are reading on
        requestAnimationFrame(function () {
            var sc = byId('b-wrap');
            var top = el.getBoundingClientRect().top + (sc ? sc.scrollTop : 0) - 10;
            if (sc && sc.scrollHeight > sc.clientHeight + 10) sc.scrollTop = top;
            window.scrollTo(0, top);
        });
    }

    function wireMore() {
        var btn = byId('zk-today-more');
        if (!btn || btn.dataset.wired) return;
        btn.dataset.wired = '1';
        btn.setAttribute('aria-expanded', 'false');
        buildIndex(btn);
        btn.addEventListener('click', function () {
            if (document.body.classList.contains('zk-list-open') ||
                document.body.classList.contains('zk-one')) {
                backToToday();
                return;
            }
            document.body.classList.add('zk-list-open');
            setControl(btn);
        });
    }

    function boot() {
        render();
        wireMore();
        ['zk-branch-count-talk', 'zk-branch-count-sunny', 'zk-pet-stage-label', 'zk-openwhen-waiting'].forEach(function (id) {
            var el = byId(id);
            if (el && window.MutationObserver) {
                new MutationObserver(render).observe(el, { childList: true, characterData: true, subtree: true });
            }
        });
        window.addEventListener('zk-dailyq-change', render);
        document.addEventListener('visibilitychange', render);
        window.addEventListener('focus', render);
        setInterval(render, 5000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
