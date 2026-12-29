/* ==========================================================================
   ATHR · one person, one name, one vault

   A name is the only thing a person types to open their vault, so the name is
   also the account: the sign-in address is derived from it. That makes the
   spelling of a name load-bearing, and it used to be load-bearing in a way
   nobody could see:

     - "Jana" and "jana " and "JANA" were the same address, but
     - "نور" and "نُور" (the same name with a diacritic) were two different
       addresses, so the same person could make two accounts and two vaults,
       and
     - "Jana" and "Jana W" were always two vaults, because nothing anywhere
       compared a typed name with the names already in the vaults.

   This file holds the three rules the whole site now shares:

     clean(name)    the name as a person meant it: NFC, no Arabic diacritics or
                    tatweel, single spaces, trimmed.
     address(name)  the sign-in address derived from the cleaned name. Two
                    spellings that clean to the same text are one account, so
                    the second one is refused at the door instead of becoming a
                    second vault.
     first(name)    the one name the room shows: the first word of the typed
                    name. The full name stays the identity that signs in.

   And one rule that is not about a name alone:

     planRoom(...)  which room an attempt belongs to, from the rooms a page can
                    already read. A room is chosen by the couple, not by how
                    they spelled their name the day they signed in: a second
                    spelling, or the same account trying again, joins the room
                    that exists instead of opening a second one.

   Nothing here reads the database. The invite page and the create page call
   these before they write, and the console uses the same comparison against
   the names it can read.
   ========================================================================== */
