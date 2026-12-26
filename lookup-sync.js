/* ==========================================================================
   ATHAR · who owns a name in the sign-in index

   `admin_recovery/partner_lookup` is the map that turns a typed name into the
   room it opens. `SanctuaryEngine.syncAllVaultsToLookup()` rebuilds it from
   every room each time the master opens the console, and it used to write each
   name key unconditionally: with two rooms claiming one name, whichever room
   came last in the walk won. Firebase hands keys back sorted, so the winner
   was decided by the alphabet.

   That is how a real couple's name came to open an empty room: "Youssef" is
   the A name of Radwan (7 devices, a gallery, a story) and the B name of
   janjona (no devices, no data), `Radwan` sorts before `janjona`, so janjona
   took the key on every sync. Repointing the row by hand would have been
   undone the next time the console opened.

   This planner is the rule instead of the alphabet, and it only ever *keeps*
   a claim; it never moves one:

   - a name nobody claims is written;
   - a name already claimed by the same room is refreshed;
   - a name claimed by a room that no longer exists is free again;
   - a name claimed by another room that still exists is left exactly as it is,
     and reported, because moving a name from one room to another is a decision
     for a person - it changes which room somebody's password opens.

   Pure: no database, no DOM. Tested in tools/lookup-sync.test.mjs.
   ========================================================================== */
