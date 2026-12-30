(function () {
    'use strict';
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce) return;

    // ---- the corner pot sits on its own layer, two to eight percent of the scroll
    var pot = null, ticking = false;
    function potShift() {
        ticking = false;
        if (!pot) pot = document.getElementById('zk-floating-pet-orb');
        if (!pot) return;
        var max = Math.min(8, Math.max(2, window.innerHeight * 0.02)) / 100;
        var y = Math.min(1, Math.max(0, (window.scrollY || 0) / Math.max(1, window.innerHeight)));
        pot.style.transform = 'translate3d(0,' + (y * max * 120).toFixed(2) + 'px,0)';
    }
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(potShift);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    setInterval(function () { if (!pot) pot = document.getElementById('zk-floating-pet-orb'); }, 1500);

    // ---- the quiet mark
    function mark() {
        var el = document.createElement('div');
        el.className = 'zk-quiet-mark';
        document.body.appendChild(el);
        setTimeout(function () { el.remove(); }, 2400);
    }

    // ---- an envelope comes out of the place it sits
    document.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var open = t.closest('.zk-ow-open');
        if (open) {
            var item = open.closest('.zk-ow-item');
            if (item) { item.classList.remove('zk-letter-out'); void item.offsetWidth; item.classList.add('zk-letter-out'); }
            setTimeout(mark, 220);
            return;
        }
        if (t.closest('#zk-ow-seal') || t.closest('#zk-dq-save')) setTimeout(mark, 120);
    }, true);
})();