(function (root) {
    'use strict';

    /* Arabic marks that change how a name looks but not who it is: the vowel
       marks (tashkeel), the superscript alef, the Quranic marks, and tatweel
       (the letter-stretching dash people type to make a name look longer). */
    var MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
    /* The alef family and the two letters that Arabic typists interchange:
       أ إ آ ٱ are all alef; ى (alef maqsura) is written for ي at the end of a
       name all the time; ة and ه end the same names; ؤ and ئ are hamza seats. */
    var LETTERS = [[/[\u0623\u0625\u0622\u0671]/g, '\u0627'], [/[\u0649\u06CC]/g, '\u064A'], [/\u0629/g, '\u0647'], [/\u0624/g, '\u0648'], [/\u0626/g, '\u064A']];

    function clean(value) {
        var s = String(value == null ? '' : value);
        try { s = s.normalize('NFC'); } catch (e) { /* no normalize: leave it */ }
        s = s.replace(MARKS, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
        return s.replace(/\s+/g, ' ').trim();
    }

    /* What two names are compared on: letters and digits only, lowercased,
       with the interchangeable Arabic letters folded together. "Jana W" and
       "jana  w" are one key; "نُور" and "نور" are one key. */
    function key(value) {
        var s = clean(value).toLowerCase();
        /* "&" and the Arabic waw are the same joiner: "Nour & Adel" and
           "نور و عادل" put the same word between two names. Which one somebody
           typed says nothing about who they are. */
        s = s.replace(/&/g, '\u0648');
        for (var i = 0; i < LETTERS.length; i++) s = s.replace(LETTERS[i][0], LETTERS[i][1]);
        s = s.replace(/[^0-9a-z\u0621-\u064A]+/g, '');
        /* A doubled letter is one letter. People write "Mohammed" and "Mohamed",
           "نوور" and "نور", "Yassinn" and "Yasin" on different days, and every
           one of those is the same person typing their own name. */
        return s.replace(/(.)\1+/g, '$1');
    }

    /* The address a person's Firebase Auth account is made with. It has to be
       exactly the rule the sign-in page uses, or a partner joins a vault and
       cannot sign back in. Kept byte-identical to SanctuaryEngine.authEmailFor
       for every name that has no diacritics, which is every name already in
       the database. */
    function address(value) {
        var raw = clean(value);
        var slug = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!slug) {
            var hex = '';
            for (var i = 0; i < raw.length && hex.length < 16; i++) hex += raw.charCodeAt(i).toString(16);
            slug = 'u_' + (hex || 'user');
        }
        return slug.slice(0, 32) + '@zekra.app';
    }

    /* The name the room shows: the first name, not the first word.
       Arabic first names are often two words - عبد الرحمن, أبو بكر, ابن سينا,
       أم كلثوم, نور الدين - and cutting at the first space turned every one of
       them into عبد, أبو, ابن, أم, نور. A particle keeps the word after it; a
       name whose second word is الدين keeps it too. A hyphen is part of the
       name (Jean-Pierre, محمد-أمين) and is never a place to cut. */
    var PARTICLES = ['عبد', 'ابو', 'ابن', 'ام', 'بنت', 'بو'];
    function first(value) {
        var s = clean(value);
        if (!s) return '';
        var words = s.split(' ');
        var take = 1;
        var w0 = key(words[0].replace(/[.,;:!?]+$/, ''));
        for (var i = 0; i < PARTICLES.length; i++) {
            if (w0 === key(PARTICLES[i])) { take = 2; break; }
        }
        if (take === 1 && words.length > 1 && key(words[1].replace(/[.,;:!?]+$/, '')) === key('الدين')) take = 2;
        if (take > 1 && words.length < 2) take = 1;
        var out = words.slice(0, take).join(' ').replace(/[.,;:!?]+$/, '');
        return out.slice(0, 24);
    }

    function same(a, b) {
        var ka = key(a), kb = key(b);
        return !!ka && ka === kb;
    }

    /* Two names are the same person only when they are the same name. They are
       NOT the same person because the first word matches: Mohamed Ali and
       Mohamed Hassan are two men, and refusing the second one at the door is
       worse than the duplicate this was meant to stop. A name with a word
       added (Jana / Jana W) is not decided here either - the address decides,
       and two different spellings are two different addresses. */
    function near(a, b) {
        return same(a, b);
    }

    /* Given a typed name and the names already in use, which one (if any) it
       collides with, and how. `names` is a list of { name, vault } objects.
       Used by the console, which can read every vault's names; the invite page
       has no such list and relies on the address instead. */
    function conflict(value, names) {
        var list = names || [];
        for (var i = 0; i < list.length; i++) {
            var n = list[i] && list[i].name;
            if (!n) continue;
            if (same(value, n)) return { kind: 'same', name: n, vault: list[i].vault || '' };
        }
        for (var j = 0; j < list.length; j++) {
            var m = list[j] && list[j].name;
            if (!m) continue;
            if (near(value, m)) return { kind: 'near', name: m, vault: list[j].vault || '' };
        }
        return null;
    }

    /* ---- which room does an attempt belong to ----------------------------

       `rooms` is the `users` node as the calling page can read it:
       { folder: { settings: { dualAuth: { a_u, b_u }, partnerA, partnerB,
       partnerAFull, partnerBFull, ownerUid }, ... } }. A page that can read no
       rooms passes none, and gets "create" - it decides nothing it cannot see. */

    function roomNames(room) {
        var st = (room && room.settings) || {};
        var auth = st.dualAuth || {};
        var list = [auth.a_u, auth.b_u, st.partnerA, st.partnerB, st.partnerAFull, st.partnerBFull];
        var out = [];
        for (var i = 0; i < list.length; i++) {
            var v = list[i] == null ? '' : String(list[i]).trim();
            if (v && out.indexOf(v) === -1) out.push(v);
        }
        return out;
    }

    /* The first room, other than `skip`, that already holds this name. */
    function roomFor(value, rooms, skip) {
        var all = rooms || {};
        var skipKey = String(skip || '').toLowerCase();
        var wanted = key(value);
        if (!wanted) return null;
        var folders = Object.keys(all);
        for (var i = 0; i < folders.length; i++) {
            var folder = folders[i];
            if (String(folder).toLowerCase() === skipKey) continue;
            var names = roomNames(all[folder]);
            for (var j = 0; j < names.length; j++) {
                if (key(names[j]) === wanted) return { folder: folder, name: names[j] };
            }
        }
        return null;
    }

    /* The first room, other than `skip`, that this account already owns. */
    function ownerRoom(uid, rooms, skip) {
        var all = rooms || {};
        var skipKey = String(skip || '').toLowerCase();
        var wanted = String(uid == null ? '' : uid);
        if (!wanted) return null;
        var folders = Object.keys(all);
        for (var i = 0; i < folders.length; i++) {
            var folder = folders[i];
            if (String(folder).toLowerCase() === skipKey) continue;
            var st = (all[folder] && all[folder].settings) || {};
            if (st.ownerUid && String(st.ownerUid) === wanted) return { folder: folder };
        }
        return null;
    }

    /* What an attempt should do, given what the page can see.

       opts: { typedName, ownerUid, rooms, currentFolder }
       -> { action: 'join' | 'refuse' | 'create', folder, name, reason }

       'join'    the room being opened already holds this name (a partner
                 finishing their own join, or coming back to it)
       'refuse'  the name, or this account, already belongs to another room;
                 the page says which one instead of building a second
       'create'  nothing holds it: a new room is the right answer */
    function planRoom(opts) {
        var o = opts || {};
        var rooms = o.rooms || {};
        var current = String(o.currentFolder || '');
        var currentRoom = current ? rooms[current] : null;

        var byName = roomFor(o.typedName, rooms, current);
        if (byName) return { action: 'refuse', reason: 'name', folder: byName.folder, name: byName.name };

        if (currentRoom) {
            var mine = roomNames(currentRoom);
            var wanted = key(o.typedName);
            for (var i = 0; i < mine.length; i++) {
                if (wanted && key(mine[i]) === wanted) return { action: 'join', reason: 'this-room', folder: current, name: mine[i] };
            }
        }

        var byOwner = ownerRoom(o.ownerUid, rooms, current);
        if (byOwner) return { action: 'refuse', reason: 'owner', folder: byOwner.folder };

        return { action: 'create', reason: 'new', folder: current };
    }

    /* ---- the public index of taken names --------------------------------
       The create page is signed out, so it cannot read the rooms and cannot
       see that a name is already somebody's. What it can read is name_index:
       one row per taken name, keyed by SHA-256 of key(name), so two spellings
       of one name are one row and the name itself is never stored. */
    function indexHashes(names) {
        var list = [];
        for (var i = 0; i < names.length; i++) {
            var k = key(names[i]);
            if (k && list.indexOf(k) === -1) list.push(k);
        }
        var c = (typeof window !== 'undefined' && window.crypto) ? window.crypto : null;
        if (!c || !c.subtle || typeof TextEncoder === 'undefined') return Promise.resolve([]);
        return Promise.all(list.map(function (k) {
            return c.subtle.digest('SHA-256', new TextEncoder().encode(k)).then(function (buf) {
                return Array.prototype.map.call(new Uint8Array(buf), function (b) {
                    return ('0' + b.toString(16)).slice(-2);
                }).join('');
            });
        }));
    }

    var API = {
        clean: clean, key: key, address: address, first: first, same: same, near: near, conflict: conflict,
        roomNames: roomNames, roomFor: roomFor, ownerRoom: ownerRoom, planRoom: planRoom,
        indexHashes: indexHashes
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = API;
    if (root) root.AthrNames = API;
})(typeof window !== 'undefined' ? window : null);
