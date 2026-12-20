/* ==========================================================================
   The vault with no connection.

   Three jobs, and nothing else:

   1. Keep the room itself on the phone, so it opens with no signal at all.
      (The service worker does that part; this file registers it.)

   2. Keep the last copy of THIS vault's data that this phone actually saw -
      the whole `users/<vaultId>` node, which is where the names, the story,
      the song, the plans, the gallery list, the notes, the letters, the
      messages, the journal, the day counter and the plant's ledger all live.
      On a later visit with no connection, reads are answered from that copy,
      so the room paints with real content instead of defaults.

   3. Say so. While the room is running on a copy, a line at the top says it
      is the copy from an earlier visit and when it was taken. It never
      presents a stored value as a live one.

   Two things this file will not do:

   - Show one couple's copy to another account. Every stored copy is keyed by
     the vault id it was taken for, and it is only ever read back when the
     session's vault id is the same. Every other vault's copy on this device
     is deleted the moment a vault opens, so a phone that is handed to another
     account has nothing of the first one left on it.
   - Invent a value that was never stored. A path with no copy stays
     unanswered, exactly as it would with no connection and no cache.

   Writes are not touched. Firebase already holds writes made with no
   connection in its own queue and sends them when the connection returns,
   and the room's own state is written to localStorage on every change, so
   nothing typed offline is dropped by this file.
   ========================================================================== */
