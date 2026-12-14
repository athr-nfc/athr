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

    // A vault with nothing in it yet is the one place on this page that has to
    // be an invitation rather than a mirror: four real ways in, each one a line
    // that does the thing. The moment anything exists this block is gone.
    function hasPhotos() {
        var imgs = document.querySelectorAll('#sec-gal img');
        for (var i = 0; i < imgs.length; i++) {
            var src = imgs[i].getAttribute('src') || '';
            if (src && src.indexOf('placeholder') === -1 && src.indexOf('data:image') !== 0) return true;
        }
        return false;
    }

    // Each door closes on its own, when that one thing is real. A vault with a
    // note and no photo keeps the photo door open, because that is the door he
    // still needs.
    function invites() {
        var st = window.vaultState || {};
        var notes = countIn('zk-branch-count-sunny') + countIn('zk-branch-count-talk');
        // the page ships with a sample song and a sample date: those are not
        // something they made, so they do not close their door
        var songIsSample = !st.s || String(st.s) === 'Lovesong';
        var dateIsSample = !st.sd || String(st.sd) === '2024-10-10';
        var list = [];
        if (!hasPhotos()) {
            list.push({ text: 'Add the first photo', go: function () {
                open('sec-gal');
                var f = byId('gal-file');
                if (f) f.click();
            } });
        }
        if (songIsSample) {
            list.push({ text: 'Add your song', go: function () { open('sec-msc'); } });
        }
        if (notes === 0) {
            list.push({ text: 'Write the first note', go: function () {
                var b = document.querySelector('[data-zk="toggleNewNoteModal"]');
                if (b) b.click();
            } });
        }
        if (dateIsSample) {
            list.push({ text: 'Set your date', go: function () {
                open('sec-first-date');
                var b = document.querySelector('[data-zk="openFirstDateEditor"]');
                if (b) b.click();
            } });
        }
        return list;
    }

    // Open one section. The index that knows how to show a single section
    // arrives later in the stack; until then the honest thing is to take them
    // to the section instead of failing to do anything at all.
    function open(id) {
        if (typeof openSection === 'function') { openSection(id); return; }
        var el = byId(id);
        if (!el) return;
        // without the index the sections are hidden behind this class
        document.body.classList.add('zk-index-open');
        var sc = byId('b-wrap');
        var top = el.getBoundingClientRect().top + (sc ? sc.scrollTop : 0) - 10;
        if (sc && sc.scrollHeight > sc.clientHeight + 10) sc.scrollTop = top;
        window.scrollTo(0, top);
    }

    function inviteBlock(rows) {
        var box = document.createElement('div');
        box.className = 'zk-today-invite';
        rows.forEach(function (row) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'zk-today-invite-line';
            b.textContent = row.text;
            b.addEventListener('click', row.go);
            box.appendChild(b);
        });
        return box;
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
        var items = [plantLine(), topicsLine(), capsulesLine()].filter(Boolean);
        host.innerHTML = '';
        items.forEach(function (it) { host.appendChild(item(it)); });

        var open = invites();
        if (open.length) {
            host.appendChild(inviteBlock(open));
        } else if (items.length === 1) {
            var calm = document.createElement('p');
            calm.className = 'zk-today-calm';
            calm.textContent = 'Nothing waiting today.';
            host.appendChild(calm);
        }
    }

    function wireMore() {
        var btn = byId('zk-today-more');
        if (!btn || btn.dataset.wired) return;
        btn.dataset.wired = '1';
        btn.addEventListener('click', function () {
            var open = document.body.classList.toggle('zk-index-open');
            btn.textContent = open ? 'Just today' : 'Everything else';
        });
    }

    function boot() {
        render();
        wireMore();
        ['zk-branch-count-talk', 'zk-branch-count-sunny', 'zk-pet-stage-label'].forEach(function (id) {
            var el = byId(id);
            if (el && window.MutationObserver) {
                new MutationObserver(render).observe(el, { childList: true, characterData: true, subtree: true });
            }
        });
        setInterval(render, 5000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
