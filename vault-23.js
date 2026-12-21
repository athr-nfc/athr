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
                /* the console opens on Today, so Today has to be filled: it used
                   to sit on "Loading..." until he pressed Refresh on each card */
                try { if (window.loadHqAll) window.loadHqAll(); } catch (e) { }
                try { if (window.loadMasterUsers) window.loadMasterUsers(); } catch (e) { }
                try { if (window.loadMasterOrders) window.loadMasterOrders(); } catch (e) { }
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
    /* This route used to give up two ways at once. It counted tries, so two
       listeners burned the budget between them, and it waited on the master
       config read with no deadline: a read that never settled left the route
       parked forever - no console, and none of the words that were supposed to
       say so. The budget is time now, the config read is raced against a
       deadline, and a watchdog at the end says out loud what happened. */
    var hqStartedAt = Date.now();
    function hqSayWhy() {
        var who = '';
        try { who = (firebase.auth().currentUser || {}).email || 'nobody'; } catch (e) { who = 'unknown'; }
        var want = (window.SanctuaryEngine && SanctuaryEngine.MASTER_EMAIL) || 'the master account';
        try {
            if (window.masterRouteFailed) window.masterRouteFailed('The console did not open. Signed in as ' + who + ', and the master account is ' + want + '. Sign in with the master account, then open this page again.');
        } catch (e) { }
        try { if (window.offerMasterEntry) window.offerMasterEntry('hash'); } catch (e) { }
    }
    function tick() {
        tried++;
        if (Date.now() - hqStartedAt > 12000) {
            if (window.location.hash === '#hq' && !document.getElementById('master-hq-admin')) hqSayWhy();
            return;
        }
        if (!masterCfgAsked) {
            masterCfgAsked = true;
            var ask = (window.SanctuaryEngine && SanctuaryEngine.loadMasterConfig)
                ? SanctuaryEngine.loadMasterConfig().catch(function () { })
                : Promise.resolve();
            var settled = false;
            var go = function () {
                if (settled) return;
                settled = true;
                if (isMasterSession()) { openHQOrVault(); }
                else { setTimeout(tick, 300); }
            };
            /* the config read is a courtesy, not a gate */
            Promise.race([ask, new Promise(function (r) { setTimeout(r, 1500); })]).then(go, go);
            return;
        }
        if (isMasterSession()) { openHQOrVault(); return; }
        setTimeout(tick, 500);
    }
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
    window.addEventListener('load', function () { setTimeout(tick, 400); });
    /* Last resort, and the point of the whole change: if a master is on #hq and
       the console is not on the page after ten seconds, ask for it once more and
       then say so on the page. A silent failure is the one outcome that is not
       allowed. */
    setTimeout(function () {
        if (window.location.hash !== '#hq') return;
        if (document.getElementById('master-hq-admin')) return;
        try { if (isMasterSession() && window.loadMasterHQ) window.loadMasterHQ(); } catch (e) { }
        setTimeout(function () {
            if (window.location.hash !== '#hq') return;
            if (document.getElementById('master-hq-admin')) return;
            hqSayWhy();
        }, 6000);
    }, 10000);
})();
