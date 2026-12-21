/* THE TITLE IS THE COUPLE'S NAMES.
   The header is painted before the vault record arrives, and the render that
   would correct it runs before the names are known, so a cold open kept the
   generic name. The record lands later; this asks the room's own function to
   write the title again a few times after load. Each call is a single write,
   there is no observer and no compare-then-rewrite, so it cannot loop. */
(function () {
    function once() {
        try { if (typeof window.applySmartPartnerNames === 'function') window.applySmartPartnerNames(window.__latestVaultMeta); } catch (e) { }
    }
    [1500, 4000, 8000].forEach(function (ms) { setTimeout(once, ms); });
})();
