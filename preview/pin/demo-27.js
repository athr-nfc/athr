/* If the opening cover is somehow still up long after the page has loaded, take
   it down: a cover that never lifts is worse than no cover at all. */
(function () {
    function dropCover() {
        var el = document.getElementById('global-loading');
        if (!el) return;
        var cs = getComputedStyle(el);
        if (cs.display !== 'none' && parseFloat(cs.opacity) > 0.05) {
            el.style.display = 'none';
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            try { console.warn('ZEKRA: the opening cover was still up after load; it has been taken down.'); } catch (e) { }
        }
    }
    window.addEventListener('load', function () { setTimeout(dropCover, 10000); });
    setTimeout(dropCover, 15000);
})();
