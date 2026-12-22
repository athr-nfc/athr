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
    /* vault.html defines the search before this file runs, but the console can
       also be mounted late; try again briefly so the order never matters */
    setTimeout(installSearchNote, 800);
    setTimeout(installSearchNote, 2500);
})();
