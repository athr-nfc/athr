/* THE COVER LIFTS THE MOMENT THE ROOM IS THERE.
   The room's own hide is not reliable - on the live vault the gate went away,
   the room rendered, and the cover stayed on top of it, because the cover now
   sits above the gate. So the lift is driven here instead, by the document
   itself rather than by a timer: as soon as the load gate is gone and the room
   has painted content, the cover comes down. No timer in this path, so no
   state exists where the room is ready and the cover is still up. */
(function () {
    var lifted = false;
    function lift() {
        if (lifted) return;
        var g = document.getElementById('global-loading');
        if (!g) return;
        var gate = document.getElementById('vault-load-gate');
        var gateGone = !gate || getComputedStyle(gate).display === 'none' || parseFloat(getComputedStyle(gate).opacity) === 0;
        var app = document.getElementById('app-v');
        var appReady = !!app && app.children.length > 0 && app.getBoundingClientRect().height > 200;
        if (!gateGone || !appReady) return;
        lifted = true;
        g.style.opacity = '0';
        g.style.pointerEvents = 'none';
        g.style.display = 'none';
        try { obs.disconnect(); } catch (e) { }
    }
    var obs = new MutationObserver(lift);
    try {
        obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    } catch (e) { }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lift); else lift();
})();
