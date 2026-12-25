/* A Realtime Database stand-in, just enough of the v8 API for the safety gate
   to be exercised: refs, on/off, set, update, remove, push, and the three
   things a real database can answer with - the data, nothing, or a refusal.
   It is a test double, not a database: it lives in memory and never touches
   the network or the real project. */
(function (window) {
    'use strict';

    function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

    function pathParts(p) { return String(p || '').split('/').filter(Boolean); }

    function getAt(store, parts) {
        var cur = store;
        for (var i = 0; i < parts.length; i++) {
            if (cur === null || typeof cur !== 'object') return null;
            if (!Object.prototype.hasOwnProperty.call(cur, parts[i])) return null;
            cur = cur[parts[i]];
        }
        return cur === undefined ? null : cur;
    }

    function setAt(store, parts, value) {
        if (!parts.length) {
            Object.keys(store).forEach(function (k) { delete store[k]; });
            Object.assign(store, clone(value) || {});
            return;
        }
        var cur = store;
        for (var i = 0; i < parts.length - 1; i++) {
            if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
            cur = cur[parts[i]];
        }
        if (value === null || value === undefined) delete cur[parts[parts.length - 1]];
        else cur[parts[parts.length - 1]] = clone(value);
    }

    function updateAt(store, parts, values) {
        Object.keys(values || {}).forEach(function (k) {
            setAt(store, parts.concat(pathParts(k)), values[k]);
        });
    }

    var DB_URL = 'https://mock-zekra.example.firebaseio.com';

    function Mock() {
        this.store = {};
        this.mode = 'ok';           // ok | denied | empty
        this.writes = [];           // every write the mock accepted
        this.attempts = [];         // every write that reached it, accepted or not
        this.listeners = [];
    }

    Mock.prototype.snapshot = function (value) {
        return {
            val: function () { return clone(value); },
            exists: function () { return value !== null && value !== undefined; }
        };
    };

    Mock.prototype.emit = function () {
        var self = this;
        this.listeners.slice().forEach(function (l) {
            var v = getAt(self.store, l.parts);
            try { l.cb(self.snapshot(v)); } catch (e) { console.error(e); }
        });
    };

    Mock.prototype.ref = function (path) { return new Reference(this, path); };

    function Reference(mock, path) {
        this._mock = mock;
        this._path = pathParts(path).join('/');
        this.key = pathParts(path).pop() || null;
    }

    Reference.prototype.toString = function () {
        return DB_URL + '/' + this._path;
    };

    Reference.prototype.child = function (sub) {
        return new Reference(this._mock, this._path + '/' + sub);
    };

    Reference.prototype.on = function (event, cb, eb) {
        var mock = this._mock;
        if (event !== 'value') return cb;
        if (mock.mode === 'denied' || mock.mode === 'denied-read') {
            setTimeout(function () { if (eb) eb({ code: 'PERMISSION_DENIED', message: 'Permission denied' }); }, 0);
            return cb;
        }
        var listener = { parts: pathParts(this._path), cb: cb };
        mock.listeners.push(listener);
        var value = mock.mode === 'empty' ? null : getAt(mock.store, pathParts(this._path));
        setTimeout(function () { cb(mock.snapshot(value)); }, 0);
        return cb;
    };

    Reference.prototype.off = function () { };

    Reference.prototype.once = function () {
        var mock = this._mock;
        var value = mock.mode === 'empty' ? null : getAt(mock.store, pathParts(this._path));
        return Promise.resolve(mock.snapshot(value));
    };

    Reference.prototype.set = function (value) {
        var mock = this._mock;
        var parts = pathParts(this._path);
        mock.attempts.push({ kind: 'set', path: this._path, value: clone(value) });
        if (mock.mode === 'denied') return Promise.reject({ code: 'PERMISSION_DENIED' });
        setAt(mock.store, parts, value);
        mock.writes.push({ kind: 'set', path: this._path, value: clone(value) });
        mock.emit();
        return Promise.resolve();
    };

    Reference.prototype.update = function (values) {
        var mock = this._mock;
        var parts = pathParts(this._path);
        mock.attempts.push({ kind: 'update', path: this._path, value: clone(values) });
        if (mock.mode === 'denied') return Promise.reject({ code: 'PERMISSION_DENIED' });
        updateAt(mock.store, parts, values);
        mock.writes.push({ kind: 'update', path: this._path, value: clone(values) });
        mock.emit();
        return Promise.resolve();
    };

    Reference.prototype.remove = function () {
        var mock = this._mock;
        mock.attempts.push({ kind: 'remove', path: this._path });
        if (mock.mode === 'denied') return Promise.reject({ code: 'PERMISSION_DENIED' });
        setAt(mock.store, pathParts(this._path), null);
        mock.writes.push({ kind: 'remove', path: this._path });
        mock.emit();
        return Promise.resolve();
    };

    Reference.prototype.transaction = function (fn) {
        var mock = this._mock;
        var parts = pathParts(this._path);
        var next = fn(getAt(mock.store, parts));
        setAt(mock.store, parts, next);
        return Promise.resolve({ committed: true, snapshot: mock.snapshot(next) });
    };

    Reference.prototype.push = function (value) {
        var key = 'k' + Math.random().toString(36).slice(2, 10);
        var child = this.child(key);
        if (value !== undefined) child.set(value);
        return child;
    };

    /* One firebase object for the life of the page, as the real SDK has: a
       scenario swaps the store underneath it rather than replacing the SDK,
       so anything that captured a reference keeps working. */
    var current = null;
    var firebaseObject = null;

    function install() {
        if (firebaseObject) return firebaseObject;
        var database = function () {
            return { ref: function (p) { return new Reference(current, p); } };
        };
        database.Reference = Reference;
        firebaseObject = {
            database: database,
            auth: function () { return { currentUser: { email: 'test@athr.app', uid: 'test-uid' } }; }
        };
        window.firebase = firebaseObject;
        return firebaseObject;
    }

    window.ZKMock = {
        create: function (store, mode) {
            var m = new Mock();
            /* the fixtures are written as "users/<id>" keys; the mock keeps a
               real tree, like the database does */
            var raw = clone(store) || {}, tree = {};
            Object.keys(raw).forEach(function (k) { setAt(tree, pathParts(k), raw[k]); });
            m.store = tree;
            m.mode = mode || 'ok';
            current = m;
            install();
            window.__mock = m;
            return m;
        },
        current: function () { return current; },
        Reference: Reference
    };
})(typeof window !== 'undefined' ? window : globalThis);
