/* ==========================================================================
   Writing with no connection, and reading what was already seen.

   Two stores in one IndexedDB database:
   - mirror: the last snapshot of every path the room has read, so the room can
     paint itself before the network answers, and still paints when it never
     answers.
   - outbox: writes made while there was no connection, in order, each with the
     field it belongs to. They are replayed one at a time when the connection
     comes back, and only removed once Firebase has acknowledged them.

   Nothing here ever reports a write as sent before Firebase took it.
   ========================================================================== */
(function () {
    'use strict';

    var DB_NAME = 'zekra-offline';
    var DB_VERSION = 1;
    var dbPromise = null;

    function open() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise(function (resolve, reject) {
            var req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = function () {
                var db = req.result;
                if (!db.objectStoreNames.contains('mirror')) db.createObjectStore('mirror', { keyPath: 'path' });
                if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true });
            };
            req.onsuccess = function () { resolve(req.result); };
            req.onerror = function () { reject(req.error); };
        });
        return dbPromise;
    }

    function tx(store, mode, fn) {
        return open().then(function (db) {
            return new Promise(function (resolve, reject) {
                var t = db.transaction(store, mode);
                var s = t.objectStore(store);
                var out = fn(s);
                t.oncomplete = function () { resolve(out && out.result !== undefined ? out.result : out); };
                t.onerror = function () { reject(t.error); };
                t.onabort = function () { reject(t.error); };
            });
        });
    }

    function online() { return navigator.onLine !== false; }

    var api = {
        /* ---- the mirror ---- */
        mirror: function (path, value) {
            if (!path) return Promise.resolve();
            return tx('mirror', 'readwrite', function (s) {
                s.put({ path: path, value: value, at: Date.now() });
            }).catch(function () { });
        },
        read: function (path) {
            return tx('mirror', 'readonly', function (s) { return s.get(path); })
                .then(function (row) { return row ? row.value : null; })
                .catch(function () { return null; });
        },

        /* ---- the outbox ---- */
        queue: function (path, value, side) {
            return tx('outbox', 'readwrite', function (s) {
                s.add({ path: path, value: value, side: side || '', at: Date.now() });
            }).catch(function () { });
        },
        pending: function () {
            return tx('outbox', 'readonly', function (s) { return s.getAll(); }).catch(function () { return []; });
        },

        /* A write goes through Firebase when there is a connection, and into the
           outbox when there is not - or when Firebase itself refuses for a
           reason that is not a permission problem. */
        write: function (path, value, side) {
            var self = this;
            if (!online() || !window.firebase || !firebase.database) {
                return self.queue(path, value, side).then(function () { self.paint(); return 'queued'; });
            }
            return firebase.database().ref(path).set(value).then(function () {
                return 'sent';
            }).catch(function (err) {
                var code = (err && err.code) || '';
                if (code === 'PERMISSION_DENIED' || code === 'permission-denied') throw err;
                return self.queue(path, value, side).then(function () { self.paint(); return 'queued'; });
            });
        },

        /* Replay, oldest first, one at a time. A row is only deleted once
           Firebase has taken it. */
        flush: function () {
            var self = this;
            if (!online() || !window.firebase || !firebase.database) return Promise.resolve(0);
            return self.pending().then(function (rows) {
                if (!rows || !rows.length) { self.paint(); return 0; }
                rows.sort(function (a, b) { return a.at - b.at; });
                var done = 0;
                return rows.reduce(function (chain, row) {
                    return chain.then(function () {
                        return firebase.database().ref(row.path).set(row.value).then(function () {
                            done++;
                            return tx('outbox', 'readwrite', function (s) { s.delete(row.id); });
                        }).catch(function () { /* keep it for the next attempt */ });
                    });
                }, Promise.resolve()).then(function () {
                    self.paint();
                    return done;
                });
            });
        },

        /* ---- the quiet line at the top ---- */
        paint: function () {
            var self = this;
            var el = document.getElementById('zk-offline-chip');
            var make = function () {
                el = document.createElement('div');
                el.id = 'zk-offline-chip';
                el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 8px);z-index:100060;' +
                    'padding:7px 14px;border-radius:999px;font:700 11px/1.4 "Noto Sans Arabic",sans-serif;' +
                    'background:rgba(30,41,59,.86);color:#fff;box-shadow:0 8px 22px rgba(0,0,0,.22);display:none;pointer-events:none;max-width:88vw;text-align:center';
                document.body.appendChild(el);
            };
            if (!el) make();
            self.pending().then(function (rows) {
                var n = rows ? rows.length : 0;
                var ar = window.ZK_I18N && window.ZK_I18N.lang === 'ar';
                if (!online()) {
                    el.textContent = ar
                        ? ('مفيش نت — ' + (n ? n + ' حاجة مستنية تتبعت' : 'الكتابة محفوظة هنا'))
                        : ('No connection — ' + (n ? n + ' waiting to send' : 'what you write is kept here'));
                    el.style.display = 'block';
                } else if (n) {
                    el.textContent = ar ? ('بتبعت ' + n + '...') : ('Sending ' + n + '...');
                    el.style.display = 'block';
                } else {
                    el.style.display = 'none';
                }
            });
        },

        start: function () {
            var self = this;
            window.addEventListener('online', function () { self.flush(); });
            window.addEventListener('offline', function () { self.paint(); });
            self.paint();
            setTimeout(function () { self.flush(); }, 2500);
        }
    };

    window.ZK_OFFLINE = api;
    document.addEventListener('DOMContentLoaded', function () { api.start(); });
})();
