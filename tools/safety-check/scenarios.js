/* The proof. Each scenario is the room's own sequence - read, render, save -
   against an in-memory database, and each one checks the stored data itself,
   before and after. The save path is the shipped one: the diff function is
   lifted out of vault.html at run time, not retyped here. */
(function (window) {
    'use strict';

    var DEFAULTS = {
        n: '', w: 'Our Story', m: 'Welcome to our sanctuary...', s: '',
        title: '', artist: '', art: '', bg: '#FCE4EC', coins: 0, g: []
    };

    function fixture(id) {
        var o = {};
        o['users/' + id] = {
            u: id,
            uid: 'uid-' + id,
            created: 1700000000000,
            data: {
                n: id,
                w: 'The story they wrote themselves.',
                bg: '#FCE4EC',
                coins: 12,
                g: [
                    { url: 'https://res.cloudinary.com/athr/one.jpg', note: 'first day' },
                    { url: 'https://res.cloudinary.com/athr/two.jpg', note: 'the sea' }
                ],
                s: 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
                title: 'Our song',
                artist: 'The one we danced to'
            },
            settings: {
                partnerA: 'demo', partnerB: 'test',
                authEmails: { a: 'test@athr.app', b: 'other@athr.app' }
            }
        };
        return o;
    }

    function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

    function vaultOf(store, id) {
        return ((store || {}).users || {})[id] || null;
    }

    /* --- the room, as vault.html does it ------------------------------- */

    function openRoom(db, vaultId, state) {
        return new Promise(function (resolve) {
            db.ref('users/' + vaultId).on('value', function (snap) {
                var v = snap.val();
                if (!v || !v.data) {
                    window.__zkVaultLoaded = false;
                    resolve({ ok: false, empty: true });
                    return;
                }
                window.__zkVaultLoaded = true;
                Object.assign(state, v.data);
                window.__zkLastSent = clone(v.data);
                resolve({ ok: true });
            }, function (err) {
                window.__zkVaultLoaded = false;
                resolve({ ok: false, error: (err && err.code) || 'read-failed' });
            });
        });
    }

    function saveRoom(db, vaultId, state) {
        /* pushToCloud, in the order it runs: the gate, then the diff, then the
           one write. */
        if (!window.__zkVaultLoaded) return Promise.resolve({ skipped: 'not-read' });
        var payload = clone(state);
        var updates = window.__zkDiffPayload(window.__zkLastSent || {}, payload);
        if (!Object.keys(updates).length) return Promise.resolve({ skipped: 'nothing-changed', updates: updates });
        return db.ref('users/' + vaultId + '/data').update(updates).then(function () {
            window.__zkLastSent = payload;
            return { updates: updates };
        });
    }

    /* only the vaults themselves are compared: the audit trail is meant to
       grow, and it is shown beside the result instead */
    function sameVaults(a, b) { return JSON.stringify((a || {}).users) === JSON.stringify((b || {}).users); }

    /* what matters is not that the bytes are identical - a default written
       into a field the vault never had takes nothing away - but that no field
       which held something was changed or emptied */
    function nothingDestroyed(before, after, id) {
        var b = ((vaultOf(before, id) || {}).data) || {};
        var a = ((vaultOf(after, id) || {}).data) || {};
        return Object.keys(b).every(function (k) { return JSON.stringify(b[k]) === JSON.stringify(a[k]); });
    }

    function reset() {
        window.__zkLastSent = null;
        window.__zkVaultLoaded = false;
    }

    /* --- the scenarios -------------------------------------------------- */

    var list = [];

    function scenario(name, title, fn) { list.push({ name: name, title: title, run: fn }); }

    scenario('refused-read', 'A refused read writes nothing', async function () {
        var id = 'refused-read';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'denied');
        var before = clone(mock.store);
        var db = window.firebase.database();
        var state = Object.assign({}, DEFAULTS);
        var opened = await openRoom(db, id, state);
        var saved = await saveRoom(db, id, state);
        /* and the write the room would have made before this fix */
        await db.ref('users/' + id + '/data').update(clone(DEFAULTS));
        var after = clone(mock.store);
        var unchanged = sameVaults(before, after);
        return {
            vaultId: id,
            pass: opened.ok === false && saved.skipped === 'not-read' && unchanged,
            detail: 'read: ' + (opened.error || 'refused') + ' · save: ' + saved.skipped + ' · stored data unchanged: ' + unchanged,
            before: before, after: after
        };
    });

    scenario('empty-read', 'An empty read writes nothing', async function () {
        var id = 'empty-read';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'empty');
        var before = clone(mock.store);
        var db = window.firebase.database();
        var state = Object.assign({}, DEFAULTS);
        var opened = await openRoom(db, id, state);
        var saved = await saveRoom(db, id, state);
        await db.ref('users/' + id + '/data').update(clone(DEFAULTS));
        var after = clone(mock.store);
        var unchanged = sameVaults(before, after);
        return {
            vaultId: id,
            pass: opened.ok === false && saved.skipped === 'not-read' && unchanged,
            detail: 'read came back empty · save: ' + saved.skipped + ' · stored data unchanged: ' + unchanged,
            before: before, after: after
        };
    });

    scenario('defaults-over-gallery', 'A device holding defaults cannot write them', async function () {
        /* The incident itself: a device that never saw the gallery and the
           song saves its default room. */
        var id = 'defaults-over-gallery';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'ok');
        var before = clone(mock.store);
        var db = window.firebase.database();
        window.__zkLastSent = { n: id };          /* all this device ever read */
        window.__zkVaultLoaded = true;            /* and it believes it is loaded */
        var state = Object.assign({}, DEFAULTS, { n: id });
        var saved = await saveRoom(db, id, state);
        var after = clone(mock.store);
        var unchanged = nothingDestroyed(before, after, id);
        return {
            vaultId: id,
            pass: unchanged,
            detail: 'the save was attempted (' + Object.keys(saved.updates || {}).length + ' field(s)); every field that held something is untouched: ' + unchanged,
            before: before, after: after
        };
    });

    scenario('partner-newer', 'A newer value from the partner is kept', async function () {
        var id = 'partner-newer';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'ok');
        var before = clone(mock.store);
        var db = window.firebase.database();
        window.__zkLastSent = { n: id, g: [] };   /* this device read an empty gallery */
        window.__zkVaultLoaded = true;
        var state = Object.assign({}, DEFAULTS, { n: id, g: [] });
        var saved = await saveRoom(db, id, state);
        var after = clone(mock.store);
        var keptGallery = (((vaultOf(after, id) || {}).data || {}).g || []).length;
        return {
            vaultId: id,
            pass: keptGallery === 2,
            detail: 'the two photos the other device added are still there (' + keptGallery + ') · fields held: ' + Object.keys(saved.updates || {}).length,
            before: before, after: after
        };
    });

    scenario('normal-edit', 'A real edit still saves', async function () {
        var id = 'normal-edit';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'ok');
        var before = clone(mock.store);
        var db = window.firebase.database();
        var state = Object.assign({}, DEFAULTS);
        var opened = await openRoom(db, id, state);
        state.w = 'Tonight we rewrote the first line.';
        var saved = await saveRoom(db, id, state);
        var data = (vaultOf(mock.store, id) || {}).data || {};
        var ok = opened.ok && data.w === 'Tonight we rewrote the first line.' && data.g.length === 2 && data.s.indexOf('spotify') !== -1;
        return {
            vaultId: id,
            pass: ok,
            detail: 'fields written: ' + Object.keys(saved.updates || {}).join(', ') + ' · the story saved; the gallery (' + data.g.length + ') and the song were not touched',
            before: before, after: mock.store
        };
    });

    scenario('delete-last-photo', 'Deleting the last photo still works', async function () {
        var id = 'delete-last-photo';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'ok');
        var before = clone(mock.store);
        var db = window.firebase.database();
        var state = Object.assign({}, DEFAULTS);
        await openRoom(db, id, state);
        state.g = [];                              /* the couple deletes both photos */
        var saved = await saveRoom(db, id, state);
        var data = (vaultOf(mock.store, id) || {}).data || {};
        var ok = Array.isArray(data.g) && data.g.length === 0;
        return {
            vaultId: id,
            pass: ok,
            detail: 'the couple deleted both photos on purpose and the gallery is empty: ' + ok,
            before: before, after: mock.store
        };
    });

    scenario('whole-data-write', 'A whole data node is never written from the page', async function () {
        var id = 'whole-data-write';
        reset();
        var mock = window.ZKMock.create(fixture(id), 'ok');
        var before = clone(mock.store);
        var db = window.firebase.database();
        var state = Object.assign({}, DEFAULTS);
        await openRoom(db, id, state);
        await db.ref('users/' + id + '/data').set(clone(DEFAULTS));
        var after = clone(mock.store);
        var unchanged = sameVaults(before, after);
        return {
            vaultId: id,
            pass: unchanged,
            detail: 'users/…/data was written whole and refused · stored data unchanged: ' + unchanged,
            before: before, after: after
        };
    });

    scenario('vault-creation', 'A new vault can still be created', async function () {
        var id = 'brand-new';
        reset();
        /* a name that does not exist is refused by the rules, not empty; the
           write itself is allowed for the account that is creating it */
        var mock = window.ZKMock.create({}, 'denied-read');
        var db = window.firebase.database();
        var created = false;
        try {
            await db.ref('users/' + id).set({
                u: id, uid: 'uid-new', created: Date.now(),
                data: { n: id, w: 'Our story starts here.', bg: '#FCE4EC', coins: 0 },
                settings: { partnerA: 'demo', partnerB: 'test' }
            });
            created = !!(vaultOf(mock.store, id) && vaultOf(mock.store, id).data);
        } catch (e) { created = false; }
        return {
            vaultId: id,
            pass: created,
            detail: 'the one whole-node write the room ever makes still goes through: ' + created,
            before: {}, after: mock.store
        };
    });

    window.ZKScenarios = {
        defaults: DEFAULTS,
        fixture: fixture,
        extractDiff: function (html) {
            var marker = 'window.__zkDiffPayload = function';
            var start = html.indexOf(marker);
            if (start === -1) throw new Error('__zkDiffPayload not found in vault.html');
            var i = html.indexOf('{', start);
            var depth = 0, quote = null;
            for (var j = i; j < html.length; j++) {
                var c = html[j];
                if (quote) {
                    if (c === '\\') { j++; continue; }
                    if (c === quote) quote = null;
                    continue;
                }
                if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
                if (c === '{') depth++;
                else if (c === '}') { depth--; if (depth === 0) return html.slice(start, j + 1); }
            }
            throw new Error('__zkDiffPayload is not a closed function');
        },
        all: function () { return list.map(function (s) { return { name: s.name, title: s.title }; }); },
        run: async function (name) {
            var found = list.filter(function (s) { return s.name === name; })[0];
            if (!found) throw new Error('no scenario ' + name);
            var out = await found.run();
            out.name = found.name;
            out.title = found.title;
            return out;
        }
    };
})(typeof window !== 'undefined' ? window : globalThis);
