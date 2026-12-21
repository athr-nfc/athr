// Navigation Active State Handler (no-op when bottom nav is removed)
            function updateNavActive(navType) {
                const links = document.querySelectorAll('.nav-link');
                if (!links || !links.length) return;
                links.forEach(l => l.classList.remove('active'));
                const mapping = {
                    'home': 0, 'missions': 1, 'studio': 2, 'notes': 3, 'shop': 4
                };
                if (mapping[navType] !== undefined && links[mapping[navType]]) {
                    links[mapping[navType]].classList.add('active');
                }
            }

            // Hook into existing overlay functions to update Nav state
            window.addEventListener('load', async () => {
                /* A card link is handled on the sign-in page and only there.
                   The card names the vault and the person on it, the sign-in page
                   fills the name in, and the password opens the vault. Nothing
                   on this page grants a session from a token: that is what the
                   old "Direct Access Granted" path did, and it cannot work now
                   that the customer list is master-only, nor should it. */

                // AUTO-OPEN MASTER HQ IF REDIRECTED FROM PORTAL
                if (window.location.hash === '#hq') {
                    if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.isMaster()) {
                        const masterHQ = document.getElementById('master-hq-admin');
                        if (masterHQ) {
                            gs('master-hq-admin', 'display', 'flex');
                            if (window.initMasterHQValues) window.initMasterHQValues();
                        }
                    } else {
                        // Not the master yet. Offer the sign-in here rather than kicking
                        // them out of the page: the HQ still does not open until a master
                        // Firebase Auth session exists.
                        if (window.offerMasterEntry) window.offerMasterEntry('hash');
                    }
                }

                if (window.openMissions) {
                    const _origOpenMissions = window.openMissions;
                    window.openMissions = function () {
                        _origOpenMissions();
                        updateNavActive('missions');
                    };
                }

                if (window.openNotes) {
                    const _origOpenNotes = window.openNotes;
                    window.openNotes = function () {
                        _origOpenNotes();
                        updateNavActive('notes');
                    };
                }

                if (window.toggleShop) {
                    const _origToggleShop = window.toggleShop;
                    window.toggleShop = function (show) {
                        _origToggleShop(show);
                        if (show) updateNavActive('shop');
                        else updateNavActive('home');
                    };
                }

                if (window.closeAllOverlays) {
                    const _origCloseAll = window.closeAllOverlays;
                    window.closeAllOverlays = function () {
                        _origCloseAll();
                        updateNavActive('home');
                    };
                }
            });
