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
                // NFC TOKEN CHECK
                const urlParams = new URLSearchParams(window.location.search);
                const token = urlParams.get('t');
                if (token && typeof SanctuaryEngine !== 'undefined') {
                    try {
                        const authResult = await SanctuaryEngine.loginWithToken(token);
                        if (authResult.role === 'master') throw new Error("Admin tokens not allowed.");
                        // Strip token from URL
                        window.history.replaceState({}, document.title, window.location.pathname);
                        alert("Direct Access Granted 🔓");
                    } catch (e) { console.warn("Token login failed", e); }
                }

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
