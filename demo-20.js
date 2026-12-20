(function () {
    'use strict';
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce) return;                    // the page stays exactly as static as it is
    document.documentElement.classList.add('zk-motion');

    // The names write themselves once, when they are really on screen.
    function writeOnce() {
        var n = document.getElementById('ui-n');
        var s = document.getElementById('ui-story-text');
        // wait until the app has finished booting and the names are really painted:
        // an animation that runs behind the loading spinner is never seen
        var app = document.getElementById('app-v');
        var ready = false;
        try { ready = !!(app && app.offsetParent !== null && app.getBoundingClientRect().height > 300); } catch (e) {}
        var painted = false;
        try { painted = !!(n && n.offsetParent !== null && n.getBoundingClientRect().height > 0); } catch (e) {}
        if (!n || !String(n.textContent || '').trim() || !ready || !painted) { setTimeout(writeOnce, 200); return; }
        if (n.classList.contains('zk-names-in')) return;
        // One word after another, each lifting 14px into place. Words are wrapped in
        // spans only for the animation; if that changes the line breaks at all, the
        // whole line is restored and animated as one so the layout never moves.
        var before = n.getBoundingClientRect();
        var words = String(n.textContent || '').trim().split(/\s+/);
        n.textContent = '';
        words.forEach(function (w, i) {
            var sp = document.createElement('span');
            sp.className = 'zk-name-word';
            sp.textContent = w;
            sp.style.setProperty('--zk-word', i);
            n.appendChild(sp);
            if (i < words.length - 1) n.appendChild(document.createTextNode(' '));
        });
        var after = n.getBoundingClientRect();
        if (Math.abs(after.height - before.height) > 1 || Math.abs(after.width - before.width) > 1) {
            n.textContent = words.join(' ');
            n.classList.add('zk-write');
        } else {
            n.classList.add('zk-names-in');
        }
        if (s) s.classList.add('zk-write');
    }


    function start() {
        var targets = [];
        var story = document.getElementById('sec-story');
        if (story) targets.push(story);
        var zone = document.getElementById('d-zone');
        if (zone) {
            Array.prototype.forEach.call(zone.children, function (el) {
                if (el.tagName === 'STYLE' || el.tagName === 'SCRIPT') return;
                targets.push(el);
            });
        }
        if (!targets.length || !('IntersectionObserver' in window)) return;

        // Only blocks that start below the fold are prepared; anything already on
        // screen is left alone, so nothing a person is reading is ever hidden.
        var fold = window.innerHeight || 800;
        var watched = [];
        targets.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.top > fold - 40) { el.classList.add('zk-rise'); watched.push(el); }
        });
        if (!watched.length) return;

        var batch = 0, lastAt = 0;
        var io = new IntersectionObserver(function (entries) {
            var shown = 0;
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var now = Date.now();
                if (now - lastAt > 260) batch = 0;   // a new group of arrivals
                lastAt = now;
                var el = entry.target;
                el.style.transitionDelay = (batch * 90) + 'ms';
                batch += 1;
                el.classList.add('is-in');
                io.unobserve(el);
                shown += 1;
            });
            if (shown) setTimeout(function () { batch = 0; }, 400);
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
        watched.forEach(function (el) { io.observe(el); });
        // A tall block may barely enter the viewport before a person keeps scrolling,
        // and nothing may stay unread. Anything still hidden after a moment is shown.
        setTimeout(function () {
            watched.forEach(function (el) {
                if (el.classList.contains('is-in')) return;
                var r = el.getBoundingClientRect();
                if (r.top < (window.innerHeight || 800) && r.bottom > 0) el.classList.add('is-in');
            });
        }, 2200);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(); writeOnce(); });
    else { start(); writeOnce(); }
    // the page fills its blocks after load, so run once more shortly after
    setTimeout(start, 900);
})();
