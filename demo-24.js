(function () {
    var tried = 0;
    function isMasterSession() {
        try {
            return !!(window.SanctuaryEngine && SanctuaryEngine.isMaster && SanctuaryEngine.isMaster());
        } catch (e) { return false; }
    }
    /* Say out loud why the console did not open. A silent bounce to the room
       is what made a master think the site was broken. */
    window.masterRouteFailed = function (why) {
        try {
            var id = 'zk-master-route-error';
            var box = document.getElementById(id);
            if (!box) {
                box = document.createElement('div');
                box.id = id;
                box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:100200;background:#2A1418;color:#FFD9DE;border:1px solid #FF7096;border-radius:16px;padding:12px 14px;font:600 12px/1.5 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.4)';
                document.body.appendChild(box);
            }
            box.textContent = why;
        } catch (e) { }
    };
    window.loadMasterHQ = function () {
        var mount = document.getElementById('master-hq-mount');
        if (!mount || mount.dataset.loaded === '1') return Promise.resolve(false);
        if (!isMasterSession()) return Promise.resolve(false);
        mount.dataset.loaded = '1';
        return fetch('master-hq.html', { cache: 'no-store' })
            .then(function (r) { return r.text(); })
            .then(function (html) {
                mount.innerHTML = html;
                /* the console ships as an overlay; mounting it is not the same
                   as opening it */
                var hq = document.getElementById('master-hq-admin');
                if (hq) { hq.style.display = 'flex'; }
                try { if (window.initMasterHQValues) window.initMasterHQValues(); } catch (e) { }
                try { if (window.loadMasterInvites) window.loadMasterInvites(); } catch (e) { }
                return true;
            })
            .catch(function () { mount.dataset.loaded = '0'; return false; });
    };
    /* The master email is read from the database. The compiled-in address is
       only a fallback, so the database has to answer before isMaster() is
       asked, or a master whose address differs is shown the room instead. */
    var masterCfgAsked = false;
    /* A link that names a vault opens that vault, for the master too. The
       console used to be drawn over it every time, so a copied link looked
       like it had not opened anything. */
    function openHQOrVault() {
        var viewing = '';
        try { viewing = sessionStorage.getItem('zekra_master_view_uid') || ''; } catch (e) { }
        if (viewing) {
            var who = '';
            try { who = JSON.parse(localStorage.getItem('zekra_session_id') || '{}').displayName || ''; } catch (e) { }
            var nameEl = document.getElementById('master-preview-name');
            if (nameEl) nameEl.textContent = who || viewing;
            var bar = document.getElementById('master-preview-bar');
            if (bar) { bar.classList.remove('hidden'); bar.style.display = 'flex'; }
            return;
        }
        window.loadMasterHQ();
    }
    function tick() {
        tried++;
        if (tried > 20) {
            if (window.location.hash === '#hq') {
                var who = '';
                try { who = (firebase.auth().currentUser || {}).email || 'nobody'; } catch (e) { who = 'unknown'; }
                var want = (window.SanctuaryEngine && SanctuaryEngine.MASTER_EMAIL) || 'the master account';
                window.masterRouteFailed('The console did not open. Signed in as ' + who + ', and the master account is ' + want + '. Sign in with the master account, then open this page again.');
                /* give him the way in instead of leaving him on the room page */
                try { if (window.offerMasterEntry) window.offerMasterEntry('hash'); } catch (e) { }
            }
            return;
        }
        if (!masterCfgAsked) {
            masterCfgAsked = true;
            var ask = (window.SanctuaryEngine && SanctuaryEngine.loadMasterConfig)
                ? SanctuaryEngine.loadMasterConfig().catch(function () { })
                : Promise.resolve();
            ask.then(function () {
                if (isMasterSession()) { openHQOrVault(); }
                else { setTimeout(tick, 300); }
            });
            return;
        }
        if (isMasterSession()) { openHQOrVault(); return; }
        setTimeout(tick, 500);
    }
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
    window.addEventListener('load', function () { setTimeout(tick, 400); });
})();