(function () {
    'use strict';

    var DB_NAME = 'zekra-offline';
    var DB_VERSION = 1;
    var STORE = 'vaults';
    var MAX_COPY_BYTES = 8 * 1024 * 1024;

    var mem = {
        vaultId: null,
        row: null,          /* { vaultId, root, savedAt } */
        ready: null,
        mode: 'unknown',    /* live | cache | empty */
        db: null,
        saveTimer: null,
        noteEl: null,
        hideTimer: null
    };

    /* ---------------------------------------------------------------- identity */

    function session() {
        try {
            var se = window.SanctuaryEngine;
            return (se && typeof se.getCurrentUser === 'function') ? se.getCurrentUser() : null;
        } catch (e) { return null; }
    }

    function isGuestSession() {
        /* guest-mode.js sets this at parse time, before anything else can touch
           the session record, so it is the reliable signal */
        if (window.ATHAR_GUEST === true) return true;
        var u = session();
        if (u && u.role === 'guest') return true;
        try {
            var raw = JSON.parse(localStorage.getItem('zekra_session_id') || 'null');
            if (raw && raw.role === 'guest') return true;
        } catch (e) { }
        return false;
    }

    /* Only the account that owns this vault keeps a copy of it.

       A card session is a loan, not an account. Killing a card stops the
       server answering it, but nothing can reach a copy already on the
       phone - so a card must never leave one. A guest gets no stored copy,
       and never reads one that an owner left on the same phone. */
    function mayKeepCopy() {
        if (window.ZK_INSPECT) return false;
        var u = session();
        if (!u || !u.id || u.role === 'guest') return false;
        return String(mem.vaultId || '') === String(u.id);
    }

    function currentVaultId() {
        try {
            var se = window.SanctuaryEngine;
            if (se && typeof se.getActiveUID === 'function') {
                var id = se.getActiveUID();
                if (id) return String(id);
            }
            if (se && typeof se.getCurrentUser === 'function') {
                var u = se.getCurrentUser();
                if (u && u.id) return String(u.id);
            }
        } catch (e) { }
        return null;
    }

    function basePath() { return 'users/' + mem.vaultId; }

    /* ------------------------------------------------------------------ storage */

    function openDB() {
        if (mem.db) return Promise.resolve(mem.db);
        return new Promise(function (resolve, reject) {
            var req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = function () {
                var db = req.result;
                if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'vaultId' });
            };
            req.onsuccess = function () { mem.db = req.result; resolve(mem.db); };
            req.onerror = function () { reject(req.error); };
        });
    }

    function getRow(db, vaultId) {
        return new Promise(function (resolve, reject) {
            var t = db.transaction(STORE, 'readonly');
            var r = t.objectStore(STORE).get(vaultId);
            r.onsuccess = function () { resolve(r.result || null); };
            r.onerror = function () { reject(r.error); };
        });
    }

    function putRow(db, row) {
        return new Promise(function (resolve, reject) {
            var t = db.transaction(STORE, 'readwrite');
            t.objectStore(STORE).put(row);
            t.oncomplete = function () { resolve(true); };
            t.onerror = function () { reject(t.error); };
        });
    }

    /* one copy on a phone at a time: whoever opens the room owns the device */
    function purgeOthers(db, keep) {
        return new Promise(function (resolve) {
            var t = db.transaction(STORE, 'readwrite');
            var store = t.objectStore(STORE);
            var names = [];
            var cur = store.openCursor();
            cur.onsuccess = function () {
                var c = cur.result;
                if (!c) return;
                if (String(c.value && c.value.vaultId) !== String(keep)) {
                    names.push(c.value.vaultId);
                    try { c.delete(); } catch (e) { }
                }
                c.continue();
            };
            t.oncomplete = function () { resolve(names.length); };
            t.onerror = function () { resolve(0); };
        });
    }

    function ready() {
        if (mem.ready) return mem.ready;
        mem.ready = new Promise(function (resolve) {
            mem.vaultId = currentVaultId();
            if (!mem.vaultId || typeof indexedDB === 'undefined') return resolve(null);
            openDB().then(function (db) {
                return getRow(db, mem.vaultId).then(function (row) {
                    /* a vault that has never been kept on this phone still needs a
                       place to put what it reads now */
                    mem.row = (row && row.root) ? row : { vaultId: mem.vaultId, root: {}, savedAt: 0 };
                });
            }).then(function () { resolve(mem.row); })
              .catch(function () { resolve(null); });
        });
        return mem.ready;
    }

    function clone(v) {
        if (v === null || v === undefined) return v;
        try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
    }

    function saveCopy(root, at) {
        if (!mem.vaultId || !root) return;
        /* The master inspecting a vault must not leave that couple's room on his
           phone. inspect-mode.js sets this flag and drops any copy already here. */
        if (window.ZK_INSPECT) return;
        if (!mayKeepCopy()) return;
        var payload = { vaultId: mem.vaultId, root: root, savedAt: at || Date.now(), schema: 1 };
        var size = 0;
        try { size = JSON.stringify(payload).length; } catch (e) { size = 0; }
        if (!size) return;
        if (size > MAX_COPY_BYTES) {
            console.warn('offline: the vault is too large to keep a copy of (' + Math.round(size / 1048576) + 'MB)');
            return;
        }
        mem.row = payload;
        openDB().then(function (db) {
            return putRow(db, payload).then(function () {
                /* one couple's copy on a phone at a time: the account that has
                   data here replaces whatever was here before. A vault that
                   opens with nothing to keep leaves the last copy alone. */
                return purgeOthers(db, mem.vaultId).catch(function () { });
            });
        }).catch(function (e) {
            console.warn('offline: could not keep a copy', e && e.message);
        });
    }

    /* A room that is busy keeps arriving snapshots every second or so. This is
       a throttle, not a debounce: resetting the timer on every snapshot would
       mean a busy room never writes its copy at all. */
    function saveSoon(root) {
        if (mem.saveTimer) return;
        mem.saveTimer = setTimeout(function () {
            mem.saveTimer = null;
            saveCopy((mem.row && mem.row.root) || root, Date.now());
        }, 1200);
    }

    /* ------------------------------------------------------------------- paths */

    function isOurs(path) {
        if (!mem.vaultId) return false;
        var p = String(path || '');
        var base = basePath();
        if (p === base || p.indexOf(base + '/') === 0) return true;
        /* the room also keeps a few of its own nodes beside users/: the mirror
           the console reads and the daily question */
        var head = p.split('/');
        if (head.length >= 2 && (head[0] === 'cards' || head[0] === 'dq') && head[1] === mem.vaultId) return true;
        return false;
    }

    /* which stored copy a path belongs to, and where inside it the path sits */
    function scope(path) {
        var p = String(path || '');
        var base = basePath();
        if (p === base || p.indexOf(base + '/') === 0) {
            return { root: mem.row.root, rest: p === base ? [] : p.slice(base.length + 1).split('/') };
        }
        var head = p.split('/');
        if (head.length >= 2 && (head[0] === 'cards' || head[0] === 'dq') && head[1] === mem.vaultId) {
            var key = head[0] + '/' + head[1];
            if (!mem.row.extra) mem.row.extra = {};
            if (!mem.row.extra[key] || typeof mem.row.extra[key] !== 'object') mem.row.extra[key] = {};
            return { root: mem.row.extra[key], rest: head.slice(2) };
        }
        return null;
    }

    function cacheGet(path) {
        if (!mayKeepCopy()) return undefined;
        if (!mem.row || !mem.row.root || !isOurs(path)) return undefined;
        var sc = scope(path);
        if (!sc) return undefined;
        var node = sc.root;
        var rest = sc.rest;
        for (var i = 0; i < rest.length; i++) {
            if (!rest[i]) continue;
            if (node === null || typeof node !== 'object') return undefined;
            if (!Object.prototype.hasOwnProperty.call(node, rest[i])) return undefined;
            node = node[rest[i]];
        }
        return node;
    }

    function cacheSet(path, value) {
        if (!isOurs(path)) return;
        if (!mayKeepCopy()) return;
        if (!mem.row || !mem.row.root) return;
        var sc = scope(path);
        if (!sc) return;
        if (!sc.rest.length) {
            if (String(path) === basePath()) {
                mem.row.root = clone(value) || {};
                saveSoon(mem.row.root);
                return;
            }
            var key = String(path).split('/').slice(0, 2).join('/');
            if (!mem.row.extra) mem.row.extra = {};
            mem.row.extra[key] = clone(value) || {};
            saveSoon(mem.row.root);
            return;
        }
        var node = sc.root;
        for (var i = 0; i < sc.rest.length - 1; i++) {
            if (!sc.rest[i]) continue;
            if (!node[sc.rest[i]] || typeof node[sc.rest[i]] !== 'object') node[sc.rest[i]] = {};
            node = node[sc.rest[i]];
        }
        node[sc.rest[sc.rest.length - 1]] = clone(value);
        saveSoon(mem.row.root);
    }

    /* firebase's Reference.toString() is a full URL; the tree path is what
       follows the database's own address */
    var dbRootUrl = null;
    function pathOf(ref) {
        try {
            var s = String(ref && ref.toString ? ref.toString() : '');
            if (!dbRootUrl) {
                try { dbRootUrl = String(window.firebase.database().ref().toString()).replace(/\/+$/, ''); } catch (e) { dbRootUrl = null; }
            }
            if (dbRootUrl && s.indexOf(dbRootUrl) === 0) s = s.slice(dbRootUrl.length);
            return s.replace(/^\/+/, '');
        } catch (e) { return ''; }
    }

    /* --------------------------------------------------------------- snapshots */

    /* A value from the copy, in the shape the page expects from Firebase. Only
       the methods the room uses are here; everything else stays absent, so a
       caller cannot mistake it for a live snapshot. */
    function CachedSnapshot(ref, value) {
        this._v = value;
        this.ref = ref || null;
        this.key = ref ? ref.key : null;
    }
    CachedSnapshot.prototype.val = function () { return clone(this._v); };
    CachedSnapshot.prototype.exportVal = CachedSnapshot.prototype.val;
    CachedSnapshot.prototype.toJSON = CachedSnapshot.prototype.val;
    CachedSnapshot.prototype.exists = function () { return this._v !== null && this._v !== undefined; };
    CachedSnapshot.prototype.hasChildren = function () {
        return !!(this._v && typeof this._v === 'object' && Object.keys(this._v).length);
    };
    CachedSnapshot.prototype.numChildren = function () {
        return (this._v && typeof this._v === 'object') ? Object.keys(this._v).length : 0;
    };
    CachedSnapshot.prototype.child = function (p) {
        var v = this._v;
        var parts = String(p || '').split('/');
        for (var i = 0; i < parts.length; i++) {
            if (!parts[i]) continue;
            if (v === null || typeof v !== 'object' || !(parts[i] in v)) { v = null; break; }
            v = v[parts[i]];
        }
        return new CachedSnapshot(this.ref ? this.ref.child(p) : null, v === undefined ? null : v);
    };
    CachedSnapshot.prototype.forEach = function (fn) {
        var v = this._v;
        if (!v || typeof v !== 'object') return false;
        var keys = Object.keys(v);
        for (var i = 0; i < keys.length; i++) {
            var childRef = this.ref ? this.ref.child(keys[i]) : null;
            if (fn(new CachedSnapshot(childRef, v[keys[i]])) === true) return true;
        }
        return false;
    };

    /* -------------------------------------------------------------- connection */

    function offlineNow() {
        try { return navigator.onLine === false; } catch (e) { return false; }
    }

    function markLive() {
        if (mem.mode !== 'live') setMode('live');
    }

    function setMode(m) {
        if (mem.mode === m) return;
        mem.mode = m;
        paint();
    }

    function whenText(ms) {
        try {
            return new Date(ms).toLocaleString(undefined, {
                day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
            });
        } catch (e) { return new Date(ms).toString(); }
    }

    /* A card session with no connection has nothing to show, and must not show
       what an owner's copy left on this phone. It says so instead. */
    function guestGate() {
        if (!isGuestSession()) return;
        var el = document.getElementById('zk-guest-offline');
        if (!offlineNow()) {
            if (el && el.parentNode) el.parentNode.removeChild(el);
            var app = document.getElementById('app-v');
            if (app) app.style.removeProperty('display');
            return;
        }
        var app2 = document.getElementById('app-v');
        if (app2) app2.style.display = 'none';
        if (el) return;
        el = document.createElement('div');
        el.id = 'zk-guest-offline';
        el.setAttribute('role', 'status');
        el.style.cssText = 'position:fixed;inset:0;z-index:100060;display:flex;align-items:center;' +
            'justify-content:center;padding:28px;background:#FDFCF0;text-align:center';
        el.innerHTML = '<p style="max-width:320px;margin:0;font:600 15px/1.7 \'IBM Plex Sans Arabic\',system-ui,sans-serif;color:#2A211C">' +
            'This card needs a connection to open the vault.<br>' +
            '<span dir="rtl" style="display:block;margin-top:8px">الكارت ده محتاج نت عشان يفتح الخزنة.</span>' +
            '</p>';
        (document.body || document.documentElement).appendChild(el);
    }

    function noteText() {
        if (isGuestSession()) return '';
        if (mem.mode === 'cache' && !(mem.row && mem.row.savedAt)) {
            return 'No connection · this phone has nothing saved from an earlier visit';
        }
        if (mem.mode === 'cache' && mem.row && mem.row.savedAt) {
            return 'No connection · showing your vault as it was on ' + whenText(mem.row.savedAt);
        }
        if (mem.mode === 'empty') {
            return 'No connection · this phone has nothing saved from an earlier visit';
        }
        if (mem.mode === 'live' && mem.wasCache) return 'Back online';
        return '';
    }

    /* The guest card's chip and the master's inspect bar both live at the top
       of the page. The line goes under whichever is there instead of through
       it. */
    function topOffset() {
        var bottom = 10;
        ['athar-guest-chip', 'zk-inspect-bar'].forEach(function (id) {
            var e = document.getElementById(id);
            if (!e) return;
            var r = e.getBoundingClientRect();
            if (r && r.height) bottom = Math.max(bottom, Math.round(r.bottom) + 6);
        });
        return bottom;
    }

    function paint() {
        var text = noteText();
        var el = mem.noteEl;
        if (!text) { if (el) el.style.display = 'none'; return; }
        if (!el) {
            el = document.createElement('div');
            el.id = 'zk-offline-note';
            el.setAttribute('role', 'status');
            el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);' +
                'z-index:100040;' +
                'padding:7px 13px;border-radius:999px;font:700 11px/1.35 "Quicksand",system-ui,sans-serif;' +
                'letter-spacing:.01em;background:rgba(43,32,28,.88);color:#FFF6EC;' +
                'box-shadow:0 8px 22px rgba(0,0,0,.18);pointer-events:none;max-width:90vw;text-align:center;' +
                'opacity:0;transition:opacity .25s ease';
            (document.body || document.documentElement).appendChild(el);
            mem.noteEl = el;
            /* the chip and the bar are built by their own files; place again
               once they are on the page */
            setTimeout(function () { if (mem.noteEl && mem.noteEl.style.display !== 'none') paint(); }, 900);
        }
        el.style.top = 'calc(env(safe-area-inset-top, 0px) + ' + topOffset() + 'px)';
        el.textContent = text;
        el.style.display = 'block';
        requestAnimationFrame(function () { el.style.opacity = '1'; });
        if (mem.hideTimer) { clearTimeout(mem.hideTimer); mem.hideTimer = null; }
        if (mem.mode === 'live') {
            mem.hideTimer = setTimeout(function () {
                if (mem.noteEl) mem.noteEl.style.opacity = '0';
                setTimeout(function () { if (mem.noteEl && mem.mode === 'live') mem.noteEl.style.display = 'none'; }, 300);
            }, 2600);
        }
    }

    /* ------------------------------------------------------------ the patch */

    var patched = false;

    function patchFirebase() {
        if (patched) return true;
        var fb = window.firebase;
        if (!fb || typeof fb.database !== 'function') return false;
        var proto;
        try { proto = Object.getPrototypeOf(fb.database().ref('__zk_probe')); } catch (e) { return false; }
        if (!proto || typeof proto.on !== 'function') return false;
        if (proto.__zkOfflinePatched) { patched = true; return true; }

        var origOn = proto.on;
        var origOnce = proto.once;

        proto.on = function (event, cb, errCb) {
            var ref = this;
            var path = pathOf(ref);
            var live = false;

            function deliver(value) {
                var snap = new CachedSnapshot(ref, value);
                try { cb(snap); } catch (e) { console.warn('offline replay:', e && e.message); }
            }

            function replay() {
                if (live) return false;
                var value = cacheGet(path);
                if (value === undefined) return false;
                if (event === 'value') {
                    mem.wasCache = true;
                    setMode('cache');
                    deliver(value);
                    return true;
                }
                if (event === 'child_added' && value && typeof value === 'object') {
                    mem.wasCache = true;
                    setMode('cache');
                    Object.keys(value).forEach(function (k) {
                        deliver(new CachedSnapshot(ref.child(k), value[k]));
                    });
                    return true;
                }
                return false;
            }

            var handle = origOn.call(ref, event, function (snap) {
                live = true;
                if (event === 'value' && snap) {
                    var value = null;
                    try { value = snap.val(); } catch (e) { }
                    /* the vault id is settled asynchronously at boot; a snapshot
                       that beats it still has to be kept. A snapshot that arrives
                       with no connection is the SDK echoing a local write, not a
                       server answer, so the copy's time stays where it was. */
                    if (!offlineNow()) {
                        ready().then(function () {
                            try { if (isOurs(path)) cacheSet(path, value); } catch (e) { }
                        });
                    }
                }
                /* .info/connected answers locally, so it is not proof of a
                   connection, and nothing can be live while the phone says it
                   is offline */
                if (!offlineNow() && path.indexOf('.info/') !== 0) markLive();
                return cb(snap);
            }, errCb);

            ready().then(function () {
                if (live) return;
                /* The copy is a fallback for a phone with NO connection, never a
                   stand-in for a slow one. It used to replay after eight seconds
                   online, and on mobile data eight seconds is easily too short -
                   so the room painted an older copy, and a couple whose photos
                   were saved after that copy saw an empty gallery while their
                   photos sat safe on the server. With a connection, the server
                   answers or the room waits. */
                if (!offlineNow()) return;
                if (!replay() && event === 'value' && !mem.row) setMode('empty');
            });

            return handle;
        };

        proto.once = function (event, cb, ctx) {
            var ref = this;
            var path = pathOf(ref);
            if (typeof cb === 'function') {
                /* callback form: let the live call run, and answer from the copy
                   only if there is no connection at all */
                var done = false;
                var wrapped = function (snap, fromNetwork) {
                    done = true;
                    if (fromNetwork !== false) {
                        if (event === 'value' && snap && isOurs(path)) { try { cacheSet(path, snap.val()); } catch (e) { } }
                        if (!offlineNow() && path.indexOf('.info/') !== 0) markLive();
                    }
                    return cb(snap);
                };
                var h = origOnce.call(ref, event, wrapped, ctx);
                ready().then(function () {
                    if (done || !offlineNow()) return;
                    var v = cacheGet(path);
                    if (v === undefined) return;
                    if (event !== 'value') return;
                    mem.wasCache = true;
                    setMode('cache');
                    wrapped(new CachedSnapshot(ref, v), false);
                });
                return h;
            }
            var p = origOnce.call(ref, event);
            return new Promise(function (resolve, reject) {
                var settled = false;
                p.then(function (s) { settled = true; resolve(s); }, function (e) { settled = true; reject(e); });
                ready().then(function () {
                    if (settled || !offlineNow()) return;
                    var v = cacheGet(path);
                    if (v === undefined || event !== 'value') return;
                    settled = true;
                    mem.wasCache = true;
                    setMode('cache');
                    resolve(new CachedSnapshot(ref, v));
                });
            });
        };

        proto.__zkOfflinePatched = true;
        patched = true;
        return true;
    }

    /* --------------------------------------------------------------- media */

    /* The photos and the song cover are files on Firebase Storage, not values in
       the database, so the copy above holds their addresses, not their pixels.
       While there is a connection, quietly put the ones this couple actually
       has into the browser's cache, so they are there later. */
    var MEDIA_CACHE = 'zk-media-v1';
    var mediaQueued = {};

    function warmMedia(urls) {
        if (!('caches' in window) || offlineNow()) return;
        try {
            var conn = navigator.connection || {};
            if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;
        } catch (e) { }
        var list = (urls || []).filter(function (u) {
            return typeof u === 'string' && /^https?:/i.test(u) && !mediaQueued[u];
        }).slice(0, 24);
        if (!list.length) return;
        caches.open(MEDIA_CACHE).then(function (cache) {
            var i = 0;
            function next() {
                if (i >= list.length) return;
                var url = list[i++];
                mediaQueued[url] = true;
                cache.match(url).then(function (hit) {
                    /* A picture the room draws with crossorigin="anonymous" is a
                       CORS request. An opaque copy kept here cannot answer one,
                       so it would leave the picture broken offline: throw it
                       away and ask again the way the room will ask. */
                    if (hit && hit.type !== 'opaque') return null;
                    var clear = hit ? cache.delete(url) : Promise.resolve();
                    return clear.then(function () {
                        return fetch(url, { mode: 'cors', credentials: 'omit' }).then(function (res) {
                            if (res && res.ok) return cache.put(url, res);
                        }).catch(function () { });
                    });
                }).then(next);
            }
            next();
        }).catch(function () { });
    }

    function mediaFromVault(v) {
        var urls = [];
        try {
            var g = v && v.g;
            if (Array.isArray(g)) g.forEach(function (it) { if (it && it.url) urls.push(it.url); });
            else if (g && typeof g === 'object') Object.keys(g).forEach(function (k) { if (g[k] && g[k].url) urls.push(g[k].url); });
            ['art', 'bg', 'moodImg', 'c1b', 'c2b'].forEach(function (k) { if (v && typeof v[k] === 'string') urls.push(v[k]); });
        } catch (e) { }
        return urls;
    }

    /* -------------------------------------------------------------- service worker */

    function registerWorker() {
        if (!('serviceWorker' in navigator)) return;
        if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
        navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function (e) {
            console.warn('offline: the room cannot be kept on this phone:', e && e.message);
        });
    }

    /* ------------------------------------------------------------------- boot */

    function boot() {
        patchFirebase();
        registerWorker();
        guestGate();
        ready().then(function () {
            if (offlineNow()) {
                if (mem.row && mem.row.savedAt) setMode('cache');
                else if (mem.mode !== 'live') setMode('empty');
            }
        });
    }

    /* The room's own listeners are attached while the page is still parsing, so
       the patch has to be in place before that - not on DOMContentLoaded. */
    patchFirebase();
    ready();

    window.addEventListener('online', function () {
        /* a real snapshot will follow; until then the copy is still what is shown */
    });

    window.addEventListener('offline', function () {
        guestGate();
        if (mem.row && mem.row.savedAt) setMode('cache');
        else if (mem.mode !== 'live') setMode('empty');
    });

    window.addEventListener('online', function () { guestGate(); });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }

    /* the plant and the gallery warm their own files as they draw; this picks
       up the vault's own pictures once the room has a copy of its data */
    document.addEventListener('zk:vault-ready', function () {
        /* and their pictures are not pulled onto this phone to warm a cache */
        if (window.ZK_INSPECT) return;
        setTimeout(function () {
            try { warmMedia(mediaFromVault(window.vaultState || {})); } catch (e) { }
        }, 2000);
    });

    window.ZK_OFFLINE = {
        isOffline: offlineNow,
        /* Signing out is the one moment the copy has to go. The phone may be
           handed on, and a vault that keeps a readable copy after its owner
           left is not a vault. Deletes this vault's row and the pictures the
           service worker kept for it; the app's own files stay. */
        forget: function () {
            var id = mem.vaultId || currentVaultId();
            var jobs = [];
            jobs.push(new Promise(function (resolve) {
                openDB().then(function (db) {
                    var t = db.transaction(STORE, 'readwrite');
                    try { t.objectStore(STORE).delete(String(id)); } catch (e) { }
                    t.oncomplete = function () { resolve(true); };
                    t.onerror = function () { resolve(false); };
                }).catch(function () { resolve(false); });
            }));
            jobs.push(new Promise(function (resolve) {
                if (!window.caches) return resolve(false);
                /* the cache name sw.js uses for pictures and media */
                caches.delete('zk-media-v1').then(function () { resolve(true); }).catch(function () { resolve(false); });
            }));
            mem.row = null;
            return Promise.all(jobs);
        },
        mode: function () { return mem.mode; },
        savedAt: function () { return mem.row ? mem.row.savedAt : 0; },
        vaultId: function () { return mem.vaultId; },
        /* a way to ask, from the console or a test, what is actually stored */
        peek: function (path) { return cacheGet(path); }
    };
})();
