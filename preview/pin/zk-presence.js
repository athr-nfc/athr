/* ==========================================================================
   ATHAR · who is here

   The room could already tell when something happened on THIS phone. It kept
   that in the browser's own storage, so the two seats of the same room could
   read two different moods at the same moment: one phone said "happy, they
   were here today", the other said "sleepy, nobody has been here", and a new
   phone started blank.

   This file keeps that one fact where both of them can see it: a small row per
   person under presence/<vault>/<side>, holding when that person was last in
   the room. Nothing else is written and nothing else is read. It is not a
   read receipt and it is not a notification: no screen shows it, and the only
   thing that changes because of it is the plant's face.

   The database already allows it: presence/<vault> is readable and writable by
   the two people of that vault (database.rules.json), so this needs no rule
   change and no deploy of its own.

   Everything degrades the way the rest of the room does. If the write is
   refused, or there is no connection, or the page is a guest seat, the local
   record is still kept and the mood still works - it just goes back to being
   this phone's own opinion, which is where it started.

   Contract, deliberately small:
     ZekraPresence.markSelf(vault)        I am here (throttled, once per 5 min)
     ZekraPresence.otherWasThere(vault)   the other one was here today
     ZekraPresence.lastAt(vault)          the last time either of them was here
     ZekraPresence.state()                { A, B, live, day, side }
     ZekraPresence.on(fn)                 called whenever the picture changes
   ========================================================================== */
(function () {
    'use strict';

    var THROTTLE_MS = 5 * 60 * 1000;
    var LOCAL_KEY = 'zk_presence_v1_';

    var cache = { A: null, B: null };   // { at: number } per side, from the database
    var live = false;                   // the database has answered at least once
    var watching = null;                // the vault this page is subscribed to
    var lastWriteAt = 0;                // throttle for markSelf
    var listeners = [];

    function vaultId() {
        try {
            if (window.SanctuaryEngine && typeof SanctuaryEngine.getActiveUID === 'function') {
                var u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null' && u !== 'guest') return String(u);
            }
        } catch (e) { /* the engine is not up yet */ }
        try {
            var c = window.currentUser;
            if (c && c !== 'undefined' && c !== 'null' && c !== 'guest') return String(c);
        } catch (e) { /* nothing */ }
        return '';
    }

    function mySide() {
        try { return window.currentSide === 'B' ? 'B' : 'A'; } catch (e) { return 'A'; }
    }

    function otherSide() { return mySide() === 'A' ? 'B' : 'A'; }

    function db() {
        try {
            if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return null;
            return firebase.database();
        } catch (e) { return null; }
    }

    function serverNow() {
        try {
            var sv = window.firebase && firebase.database && firebase.database.ServerValue;
            if (sv && sv.TIMESTAMP) return sv.TIMESTAMP;
        } catch (e) { /* the SDK is older than ServerValue, or this is a test */ }
        return Date.now();
    }

    /* A day is worked out from the timestamp in the reader's own time, so two
       phones in the same city agree even if one of them has a clock that is a
       few minutes off. */
    function dayOf(ts) {
        var n = Number(ts);
        if (!isFinite(n) || n <= 0) return '';
        var d = new Date(n);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function today() { return dayOf(Date.now()); }

    function localKey(v) { return LOCAL_KEY + (v || 'vault'); }

    function readLocal(v) {
        try {
            var raw = localStorage.getItem(localKey(v));
            var o = raw ? JSON.parse(raw) : null;
            return (o && typeof o === 'object') ? o : {};
        } catch (e) { return {}; }
    }

    function writeLocal(v, side, at) {
        try {
            var o = readLocal(v);
            o[side] = at;
            localStorage.setItem(localKey(v), JSON.stringify(o));
        } catch (e) { /* private mode, full disk: the database copy still stands */ }
    }

    /* A row is only believed when it carries a usable time. The database can
       hand back the server-time placeholder instead of a number for a moment,
       and a guest seat can read a row it may not write. */
    function normalise(row) {
        if (!row || typeof row !== 'object') return null;
        var at = Number(row.at);
        if (!isFinite(at) || at <= 0) at = Number(row.local);
        if (!isFinite(at) || at <= 0) return null;
        return { at: at };
    }

    function snapshotState() {
        return { A: cache.A, B: cache.B, live: live, day: today(), side: mySide() };
    }

    function notify() {
        var s = snapshotState();
        listeners.slice().forEach(function (fn) {
            try { fn(s); } catch (e) { /* a listener must never break the room */ }
        });
    }

    function watch(v) {
        if (!v || watching === v) return;
        var d = db();
        if (!d) return;
        watching = v;
        try {
            d.ref('presence/' + v).on('value', function (snap) {
                var val = (snap && snap.val && snap.val()) || {};
                cache.A = normalise(val.A);
                cache.B = normalise(val.B);
                live = true;
                notify();
            }, function () {
                /* refused, or the connection dropped: keep the local record,
                   say so through state(), and never retry in a loop */
                live = false;
                notify();
            });
        } catch (e) {
            watching = null;
            live = false;
        }
    }

    function markSelf(v) {
        var vault = v || vaultId();
        if (!vault) return;
        var now = Date.now();
        if (now - lastWriteAt < THROTTLE_MS) return;
        lastWriteAt = now;
        writeLocal(vault, mySide(), now);
        watch(vault);
        var d = db();
        if (!d) { live = false; notify(); return; }
        try {
            d.ref('presence/' + vault + '/' + mySide()).set({ at: serverNow(), local: now })
                .catch(function () { live = false; notify(); });
        } catch (e) { live = false; notify(); }
    }

    function lastAt(v) {
        var vault = v || vaultId();
        var local = readLocal(vault);
        return Math.max(
            (cache.A && cache.A.at) || 0,
            (cache.B && cache.B.at) || 0,
            Number(local.A) || 0,
            Number(local.B) || 0
        );
    }

    function otherWasThere(v) {
        var vault = v || vaultId();
        var row = cache[otherSide()];
        if (row && dayOf(row.at) === today()) return true;
        var local = readLocal(vault);
        var mine = Number(local[otherSide()]) || 0;
        return !!mine && dayOf(mine) === today();
    }

    function on(fn) {
        if (typeof fn === 'function') listeners.push(fn);
    }

    window.ZekraPresence = {
        markSelf: markSelf,
        otherWasThere: otherWasThere,
        lastAt: lastAt,
        state: snapshotState,
        on: on
    };

    /* Subscribe as soon as the room knows which vault it is, so the first
       paint already has the other person's day. */
    function connect() {
        var v = vaultId();
        if (v) { watch(v); return true; }
        return false;
    }

    if (!connect()) {
        var tries = 0;
        var timer = setInterval(function () {
            tries++;
            if (connect() || tries > 40) clearInterval(timer);
        }, 500);
    }
})();
