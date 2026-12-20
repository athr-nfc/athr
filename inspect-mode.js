/* ==========================================================================
   Inspect mode - what the master console's View button opens.

   The master has to be able to open a couple's page and see what is wrong
   with it. He must not be able to read what the couple wrote, see their
   pictures, their drawings or their tasks, and the page must not write
   anything into their vault while he is in it.

   So this file does three things, and nothing else:

   1. Makes their content unreadable, not absent. Text keeps its exact size,
      position and line breaks and is painted as a smudge; pictures keep
      their exact box and are painted blurred. Layout, spacing, alignment and
      a missing or mis-sized element stay visible.
   2. Keeps what is state rather than intimacy legible: the plant, its stage
      and its light count, and the app's own buttons.
   3. Makes the room read-only. Every write the Firebase SDK would make is
      dropped and said out loud, the fields stop taking input, and the copy
      this phone keeps of a vault is not written while he is in here.

   It is visibly a mode: a bar across the top, a dashed frame and a pill, so
   he is never looking at a real page and wondering.
   ========================================================================== */
(function () {
    'use strict';

    var FLAG = 'zekra_master_inspect';
    var TARGET = 'zekra_master_view_uid';

    function flagOn() {
        try { if (sessionStorage.getItem(FLAG) === '1') return true; } catch (e) { }
        try { return new URLSearchParams(location.search).get('inspect') === '1'; } catch (e) { return false; }
    }

    if (!flagOn()) return;

    var target = '';
    try { target = sessionStorage.getItem(TARGET) || ''; } catch (e) { }
    /* Inspect mode is only ever about somebody else's room. Without a target it
       is off, so the flag can never make the master's own page unreadable. */
    if (!target) return;

    window.ZK_INSPECT = true;

    /* ------------------------------------------------------------- keep list */

    /* What stays legible: the mode's own furniture, the plant (that is state,
       not intimacy), and anything the app itself labels. Everything else is
       theirs. */
    var KEEP = [
        '#zk-inspect-bar', '#zk-inspect-frame', '#zk-inspect-pill',
        '#master-preview-bar',
        '#zk-plant-svg-host', '#zk-couple-plant',
        '#zk-pet-stage-label', '#zk-pet-points-label', '#zk-pet-growth-fill',
        '#zk-pet-stage-hint', '#zk-pet-name-tag', '#zk-pet-rule-note',
        '#zk-rule-note', '#zk-modal-head-orb', '#zk-modal-head-emoji',
        '#zk-floating-pet', '#zk-floating-pet-bubble',
        '#zk-brand-mark'
    ].join(', ');

    /* The app's own furniture. A control's words are the app's ("Save answer",
       "Pin", "Plant", "Today"), and keeping them sharp is how the master sees
       whether a control still draws at all. */
    var CHROME_TAGS = {
        BUTTON: 1, LABEL: 1, SELECT: 1, OPTION: 1, LEGEND: 1,
        SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, HEAD: 1, TITLE: 1, META: 1, LINK: 1
    };

    /* Buttons are the one place the couple's own words are dressed as the app's:
       the partner-name chip, the plant's name, the name on the chat header. These
       are redacted even though they sit inside a control. */
    var ALWAYS = [
        '#story-owner-name', '#nf-a-name', '#nf-b-name', '#nf-all-name',
        '#zk-room-plant-name', '#zk-studio-owner-name', '#msg-name',
        '#zk-filter-forme-name'
    ].join(', ');

    function alwaysRedact(el) {
        try { return !!(el.closest && el.closest(ALWAYS)); } catch (e) { return false; }
    }

    var MEDIA_TAGS = { IMG: 1, VIDEO: 1, CANVAS: 1, PICTURE: 1, IFRAME: 1, AUDIO: 1, SVG: 1 };

    function kept(el) {
        if (!el || el.nodeType !== 1) return false;
        try { return !!(el.closest && el.closest(KEEP)); } catch (e) { return false; }
    }

    /* ------------------------------------------------------------- redaction */

    function redactTextNode(node) {
        var span = document.createElement('span');
        span.className = 'zk-rd';
        var parent = node.parentNode;
        if (!parent) return;
        parent.insertBefore(span, node);
        span.appendChild(node);
    }

    function redactTree(root) {
        if (!root || root.nodeType !== 1) return;
        var forced = alwaysRedact(root);
        /* a control is the app's, unless one of the couple's own words is
           nested inside it - then the control is walked like anything else */
        var hidesForced = false;
        try { hidesForced = !forced && !!(root.querySelector && root.querySelector(ALWAYS)); } catch (e) { }
        if (!forced && !hidesForced && CHROME_TAGS[root.tagName]) return;
        if (!forced && !hidesForced && kept(root)) return;
        if (root.classList && root.classList.contains('zk-rd')) return;

        var tag = root.tagName;

        if (tag === 'INPUT' || tag === 'TEXTAREA') {
            root.classList.add('zk-rd-field');
            try {
                if (tag === 'TEXTAREA' || root.type === 'text' || root.type === 'search' || root.type === 'email' || root.type === 'password' || root.type === 'url' || root.type === 'tel') {
                    root.readOnly = true;
                }
            } catch (e) { }
            return;
        }

        if (MEDIA_TAGS[tag]) {
            /* the plant is the one picture that is state, and it is kept above */
            root.classList.add('zk-rd-media');
            return;
        }

        try {
            if (root.hasAttribute && root.hasAttribute('style') && /background-image/i.test(root.getAttribute('style'))) {
                root.classList.add('zk-rd-media');
            }
        } catch (e) { }

        var kids = Array.prototype.slice.call(root.childNodes);
        for (var i = 0; i < kids.length; i++) {
            var n = kids[i];
            if (n.nodeType === 3) {
                if (n.nodeValue && n.nodeValue.trim()) redactTextNode(n);
            } else if (n.nodeType === 1) {
                redactTree(n);
            }
        }
    }

    /* ------------------------------------------------------------ the mode UI */

    var bar, frame, pill, nameEl, toastEl, toastTimer;

    function buildUI() {
        if (document.getElementById('zk-inspect-bar')) return;

        bar = document.createElement('div');
        bar.id = 'zk-inspect-bar';
        bar.setAttribute('role', 'status');
        bar.innerHTML =
            '<span class="zk-ib-eye">' +
                '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.4 1.3 12c1.4 2.6 5.2 7 10.7 7s9.3-4.4 10.7-7C21.3 9.4 17.5 5 12 5zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4zm0-1.9a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z" fill="currentColor"/></svg>' +
            '</span>' +
            '<span class="zk-ib-mode">INSPECT</span>' +
            '<span class="zk-ib-sep">·</span>' +
            '<span class="zk-ib-vault" id="zk-ib-vault"></span>' +
            '<span class="zk-ib-note">content hidden · read only</span>' +
            '<button type="button" id="zk-ib-exit">Back to Master HQ</button>';
        document.body.appendChild(bar);

        frame = document.createElement('div');
        frame.id = 'zk-inspect-frame';
        document.body.appendChild(frame);

        pill = document.createElement('div');
        pill.id = 'zk-inspect-pill';
        pill.innerHTML = '<span class="zk-ib-pill-dot"></span>Inspecting · their content is hidden';
        document.body.appendChild(pill);

        toastEl = document.createElement('div');
        toastEl.id = 'zk-inspect-toast';
        document.body.appendChild(toastEl);

        nameEl = document.getElementById('zk-ib-vault');
        setName();

        document.getElementById('zk-ib-exit').addEventListener('click', leave);
        document.documentElement.classList.add('zk-inspect');
        if (document.body) document.body.classList.add('zk-inspect');

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') leave();
        });
    }

    function setName() {
        if (!nameEl) return;
        var name = '';
        try {
            var n = document.getElementById('ui-n');
            if (n) name = (n.textContent || '').replace(/\s+/g, ' ').trim();
        } catch (e) { }
        nameEl.textContent = name ? (name + ' · ' + target) : target;
    }

    function toast(msg) {
        if (!toastEl) {
            if (!document.body) return;
            toastEl = document.createElement('div');
            toastEl.id = 'zk-inspect-toast';
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = msg;
        toastEl.classList.add('is-on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
    }

    function leave() {
        try {
            sessionStorage.removeItem(FLAG);
            sessionStorage.removeItem(TARGET);
        } catch (e) { }
        location.href = 'vault.html#hq';
    }

    /* ------------------------------------------------------- read-only room */

    function blockWrites() {
        var said = false;
        function refuse() {
            if (!said) { said = true; toast('Inspect mode is read-only · nothing was saved to their vault'); setTimeout(function () { said = false; }, 2500); }
        }

        function isRef(x) { return !!(x && typeof x.on === 'function' && typeof x.once === 'function'); }

        function wrapQuery(q) {
            return new Proxy(q, {
                get: function (t, k) {
                    if (k === 'ref') return function () { return wrapRef(t.ref()); };
                    var v = t[k];
                    if (typeof v !== 'function') return v;
                    return function () {
                        var out = v.apply(t, arguments);
                        if (isRef(out)) return wrapRef(out);
                        if (out && typeof out === 'object' && typeof out.on === 'function') return wrapQuery(out);
                        return out;
                    };
                }
            });
        }

        function wrapOnDisconnect(od) {
            var noop = function () { refuse(); return Promise.resolve(); };
            return {
                set: noop, update: noop, remove: noop, setWithPriority: noop, cancel: noop
            };
        }

        function wrapRef(r) {
            return new Proxy(r, {
                get: function (t, k) {
                    if (k === 'set' || k === 'update' || k === 'remove' || k === 'transaction' ||
                        k === 'setWithPriority' || k === 'setPriority') {
                        return function () { refuse(); return Promise.resolve({ committed: false }); };
                    }
                    if (k === 'push') {
                        return function (v) {
                            var child = t.push();
                            if (arguments.length) refuse();
                            return wrapRef(child);
                        };
                    }
                    if (k === 'onDisconnect') {
                        return function () { return wrapOnDisconnect(t.onDisconnect()); };
                    }
                    if (k === 'child') {
                        return function (c) { return wrapRef(t.child(c)); };
                    }
                    var v = t[k];
                    if (typeof v !== 'function') return v;
                    return function () {
                        var out = v.apply(t, arguments);
                        if (isRef(out)) return wrapRef(out);
                        if (out && typeof out === 'object' && typeof out.on === 'function') return wrapQuery(out);
                        return out;
                    };
                }
            });
        }

        function wrapDb(db) {
            return new Proxy(db, {
                get: function (t, k) {
                    if (k === 'ref') {
                        return function (p) { return wrapRef(t.ref(p)); };
                    }
                    if (k === 'refFromURL') {
                        return function (u) { return wrapRef(t.refFromURL(u)); };
                    }
                    var v = t[k];
                    if (typeof v !== 'function') return v;
                    return v.bind(t);
                }
            });
        }

        try {
            if (typeof firebase === 'undefined') return;
            var realDb = firebase.database;
            if (realDb && !realDb.__zkWrapped) {
                var patched = function () { return wrapDb(realDb.apply(firebase, arguments)); };
                patched.__zkWrapped = true;
                try {
                    Object.keys(realDb).forEach(function (k) { try { patched[k] = realDb[k]; } catch (e) { } });
                } catch (e) { }
                firebase.database = patched;
            }
            /* the page assigns window.firebaseData after this file has loaded, so
               the assignment itself is where the wrapper goes */
            var held = window.firebaseData || null;
            try {
                Object.defineProperty(window, 'firebaseData', {
                    configurable: true,
                    get: function () { return held; },
                    set: function (v) { held = v ? wrapDb(v) : v; }
                });
            } catch (e) { }
            if (held) held = wrapDb(held);

            /* uploads go to Storage, not the database, so they need the same door */
            var realStorage = firebase.storage;
            if (realStorage && !realStorage.__zkWrapped) {
                var storagePatched = function () {
                    var s = realStorage.apply(firebase, arguments);
                    return new Proxy(s, {
                        get: function (t, k) {
                            if (k === 'ref') {
                                return function () {
                                    var ref = t.ref.apply(t, arguments);
                                    return new Proxy(ref, {
                                        get: function (r, kk) {
                                            if (kk === 'put' || kk === 'putString' || kk === 'delete') {
                                                return function () { refuse(); return Promise.reject(new Error('Inspect mode is read-only')); };
                                            }
                                            var v = r[kk];
                                            return typeof v === 'function' ? v.bind(r) : v;
                                        }
                                    });
                                };
                            }
                            var v = t[k];
                            return typeof v === 'function' ? v.bind(t) : v;
                        }
                    });
                };
                storagePatched.__zkWrapped = true;
                firebase.storage = storagePatched;
            }
        } catch (e) { console.warn('inspect: could not make the room read-only', e && e.message); }
    }

    /* This phone must not keep a copy of their vault because the master opened
       it. offline.js reads this flag, and any copy already here is dropped. */
    function dropStoredCopy() {
        try {
            if (!window.indexedDB) return;
            var req = indexedDB.open('zekra-offline', 1);
            req.onupgradeneeded = function () {
                try { if (!req.result.objectStoreNames.contains('vaults')) req.result.createObjectStore('vaults', { keyPath: 'vaultId' }); } catch (e) { }
            };
            req.onsuccess = function () {
                var db = req.result;
                try {
                    var t = db.transaction('vaults', 'readwrite');
                    t.objectStore('vaults').delete(target);
                } catch (e) { }
            };
        } catch (e) { }
    }

    /* --------------------------------------------------------------- wiring */

    function pass() {
        try { redactTree(document.body); } catch (e) { console.warn('inspect: redaction pass stopped', e && e.message); }
        setName();
    }

    var pending = false;
    function schedulePass() {
        if (pending) return;
        pending = true;
        setTimeout(function () { pending = false; pass(); }, 180);
    }

    function start() {
        buildUI();
        dropStoredCopy();
        pass();

        /* The room paints from the vault after load and keeps painting as the
           plant, the chat and the gallery update. Every new node is covered. */
        try {
            var mo = new MutationObserver(function (records) {
                for (var i = 0; i < records.length; i++) {
                    var r = records[i];
                    if (r.type === 'childList' && r.addedNodes && r.addedNodes.length) {
                        schedulePass();
                        return;
                    }
                    if (r.type === 'characterData') { schedulePass(); return; }
                }
            });
            mo.observe(document.body, { childList: true, subtree: true, characterData: true });
        } catch (e) { }
    }

    /* The read-only part has to be in place before the page captures any of its
       own database references, so it runs now - this file is loaded ahead of
       the room's own scripts for exactly that reason. The visible part waits
       for the document. */
    blockWrites();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