(function (root, factory) {
    var api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
        return;
    }
    root.ZKLookupSync = api;
})(typeof window !== 'undefined' ? window : this, function () {
    'use strict';

    function str(v) { return v == null ? '' : String(v); }

    /* The same key the sign-in page builds: normalise, then encode. */
    function keyOf(name) {
        var s = str(name).trim();
        if (!s) return '';
        if (/%[0-9A-Fa-f]{2}/.test(s)) {
            try { var dec = decodeURIComponent(s); if (dec) s = dec; } catch (e) { /* not an encoding */ }
        }
        try { s = s.normalize('NFC'); } catch (e) { /* no normalize: leave it */ }
        try {
            return encodeURIComponent(s.toLowerCase())
                .replace(/\./g, '%2E')
                .replace(/\$/g, '%24')
                .replace(/\[/g, '%5B')
                .replace(/\]/g, '%5D')
                .replace(/#/g, '%23')
                .replace(/\//g, '%2F');
        } catch (e) {
            return s.toLowerCase();
        }
    }

    /* One name, however it is written.

       The same person writes their name with a damma on Monday and without it
       on Tuesday, doubles a letter by accident, or writes the alef with a
       hamza one day and plain the next. Two spellings that pass this test are
       one name: the room is found, not made again.

       This is the comparison, never the display: the spelling a person typed
       is theirs and is never corrected in the room. */
    function normName(v) {
        var s = str(v);
        if (!s) return '';
        try { s = s.normalize('NFKD'); } catch (e) { /* no normalize: leave it */ }
        /* tashkeel and the Quranic marks: they change the look, not the name */
        s = s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
        /* alef with hamza, with madda, with wasla -> plain alef */
        s = s.replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627');
        /* alef maqsura -> ya, ta marbuta -> ha */
        s = s.replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647');
        s = s.toLowerCase();
        /* '&' and 'و' are the same joiner between two names */
        s = s.replace(/\s*&\s*/g, ' \u0648 ');
        /* everything that is not a letter or a digit becomes a single space */
        try { s = s.replace(/[^\p{L}\p{N}]+/gu, ' '); }
        catch (e) { s = s.replace(/[^0-9a-z\u0600-\u06FF]+/g, ' '); }
        s = s.trim().replace(/\s+/g, ' ');
        /* a doubled letter is a typo, not a second person: Yassinn = Yasin */
        s = s.replace(/(.)\1+/g, '$1');
        return s;
    }

    function sameName(a, b) {
        var x = normName(a), y = normName(b);
        return !!x && x === y;
    }

    function devicesOf(room) {
        try { return Object.keys((room && room.sessions) || {}).length; } catch (e) { return 0; }
    }

    /* Every name a room claims, in the shape the index stores. */
    function claimsOf(folder, room) {
        var settings = (room && room.settings) || {};
        var identity = (room && room.identity) || {};
        var data = (room && room.data) || {};
        var auth = settings.dualAuth || {};
        var a = str(identity.parentA || auth.a_u || data.parentA_name || '').trim();
        var b = str(identity.parentB || auth.b_u || data.parentB_name || '').trim();
        var out = [];
        if (a) out.push({ key: keyOf(a), folder: folder, side: 'A', name: a, aname: str(auth.a_u || a) });
        if (b) out.push({ key: keyOf(b), folder: folder, side: 'B', name: b, aname: str(auth.b_u || b) });
        /* the folder name is a name too: an older build filed rows under it */
        if (folder) out.push({ key: keyOf(folder), folder: folder, side: 'A', name: folder, aname: str(auth.a_u || a) });
        return out.filter(function (c) { return !!c.key; });
    }

    /* rooms: the `users` node. existing: the `partner_lookup` node as it is. */
    function plan(users, existing) {
        users = users || {};
        existing = existing || {};
        var write = {};
        var conflicts = [];
        var order = Object.keys(users).sort();

        /* the folded name -> the room that claimed it in this pass */
        var folded = {};

        order.forEach(function (folder) {
            var room = users[folder];
            if (!room || folder === 'master') return;
            claimsOf(folder, room).forEach(function (c) {
                if (write[c.key]) {
                    var held = write[c.key];
                    if (held.folder !== c.folder) {
                        conflicts.push({
                            kind: 'same-sync',
                            key: c.key,
                            name: c.name,
                            kept: held.folder,
                            rooms: [held.folder, c.folder],
                            devices: [devicesOf(users[held.folder]), devicesOf(users[folder])]
                        });
                    }
                    return;
                }
                var row = existing[c.key];
                if (row && row.folder && row.folder !== c.folder && users[row.folder]) {
                    /* another living room owns this name: keep it, and say so */
                    conflicts.push({
                        kind: 'cross-room',
                        key: c.key,
                        name: c.name,
                        kept: str(row.folder),
                        rooms: [str(row.folder), c.folder],
                        devices: [devicesOf(users[row.folder]), devicesOf(users[folder])]
                    });
                    return;
                }
                /* free, ours, or claimed by a room that is gone */
                write[c.key] = c;
                /* Two rooms whose partner names fold to the same name are one
                   couple in two houses - the fault this module exists for. The
                   write above stands, and the split is reported so a person can
                   decide which room is theirs; the alphabet never decides it. */
                var fold = normName(c.name);
                if (fold) {
                    var other = folded[fold];
                    if (!other) folded[fold] = { folder: folder, name: c.name };
                    else if (other.folder !== folder) {
                        conflicts.push({
                            kind: 'same-name',
                            key: c.key,
                            name: c.name,
                            kept: other.folder,
                            rooms: [other.folder, folder],
                            devices: [devicesOf(users[other.folder]), devicesOf(users[folder])]
                        });
                    }
                }
            });
        });

        return { write: write, conflicts: conflicts };
    }

    /* One line per conflict, for the console log and the repair history. */
    function describe(c) {
        var parts = (c.rooms || []).map(function (folder, i) {
            var n = (c.devices || [])[i];
            return folder + ' (' + (n === undefined ? '?' : n + (n === 1 ? ' device' : ' devices')) + ')';
        });
        return c.key + ': kept ' + c.kept + ' - ' + parts.join(' vs ');
    }

    /* Does this index row belong to somebody else's room? The one question the
       console, the sign-in page and the invitation all ask before a name is
       written, so the three cannot drift apart: a row that points at this room,
       or at nothing, is not in the way. */
    function nameHeld(row, myFolder) {
        if (!row || !row.folder) return '';
        if (String(row.folder).toLowerCase() === String(myFolder || '').toLowerCase()) return '';
        return String(row.folder);
    }

    return { plan: plan, keyOf: keyOf, describe: describe, claimsOf: claimsOf, nameHeld: nameHeld, normName: normName, sameName: sameName };
});
