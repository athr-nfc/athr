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
        for (var i = 0; i < LETTERS.length; i++) s = s.replace(LETTERS[i][0], LETTERS[i][1]);
        return s.replace(/[^0-9a-z\u0621-\u064A]+/g, '');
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

    var API = { clean: clean, key: key, address: address, first: first, same: same, near: near, conflict: conflict };
    if (typeof module !== 'undefined' && module.exports) module.exports = API;
    if (root) root.AthrNames = API;
})(typeof window !== 'undefined' ? window : null);
