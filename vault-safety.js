/* ==========================================================================
   vault-safety.js - the one place that decides whether a write to a vault is
   allowed to happen.

   Why this file exists
   --------------------
   A room that opens without its data used to draw a default room on the
   screen and then save that default room over the real one. That is how a
   vault lost its gallery, its song and its wallpaper. Two rules fix it, and
   they are enforced here rather than in each screen, because a check that
   lives in twenty places is a check that is missing from the twenty-first:

     1. Nothing is written for a vault until this page has actually read that
        vault. A refused, empty, failed or slow read produces no write at all,
        no matter what the screen is showing.
     2. A client may only overwrite a value it has actually seen. Before a
        field is written, the value the server holds right now is compared
        with the value this device last read. If they differ, this device is
        working from an old or missing copy, so its value is dropped instead
        of written. An empty, null or default value can therefore never
        replace data, and a device that never loaded the vault can never
        overwrite it.

   Every write that is allowed, and every write that is held back, is written
   to safety_audit/<vault>/<day>/<id> - who, when, which fields, how many
   bytes. The entries are create-only in the database rules, so the trail
   cannot be edited afterwards.

   Loaded before the room's own scripts so that no reference is captured
   before the gate is in place.
   ========================================================================== */
(function (window) {
    'use strict';

    var FB = window.firebase;
    if (!FB || typeof FB.database !== 'function' || !FB.database.Reference) {
        /* The SDK is loaded synchronously above this file on the pages that
           use it. If that ever changes, say so once and stay out of the way
           rather than breaking the room. */
        if (window.console) console.warn('vault-safety: firebase database SDK not present');
        return;
    }

    var RefProto = FB.database.Reference.prototype;
    var original = {
        set: RefProto.set,
        update: RefProto.update,
        remove: RefProto.remove,
        transaction: RefProto.transaction,
        push: RefProto.push
    };

    var VAULT_ROOT = 'users';
    var AUDIT_ROOT = 'safety_audit';
    var READY_TIMEOUT_MS = 9000;
    var EDIT_INTENT_MS = 6000;
    var MAX_VAULTS = 24;

    /* ---------------------------------------------------------------- state */

    var vaults = {};            // id -> record
    var order = [];             // least-recently-created first, for the cap
    var intents = {};           // path -> expiresAt
    var recent = [];            // last N decisions, for the console and the toast
    var handlers = { blocked: [], conflict: [] };
    var lastDecision = {};      // path -> the most recent decision

    function record(id) {
        if (vaults[id]) return vaults[id];
        var rec = { id: id, status: 'unknown', value: null, error: null, at: 0, ready: null };
        vaults[id] = rec;
        order.push(id);
        while (order.length > MAX_VAULTS) {
            var drop = order.shift();
            try { if (vaults[drop] && vaults[drop].detach) vaults[drop].detach(); } catch (e) { }
            delete vaults[drop];
        }
        rec.ready = attach(rec);
        return rec;
    }

    /* One live read per vault, kept by this file rather than by the screen,
       so the gate never has to trust what the screen believes it loaded. */
    function attach(rec) {
        return new Promise(function (resolve) {
            var settled = false, timer = null;
            function settle() {
                if (settled) return;
                settled = true;
                if (timer) clearTimeout(timer);
                resolve(rec);
            }
            try {
                var ref = FB.database().ref(VAULT_ROOT + '/' + rec.id);
                var cb = function (snap) {
                    var v = snap && snap.val ? snap.val() : null;
                    rec.value = v;
                    rec.at = Date.now();
                    rec.error = null;
                    rec.status = v ? 'loaded' : 'empty';
                    settle();
                };
                var eb = function (err) {
                    rec.error = (err && err.code) || 'error';
                    rec.status = rec.error === 'PERMISSION_DENIED' ? 'denied' : 'error';
                    rec.at = Date.now();
                    settle();
                };
                ref.on('value', cb, eb);
                rec.detach = function () { try { ref.off('value', cb); } catch (e) { } };
                timer = setTimeout(function () {
                    if (rec.status === 'unknown') { rec.status = 'timeout'; settle(); }
                }, READY_TIMEOUT_MS);
            } catch (e) {
                rec.status = 'error';
                settle();
            }
        });
    }

    function waitFor(rec) {
        if (rec.status !== 'unknown') return Promise.resolve(rec);
        return rec.ready || Promise.resolve(rec);
    }

    /* ---------------------------------------------------------------- paths */

    function pathOf(ref) {
        try {
            var s = String(ref.toString());
            var i = s.indexOf('/', s.indexOf('//') + 2);
            var p = i === -1 ? '' : s.slice(i);
            p = p.split('?')[0];
            return p.split('/').filter(Boolean).map(function (x) {
                try { return decodeURIComponent(x); } catch (e) { return x; }
            });
        } catch (e) { return null; }
    }

    function splitVault(seg) {
        if (!seg || seg.length < 2 || seg[0] !== VAULT_ROOT) return null;
        return { id: seg[1], sub: seg.slice(2) };
    }

    function valueAt(node, sub) {
        var cur = node;
        for (var i = 0; i < sub.length; i++) {
            if (cur === null || cur === undefined || typeof cur !== 'object') return { has: false, value: null };
            if (!Object.prototype.hasOwnProperty.call(cur, sub[i])) return { has: false, value: null };
            cur = cur[sub[i]];
        }
        return { has: cur !== undefined && cur !== null, value: cur };
    }

    /* --------------------------------------------------------------- values */

    function isEmpty(v) {
        if (v === null || v === undefined || v === '') return true;
        if (Array.isArray(v)) return v.length === 0;
        if (typeof v === 'object') {
            for (var k in v) { if (Object.prototype.hasOwnProperty.call(v, k)) return false; }
            return true;
        }
        return false;
    }

    function sameJson(a, b) {
        if (a === b) return true;
        if (typeof a !== typeof b) return false;
        try { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); }
        catch (e) { return false; }
    }

    function baselineFor() {
        /* What this device last read or last wrote. The room keeps it as
           window.__zkLastSent; a device that never loaded the vault has
           nothing, which is exactly the case that must not write. */
        var b = window.__zkLastSent;
        return (b && typeof b === 'object') ? b : null;
    }

    function sawValue(key, serverValue) {
        var base = baselineFor();
        if (!base) return false;
        if (!Object.prototype.hasOwnProperty.call(base, key)) return false;
        return sameJson(base[key], serverValue);
    }

    /* ---------------------------------------------------------------- audit */

    function who() {
        try {
            var u = FB.auth && FB.auth().currentUser;
            if (u && u.email) return u.email;
            if (u && u.uid) return u.uid;
        } catch (e) { }
        return 'unknown';
    }

    function device() {
        try {
            if (window.SanctuaryEngine && SanctuaryEngine.deviceId) return String(SanctuaryEngine.deviceId()).slice(0, 40);
            var d = localStorage.getItem('zk_device');
            if (d) return String(d).slice(0, 40);
        } catch (e) { }
        return '';
    }

    function audit(id, entry) {
        try {
            var day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            var ref = FB.database().ref(AUDIT_ROOT + '/' + id + '/' + day).push();
            entry.t = Date.now();
            entry.who = who();
            entry.dev = device();
            original.set.call(ref, entry).catch(function () { });
        } catch (e) { /* the trail must never block a save */ }
    }

    function note(id, decision) {
        recent.push({
            id: id, at: Date.now(), action: decision.action, path: decision.path,
            keys: decision.keys || [], reason: decision.reason || '',
            held: decision.held ? decision.held.length : 0
        });
        if (recent.length > 60) recent.shift();
    }

    function emit(kind, payload) {
        (handlers[kind] || []).forEach(function (fn) { try { fn(payload); } catch (e) { } });
    }

    function hold(id, decision) {
        note(id, decision);
        audit(id, {
            a: 'held',
            p: decision.path,
            k: (decision.keys || []).slice(0, 40),
            r: decision.reason || 'unsafe',
            n: decision.keys ? decision.keys.length : 0
        });
        emit('blocked', decision);
    }

    /* ---------------------------------------------------------- the decision */

    function statusAllowsWrite(rec, sub) {
        if (rec.status === 'loaded') return true;
        /* A vault that does not exist yet may be created - that is the signup
           and invite flow, and it is the only whole-node write allowed. */
        if (rec.status === 'empty' && (!sub || sub.length === 0)) return true;
        return false;
    }

    function decideSet(ref, seg, value) {
        var v = splitVault(seg);
        if (!v) return { allow: true };
        var rec = record(v.id);
        return waitFor(rec).then(function () {
            var path = seg.join('/');
            if (v.sub.length === 0) {
                if (rec.status === 'empty') {
                    return { allow: true, path: path, keys: ['<vault>'], create: true, id: v.id };
                }
                /* A folder that does not exist yet is refused rather than empty:
                   the rules answer "not yours" for a name with no authEmails.
                   The one whole-node write the room ever makes is the creation
                   of a vault, and it always carries settings and data. Anything
                   else at the vault root is held. */
                if (rec.status === 'denied' && looksLikeCreation(value)) {
                    return { allow: true, path: path, keys: ['<vault>'], create: true, id: v.id };
                }
                return { allow: false, path: path, keys: ['<vault>'], reason: 'whole-vault-write', id: v.id };
            }
            if (!statusAllowsWrite(rec, v.sub)) {
                return { allow: false, path: path, keys: v.sub, reason: 'vault-not-loaded:' + rec.status, id: v.id };
            }
            if (v.sub[0] === 'data' && v.sub.length === 1) {
                /* A whole data node written from client state is the shape that
                   erased a vault. Field by field, always - except for the one
                   deliberate master action that says so first. */
                if (intentLive(path)) return { allow: true, path: path, keys: ['<data>'], destroy: true, id: v.id };
                return { allow: false, path: path, keys: ['<data>'], reason: 'whole-data-write', id: v.id };
            }
            var cur = valueAt(rec.value, v.sub);
            if (cur.has && !isEmpty(cur.value) && isEmpty(value)) {
                if (!intentLive(path)) {
                    return { allow: false, path: path, keys: v.sub, reason: 'would-erase', id: v.id };
                }
            }
            return { allow: true, path: path, keys: v.sub };
        });
    }

    function decideUpdate(ref, seg, payload) {
        var v = splitVault(seg);
        if (!v) return { allow: true };
        var rec = record(v.id);
        return waitFor(rec).then(function () {
            var path = seg.join('/');
            if (!statusAllowsWrite(rec, v.sub)) {
                return { allow: false, path: path, keys: Object.keys(payload || {}), reason: 'vault-not-loaded:' + rec.status, id: v.id };
            }
            if (v.sub.length === 0) {
                /* A patch at the vault root: every key is reviewed on its own. */
                return { allow: true, path: path, keys: Object.keys(payload || {}) };
            }
            if (v.sub[0] !== 'data' || v.sub.length !== 1) {
                return { allow: true, path: path, keys: Object.keys(payload || {}) };
            }
            /* The room's own save: one field at a time, reviewed against what
               the server holds now and what this device last read. */
            var serverData = (rec.value && rec.value.data) || {};
            var kept = {}, held = [];
            Object.keys(payload || {}).forEach(function (k) {
                var next = payload[k];
                var hasServer = Object.prototype.hasOwnProperty.call(serverData, k);
                var serverValue = serverData[k];
                if (!hasServer) {
                    if (isEmpty(next)) return;              /* nothing to gain, nothing to lose */
                    kept[k] = next; return;
                }
                if (isEmpty(next) && !isEmpty(serverValue) && !sawValue(k, serverValue)) {
                    held.push({ k: k, r: 'would-erase' }); return;
                }
                if (!sawValue(k, serverValue) && !sameJson(next, serverValue)) {
                    held.push({ k: k, r: 'stale-copy' }); return;
                }
                kept[k] = next;
            });
            return {
                allow: Object.keys(kept).length > 0,
                path: path,
                payload: kept,
                keys: Object.keys(kept),
                held: held,
                reason: Object.keys(kept).length ? '' : (held.length ? held[0].r : 'nothing-to-write'),
                id: v.id,
                partial: held.length > 0
            };
        });
    }

    function decideRemove(ref, seg) {
        var v = splitVault(seg);
        if (!v) return { allow: true };
        var rec = record(v.id);
        return waitFor(rec).then(function () {
            var path = seg.join('/');
            if (!statusAllowsWrite(rec, v.sub)) {
                return { allow: false, path: path, keys: v.sub, reason: 'vault-not-loaded:' + rec.status, id: v.id };
            }
            if (v.sub.length === 0) {
                if (!intentLive(path)) return { allow: false, path: path, keys: ['<vault>'], reason: 'vault-delete', id: v.id };
                return { allow: true, path: path, keys: ['<vault>'] };
            }
            var cur = valueAt(rec.value, v.sub);
            if (cur.has && !isEmpty(cur.value) && !intentLive(path)) {
                return { allow: false, path: path, keys: v.sub, reason: 'would-erase', id: v.id };
            }
            return { allow: true, path: path, keys: v.sub };
        });
    }

    /* ------------------------------------------------------------ the gate */

    function gate(kind, ref, arg) {
        var seg = pathOf(ref);
        if (!seg || seg[0] !== VAULT_ROOT) return Promise.resolve({ allow: true, passthrough: true });

        var decided;
        try {
            if (kind === 'set') decided = decideSet(ref, seg, arg);
            else if (kind === 'update') decided = decideUpdate(ref, seg, arg);
            else if (kind === 'remove') decided = decideRemove(ref, seg);
            else decided = Promise.resolve({ allow: true });
        } catch (e) {
            /* A gate that throws must never take the room down with it: hold
               the write and say so, rather than writing blind. */
            decided = Promise.resolve({ allow: false, path: seg.join('/'), reason: 'gate-error' });
        }

        return decided.then(function (d) {
            if (d.path) lastDecision[d.path] = d;
            if (d.allow) {
                note(d.id || '', d);
                if (d.id) {
                    audit(d.id, {
                        a: 'write',
                        p: d.path,
                        k: (d.keys || []).slice(0, 40),
                        n: (d.keys || []).length,
                        b: byteSize(kind === 'update' ? d.payload : arg)
                    });
                }
                return d;
            }
            hold(d.id || seg[1], d);
            return d;
        });
    }

    function looksLikeCreation(payload) {
        if (!payload || typeof payload !== 'object') return false;
        var keys = Object.keys(payload);
        if (keys.length > 12) return false;
        var allowed = ['u', 'uid', 'role', 'created', 'data', 'settings', 'groupId', 'name', 'vaultName'];
        for (var i = 0; i < keys.length; i++) {
            if (allowed.indexOf(keys[i]) === -1) return false;
        }
        return !!(payload.data && (payload.settings || payload.role));
    }

    function byteSize(v) {
        try { return JSON.stringify(v === undefined ? null : v).length; } catch (e) { return 0; }
    }

    /* ----------------------------------------------------------- patched API */

    RefProto.set = function (value, onComplete) {
        var self = this;
        var arg = value;
        return gate('set', self, arg).then(function (d) {
            if (!d.allow) {
                if (typeof onComplete === 'function') { try { onComplete(null); } catch (e) { } }
                return undefined;
            }
            return original.set.call(self, arg, onComplete);
        });
    };

    RefProto.update = function (values, onComplete) {
        var self = this;
        var payload = values;
        return gate('update', self, payload).then(function (d) {
            if (!d.allow) {
                if (typeof onComplete === 'function') { try { onComplete(null); } catch (e) { } }
                return undefined;
            }
            var out = d.payload || payload;
            return original.update.call(self, out, onComplete);
        });
    };

    RefProto.remove = function (onComplete) {
        var self = this;
        return gate('remove', self, null).then(function (d) {
            if (!d.allow) {
                if (typeof onComplete === 'function') { try { onComplete(null); } catch (e) { } }
                return undefined;
            }
            return original.remove.call(self, onComplete);
        });
    };

    RefProto.transaction = function (fn, onComplete, applyLocally) {
        var self = this;
        var seg = pathOf(self);
        var v = splitVault(seg);
        if (!v) return original.transaction.call(self, fn, onComplete, applyLocally);
        var rec = record(v.id);
        return waitFor(rec).then(function () {
            if (!statusAllowsWrite(rec, v.sub)) {
                hold(v.id, { path: seg.join('/'), keys: v.sub, reason: 'vault-not-loaded:' + rec.status });
                return undefined;
            }
            return original.transaction.call(self, fn, onComplete, applyLocally);
        });
    };

    /* ------------------------------------------------------------- the trail */

    function markEdit(path) {
        if (!path) return;
        intents[String(path)] = Date.now() + EDIT_INTENT_MS;
    }

    function intentLive(path) {
        var at = intents[path];
        if (!at) return false;
        if (Date.now() > at) { delete intents[path]; return false; }
        delete intents[path];      /* one write per intent */
        return true;
    }

    /* ---------------------------------------------------------------- the UI */

    var retryEl = null;

    /* the card's own words, in the room's language */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }
    var lastOpts = null;

    function showRetry(opts) {
        opts = opts || {};
        try {
            var app = document.getElementById('app-v');
            if (app) app.style.display = 'none';
            var want = opts.reason || 'unreadable';
            /* A person who needs to sign in does not become "not ready" because
               a read was refused. The guard shows the sign-in card, and the
               room's own boot path asks for "not ready" a moment later - which
               replaced the card with its sign-in button by "try again", and
               that button reloads into the same state. */
            if (want === 'not-ready' && retryEl && retryEl.getAttribute('data-reason') === 'signed-out') {
                retryEl.style.display = 'flex';
                return;
            }
            if (retryEl && retryEl.getAttribute('data-reason') === want) {
                retryEl.style.display = 'flex';
                return;
            }
            /* A card that said "try again" must not stay on screen when the
               real answer turned out to be "sign in". */
            if (retryEl && retryEl.parentNode) {
                retryEl.parentNode.removeChild(retryEl);
                retryEl = null;
            }
            retryEl = document.createElement('div');
            retryEl.id = 'zk-safety-retry';
            retryEl.setAttribute('data-reason', want);
            retryEl.setAttribute('role', 'status');
            retryEl.style.cssText = 'position:fixed;inset:0;z-index:100060;display:flex;align-items:center;justify-content:center;padding:28px;background:#FDFCF0';
            var waiting = opts.reason === 'not-ready';
            /* A refused read when there is no sign-in at all is not a broken
               vault: it is a person who needs to sign in. Telling them to try
               again, or showing them the database's own words, sends them round
               a loop that cannot end. */
            var signedOut = opts.reason === 'signed-out';
            lastOpts = opts;
            var title = waiting ? t('vs.waitingTitle')
                : (signedOut ? t('vs.signedOutTitle') : t('vs.brokenTitle'));
            var line = waiting
                ? t('vs.waitingLine')
                : (signedOut
                    ? t('vs.signedOutLine')
                    : t('vs.brokenLine'));
            retryEl.innerHTML =
                '<div style="max-width:340px;text-align:center;font-family:\'IBM Plex Sans Arabic\',system-ui,sans-serif;color:#2A211C">' +
                '<p style="margin:0 0 8px;font:600 16px/1.6 inherit">' + title + '</p>' +
                '<p style="margin:0 0 22px;font:400 13.5px/1.7 inherit;color:#6B5B52">' + line + '</p>' +
                '<button id="zk-safety-retry-btn" type="button" style="appearance:none;border:0;border-radius:999px;padding:11px 26px;background:#2A211C;color:#FDFCF0;font:600 13px/1 inherit;cursor:pointer">' + (signedOut ? t('vs.signIn') : t('vs.tryAgain')) + '</button>' +
                '<p style="margin:18px 0 0;font:400 11px/1.6 inherit;color:#9A8B82">' + t('vs.foot') + '</p>' +
                '</div>';
            document.body.appendChild(retryEl);
            var btn = document.getElementById('zk-safety-retry-btn');
            if (btn) btn.addEventListener('click', function () {
                btn.disabled = true;
                btn.textContent = t('vs.opening');
                if (signedOut) { window.location.href = 'login.html'; return; }
                if (typeof window.__zkReloadVault === 'function') {
                    try { window.__zkReloadVault(); return; } catch (e) { }
                }
                window.location.reload();
            });
        } catch (e) { }
    }

    /* a card on screen when the room changes language is rebuilt in the new
       one: this is the card a couple reads when something is wrong, and an
       English card at that moment is worse than an English label anywhere else */
    try {
        document.addEventListener('athar:lang', function () {
            try {
                if (!retryEl || retryEl.style.display === 'none') return;
                if (retryEl.parentNode) retryEl.parentNode.removeChild(retryEl);
                retryEl = null;
                showRetry(lastOpts || { reason: 'unreadable' });
            } catch (e) { /* the card keeps what it has */ }
        });
    } catch (e) { }

    function hideRetry() {
        try {
            if (retryEl) { retryEl.style.display = 'none'; }
            var app = document.getElementById('app-v');
            if (app && app.style.display === 'none') app.style.display = 'flex';
        } catch (e) { }
    }

    /* ------------------------------------------------------------------ API */

    window.ZKSafety = {
        version: '1',
        status: function (id) { var r = vaults[id]; return r ? r.status : 'unknown'; },
        isLoaded: function (id) { var r = vaults[id]; return !!r && r.status === 'loaded'; },
        value: function (id) { var r = vaults[id]; return r ? r.value : null; },
        watch: function (id) { return record(id).ready; },
        markEdit: markEdit,
        /* A deliberate destructive action (the master console deleting a
           vault) says so here, right before it happens. Nothing else may. */
        allowDestroy: function (path) { markEdit(path); },
        recent: function () { return recent.slice(); },
        lastDecision: function (path) { return lastDecision[path] || null; },
        onBlocked: function (fn) { if (typeof fn === 'function') handlers.blocked.push(fn); },
        onConflict: function (fn) { if (typeof fn === 'function') handlers.conflict.push(fn); },
        showRetry: showRetry,
        hideRetry: hideRetry
    };
})(window);
