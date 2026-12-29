/* ==========================================================================
   ATHAR · the console's own script

   master-hq.html is fetched and mounted with innerHTML, so a <script> inside
   it never runs: only its markup arrives. Anything that has to execute for a
   master lives here, and vault.html loads this file from the one place that
   only a master reaches.

   Nothing here touches the room. Every rule is scoped to the console's own
   elements, and every function is wrapped rather than replaced.
   ========================================================================== */
(function () {
    'use strict';

    /* ---- the vault search says what is actually happening --------------
       With no rows on the page yet, the search note said "No vault matches
       that." while the list was still loading - the sentence a person reads as
       "my vault is gone". Until there are rows to search, it says it is
       loading; it only claims a miss once the list is really there. */
    function installSearchNote() {
        var live = window.filterVaultTree;
        if (typeof live !== 'function' || live.__zkSearchNote) return;

        var wrapped = function (q) {
            var term = String(q || '').trim();
            var rows = document.querySelectorAll('#users-tree-container [data-vault-row]');
            if (term && !rows.length) {
                var note = document.getElementById('vault-search-note');
                if (note) note.textContent = 'Still loading the list...';
                return 0;
            }
            return live.apply(this, arguments);
        };
        wrapped.__zkSearchNote = true;
        window.filterVaultTree = wrapped;
    }

    installSearchNote();

    /* ---- the partner password box does not rename anybody --------------
       The panel's two boxes said "Update Partner A Auth" and answered
       "synced". What they actually wrote was dualAuth.a_u - the name the
       sign-in turns into the account's address - and a verifier. The address
       list, the routing row and the Auth account were left where they were,
       so a name typed here became a name that cannot sign in: the partner was
       locked out, the panel said it worked, and the room kept showing the old
       name on its cover, so the couple saw nothing until that partner opened
       a new device.

       A partner's way in is not something a password box may take away, so
       this replaces the partner branches and leaves the master one alone:
         - a name that differs from the one the room holds is refused, in
           words, with no write at all;
         - a matching name saves the room's own password check (a_pv) and
           clears the legacy plaintext (a_p), which is all it ever really did;
         - the panel shows the name as read-only and the button says what it
           saves, so nobody types a rename into it in the first place.

       Kept here rather than in vault.html so it can ship on its own: this
       file is fetched for a master and never served from the offline copy. */
    function partnerBoxes() {
        var live = window.updateAdminCreds;
        if (typeof live !== 'function' || live.__zkPartnerGuard) return false;

        var wrapped = async function (userKey) {
            if (userKey !== 'parenta' && userKey !== 'parentb') return live.apply(this, arguments);

            var sideKey = userKey === 'parenta' ? 'a_u' : 'b_u';
            var pvKey = userKey === 'parenta' ? 'a_pv' : 'b_pv';
            var pKey = userKey === 'parenta' ? 'a_p' : 'b_p';
            var sideWord = userKey === 'parenta' ? 'Partner A' : 'Partner B';

            var nameEl = document.getElementById('admin-' + userKey + '-user');
            var passEl = document.getElementById('admin-' + userKey + '-pass');
            var targetEl = document.getElementById('sup-target-display');
            var folder = targetEl ? String(targetEl.innerText || targetEl.textContent || '').trim() : '';
            /* not mounted, or no room picked: fall back to the console's own
               path rather than silently doing nothing */
            if (!nameEl || !passEl || !folder) return live.apply(this, arguments);

            var typed = String(nameEl.value || '').trim();
            var pass = String(passEl.value || '').trim();
            if (!typed || !pass) { alert('Please enter both the name and the password.'); return; }

            var db = window.firebaseData || (window.firebase && firebase.database());
            if (!db) { alert('The database is not connected. Reload the console.'); return; }

            var current = '';
            try {
                var snap = await db.ref('users/' + folder + '/settings/dualAuth/' + sideKey).once('value');
                current = String(snap.val() || '');
            } catch (e) { current = ''; }

            var clean = (window.AthrNames && typeof AthrNames.clean === 'function')
                ? function (v) { return AthrNames.clean(v).toLowerCase(); }
                : function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };

            if (clean(typed) !== clean(current)) {
                alert(sideWord + "'s sign-in name cannot be changed here.\n\n"
                    + "The name is what the sign-in turns into the account's address, and the routing row, the room's address list and an account for the new address all have to move with it. "
                    + "Changing the name here on its own is what locks a partner out.\n\n"
                    + "Leave the name exactly as it is to save the room's password check, or let them change their own name from their side of the room.");
                return;
            }

            if (!window.SanctuaryEngine || typeof SanctuaryEngine.hashSecret !== 'function') {
                alert('The page is not fully loaded. Reload the console and try again.');
                return;
            }
            var pv = await SanctuaryEngine.hashSecret(pass);
            if (!pv) { alert('This browser cannot store a password verifier. Open the site over https and try again.'); return; }

            var patch = {};
            patch[pvKey] = pv;
            patch[pKey] = null;
            try {
                await db.ref('users/' + folder + '/settings/dualAuth').update(patch);
            } catch (e) {
                alert('Not saved: ' + ((e && e.message) || 'the server refused it'));
                return;
            }
            passEl.value = '';
            alert('Saved for ' + (current || sideWord) + '.\n\n'
                + "The room's own password check is updated. This does not change the password they sign in with - only they can change that, from Account & security on their own side.");
        };

        wrapped.__zkPartnerGuard = true;
        window.updateAdminCreds = wrapped;
        return true;
    }

    function labelPartnerBoxes() {
        ['parenta', 'parentb'].forEach(function (k) {
            var el = document.getElementById('admin-' + k + '-user');
            if (!el || el.__zkNameLocked) return;
            el.readOnly = true;
            el.setAttribute('aria-readonly', 'true');
            el.style.opacity = '.7';
            el.__zkNameLocked = true;
            var note = document.createElement('p');
            note.className = 'text-[10px] font-bold leading-relaxed';
            note.style.cssText = 'margin:-4px 0 10px;color:rgba(255,255,255,.45)';
            note.textContent = 'The sign-in name cannot be changed here. This saves the room\'s password check only; the password they sign in with is changed by them, on their own side.';
            if (el.parentNode) el.parentNode.insertBefore(note, el.nextSibling);
        });
        ['parenta', 'parentb'].forEach(function (k) {
            var btn = document.querySelector('button[onclick*="updateAdminCreds(\'' + k + '\')"]');
            if (!btn || btn.__zkRelabeled) return;
            btn.textContent = 'Save the password check';
            btn.__zkRelabeled = true;
        });
    }

    function installPartnerGuard() {
        partnerBoxes();
        labelPartnerBoxes();
    }

    installPartnerGuard();
    /* the console is mounted late (master-hq.html is fetched), so try again
       briefly; every part of this is idempotent */
    setTimeout(installPartnerGuard, 800);
    setTimeout(installPartnerGuard, 2500);
    setTimeout(installPartnerGuard, 6000);

    /* vault.html defines the search before this file runs, but the console can
       also be mounted late; try again briefly so the order never matters */
    setTimeout(installSearchNote, 800);
    setTimeout(installSearchNote, 2500);
})();
