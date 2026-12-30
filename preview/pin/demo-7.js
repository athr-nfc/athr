/* Note the moment the vault state arrives, so the cover can lift as soon as
       there is real data on the page instead of always waiting for the
       five-second backstop. This runs in the head, before the page's own code
       subscribes. */
    (function () {
        function hook() {
            var se = window.SanctuaryEngine;
            if (!se || typeof se.listenToVault !== 'function' || se.__zkGateHooked) return;
            se.__zkGateHooked = true;
            var orig = se.listenToVault;
            se.listenToVault = function (uid, cb) {
                return orig.call(this, uid, function (data) {
                    try { cb(data); }
                    finally {
                        window.__zkVaultReady = true;
                        try { document.dispatchEvent(new Event('zk:vault-ready')); } catch (e) { }
                    }
                });
            };
        }
        hook();
        document.addEventListener('DOMContentLoaded', hook);
    })();
