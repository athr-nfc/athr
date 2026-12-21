/**
             * MASTER HQ: GLOBAL USER MANAGEMENT (V2.0) 🔐
             * Syncing changes to Firebase Spark Realtime vaultState
             */
            window.saveAssets = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const updates = {};
                updates[`users/${superAdminTarget}/data/bg`] = document.getElementById('m-bg-url').value;
                updates[`users/${superAdminTarget}/data/bud`] = document.getElementById('m-buddy-url').value;
                updates[`users/${superAdminTarget}/data/a`] = document.getElementById('m-spotify-url').value;
                updates[`users/${superAdminTarget}/data/at`] = document.getElementById('m-song-title').value;
                updates[`users/${superAdminTarget}/data/aa`] = document.getElementById('m-song-artist').value;
                try {
                    await window.firebaseData.ref().update(updates);
                    alert("Remote Digital Assets Synced! ✨🖼️");
                } catch (e) { alert(e.message); }
            };

            window.saveIdentity = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const updates = {};
                updates[`users/${superAdminTarget}/data/n`] = document.getElementById('m-global-name').value;
                updates[`users/${superAdminTarget}/data/ig`] = document.getElementById('m-ig').value;
                updates[`users/${superAdminTarget}/data/tk`] = document.getElementById('m-tk').value;
                updates[`users/${superAdminTarget}/data/sp`] = document.getElementById('m-sp').value;
                try {
                    await window.firebaseData.ref().update(updates);
                    alert("Remote Site Identity synced! 🔗");
                } catch (e) { alert(e.message); }
            };

            async function updateAdminCreds(userKey) {
                // Master has two UI blocks: System Console "Master Root Credentials"
                // and Admin "Master Key Config" (admin-master-user-cfg / -pass-cfg).
                // Prefer the config block when it has values, otherwise fall back
                // to the root-credentials block so both "Update" buttons work.
                let userInp = null, passInp = null;
                if (userKey === 'master') {
                    const cfgUser = document.getElementById('admin-master-user-cfg');
                    const cfgPass = document.getElementById('admin-master-pass-cfg');
                    userInp = (cfgUser && cfgUser.value.trim()) ? cfgUser : document.getElementById('admin-master-user');
                    passInp = (cfgPass && cfgPass.value.trim()) ? cfgPass : document.getElementById('admin-master-pass');
                } else {
                    userInp = document.getElementById(`admin-${userKey}-user`);
                    passInp = document.getElementById(`admin-${userKey}-pass`);
                }

                if (!userInp || !passInp || !userInp.value.trim() || !passInp.value.trim()) {
                    alert("Please enter both username and password.");
                    return;
                }

                const username = userInp.value.trim().toLowerCase();
                const password = passInp.value.trim();
                const pvA = (userKey === 'parenta' || userKey === 'parentb') ? await SanctuaryEngine.hashSecret(password) : null;

                try {
                    if (userKey === 'master') {
                        // FIX: Use Firebase Auth updatePassword for the admin user
                        if (!confirm("CRITICAL: You are about to change the Master Dashboard password. Proceed?")) return;
                        const currentUser = firebase.auth().currentUser;
                        if (currentUser) {
                            await currentUser.updatePassword(password);
                            // Only the identity is written. The password lives in Firebase Auth,
                            // and the legacy plaintext field is cleared if it is still there.
                            await window.firebaseData.ref('admin_config/master').update({ u: username, p: null });
                            alert("Master password updated successfully via Firebase Auth!");
                        } else {
                            // No Auth session means no password change. Writing the password
                            // into the database instead is what this pass is undoing.
                            alert("Sign in with Firebase Auth before changing the master password.");
                        }
                    } else if (userKey === 'parenta') {
                        if (!superAdminTarget) return alert("Error: No remote user selected.");
                        // A verifier is the only thing stored now, so if this browser cannot
                        // make one, say so instead of saving nothing.
                        if (!pvA) return alert("This browser cannot store a password verifier. Open the site over https and try again.");
                        await window.firebaseData.ref(`users/${superAdminTarget}/settings/dualAuth`).update({
                            a_u: username,
                            a_pv: pvA,
                            a_p: null
                        });
                        alert(`Partner A Auth synced for ${superAdminTarget}!`);
                    } else if (userKey === 'parentb') {
                        if (!superAdminTarget) return alert("Error: No remote user selected.");
                        // A verifier is the only thing stored now, so if this browser cannot
                        // make one, say so instead of saving nothing.
                        if (!pvA) return alert("This browser cannot store a password verifier. Open the site over https and try again.");
                        await window.firebaseData.ref(`users/${superAdminTarget}/settings/dualAuth`).update({
                            b_u: username,
                            b_pv: pvA,
                            b_p: null
                        });
                        alert(`Partner B Auth synced for ${superAdminTarget}!`);
                    }
                } catch (err) {
                    console.error("Admin Creds Error:", err);
                    alert("Operation failed: " + err.message);
                }
            }

            // SUPER ADMIN CONTROL MODE 👑
            let superAdminTarget = null;

            /* The two Danger Zone buttons that had no function behind them.

               wipeVault was called by the page and defined nowhere, so the
               button threw and did nothing. It does what its label says now:
               the gallery and the memory cards built from it, and nothing
               else - no letters, no moments, no check-ins.

               resetNoteData is the separate one he asked for: the room's own
               writing, cleared so he can start it from scratch. It touches
               notes only, and it asks first. */
            window.wipeVault = async function () {
                if (!superAdminTarget) return alert('Pick a vault first.');
                const label = superAdminTarget;
                if (!confirm('Wipe the gallery and its memory cards for ' + label + '?\n\nLetters, moments and daily check-ins stay.')) return;
                const db = window.firebaseData;
                if (!db) return alert('Not connected.');
                const results = await Promise.allSettled([
                    db.ref(`users/${label}/data/g`).remove(),
                    db.ref(`users/${label}/gallery`).remove(),
                    db.ref(`cards/${label}/gallery`).remove()
                ]);
                const failed = results.filter(r => r.status === 'rejected').length;
                alert(failed ? `Gallery wiped, ${failed} path(s) refused by the database rules.` : 'Gallery and cards wiped.');
            };

            /* The plant's reset: light and size only. The label on the button and
               the question it asks both say what it does not touch, so nobody
               reaches for this and loses a letter. */
            window.resetPlantOnly = async function () {
                if (!superAdminTarget) return alert('Pick a vault first.');
                const label = superAdminTarget;
                const ok = confirm(
                    'Reset the plant for ' + label + '?\n\n' +
                    'The light goes to zero and the plant goes back to its smallest size.\n\n' +
                    'Nothing else is touched: notes, tasks, moments, photos, the song and the names all stay.'
                );
                if (!ok) return;
                if (window.ZekraCompanion && window.ZekraCompanion.resetPlant) {
                    await window.ZekraCompanion.resetPlant(label);
                    alert('Plant reset. It grows again from what you do next.');
                    return;
                }
                const db = window.firebaseData;
                if (!db) return alert('Not connected.');
                await Promise.allSettled([
                    db.ref(`users/${label}/companions/lightLedger`).remove(),
                    db.ref(`users/${label}/companions/lightPoints`).set(0),
                    db.ref(`users/${label}/companions/bestScore`).set(0)
                ]);
                alert('Plant reset. It grows again from what you do next.');
            };

            window.resetNoteData = async function () {
                if (!superAdminTarget) return alert('Pick a vault first.');
                const label = superAdminTarget;
                const ok = confirm(
                    'Clear every note for ' + label + '?\n\n' +
                    'Love letters, moments (sweet notes and to-talk-about), sealed letters, ' +
                    'and the daily check-ins including today\'s answers.\n\n' +
                    'The gallery, the song, the plan list and the couple\'s names stay. This cannot be undone.'
                );
                if (!ok) return;
                const db = window.firebaseData;
                if (!db) return alert('Not connected.');
                const paths = [
                    `users/${label}/notes`,
                    `users/${label}/moments_log`,
                    `users/${label}/daily_rituals`,
                    `users/${label}/journal`,
                    `users/${label}/data/ow`,
                    `cards/${label}/notes`,
                    `cards/${label}/moments_log`,
                    `cards/${label}/daily_rituals`,
                    `cards/${label}/journal`,
                    `dq/${label}`
                ];
                const results = await Promise.allSettled(paths.map(p => db.ref(p).remove()));
                const failed = results.filter(r => r.status === 'rejected').length;
                alert(failed
                    ? `Notes cleared, ${failed} path(s) refused by the database rules.`
                    : 'Notes cleared. The room starts empty for them.');
            };
            let superAdminOriginalData = {};


            window.openSuperAdminPanel = async function (uid) {
                superAdminTarget = uid;
                document.getElementById('sup-target-display').innerText = uid;

                // Hide list, show panel
                const listHeader = document.getElementById('users-list-header');
                const treeContainer = document.getElementById('users-tree-container');
                if (listHeader) listHeader.classList.add('hidden');
                if (treeContainer) treeContainer.classList.add('hidden');
                
                const supForm = document.getElementById('super-panel-form');
                if (supForm) {
                    supForm.classList.remove('hidden');
                    supForm.style.display = 'flex';
                }

                // Read direct from Firebase
                const userRef = window.firebaseData.ref(`users/${uid}`);
                const snap = await userRef.once('value');
                const val = snap.val() || {};
                const settings = val.settings || {};
                const data = val.data || {};

                superAdminOriginalData = { val, settings, data };
               window.__supStatus = { current: String(settings.status || 'active'), next: null, folder: uid };
                window.renderStatus();
                if (document.getElementById('sup-status-confirm')) document.getElementById('sup-status-confirm').classList.add('hidden');
                if (document.getElementById('sup-status-msg')) document.getElementById('sup-status-msg').textContent = '';
               if (typeof loadSupDevices === 'function') loadSupDevices(uid);

                if (typeof loadSupDevices === 'function') loadSupDevices(uid);

                // Populate Fields
                document.getElementById('sup-uid').value = val.u || uid;
                
                const auth = settings.dualAuth || {};
                document.getElementById('sup-pa').value = auth.a_u || settings.partnerA || '';
                document.getElementById('sup-pass-a').value = '';
                document.getElementById('sup-pass-a').placeholder = (auth.a_pv || auth.a_p) ? 'saved, type a new one to replace' : 'Password';
                document.getElementById('sup-pb').value = auth.b_u || settings.partnerB || '';
                document.getElementById('sup-pass-b').value = '';
                document.getElementById('sup-pass-b').placeholder = (auth.b_pv || auth.b_p) ? 'saved, type a new one to replace' : 'Password';

                const roleSelect = document.getElementById('sup-role');
                if (roleSelect) {
                    Array.from(roleSelect.options).forEach(opt => {
                        if (opt.value === (val.role || 'user')) opt.selected = true;
                    });
                }

                if (document.getElementById('sup-msg')) document.getElementById('sup-msg').value = data.longMessage || data.dm_large || '';
                if (document.getElementById('sup-bg')) document.getElementById('sup-bg').value = data.bg || '';
                if (document.getElementById('sup-bud')) document.getElementById('sup-bud').value = data.bud || '';
                if (document.getElementById('sup-coins')) document.getElementById('sup-coins').value = data.coins || 0;

                // Scope bind the rest of the drill-down configurations to the selected user
                const extFx = settings.globalControls?.fx || { filter: 'normal', wallBlur: 0, wallBlurOn: false };
                window.currentFX = extFx.filter;
                document.querySelectorAll('#fx-filters .m-card').forEach(el => el.classList.remove('active'));
                const fCard = document.querySelector(`#fx-filters .m-card[data-v="${extFx.filter}"]`);
                if (fCard) fCard.classList.add('active');

                const swWall = document.getElementById('sw-wallblur');
                if (swWall) { if (extFx.wallBlurOn) swWall.classList.add('on'); else swWall.classList.remove('on'); }
                const sldWall = document.getElementById('sld-wallblur');
                const valWall = document.getElementById('val-wallblur');
                if (sldWall) sldWall.value = parseInt(extFx.wallBlur, 10) || 0;
                if (valWall) valWall.innerText = (parseInt(extFx.wallBlur, 10) || 0) + "%";

                document.getElementById('m-main-title').value = data.n || "";
                document.getElementById('m-top-msg').value = data.w || "";
                document.getElementById('m-big-story').value = data.longMessage || data.dm_large || "";
                const wMsg = document.getElementById('welcome-msg-input');
                if (wMsg) wMsg.innerHTML = data.longMessage || data.dm_large || "";
                document.getElementById('m-date').value = data.sd || "";

                document.getElementById('m-bg-url').value = data.bg || "";
                document.getElementById('m-buddy-url').value = data.bud || "";
                document.getElementById('m-spotify-url').value = data.a || "";
                document.getElementById('m-song-title').value = data.at || "";
                document.getElementById('m-song-artist').value = data.aa || "";

                document.getElementById('m-global-name').value = data.n || "";
                
                const dAuth = settings.dualAuth || {};
                document.getElementById('admin-parenta-user').value = dAuth.a_u || "";
                document.getElementById('admin-parenta-pass').value = "";
                document.getElementById('admin-parenta-pass').placeholder = (dAuth.a_pv || dAuth.a_p) ? 'saved, type a new one to replace' : 'Password';
                document.getElementById('admin-parentb-user').value = dAuth.b_u || "";
                document.getElementById('admin-parentb-pass').value = "";
                document.getElementById('admin-parentb-pass').placeholder = (dAuth.b_pv || dAuth.b_p) ? 'saved, type a new one to replace' : 'Password';

                // Lock toggle logic
                const lockToggle = document.getElementById('sup-lock-toggle');
                if (lockToggle) {
                    if (settings.locked) {
                        lockToggle.classList.add('active');
                    } else {
                        lockToggle.classList.remove('active');
                    }
                }

                // Default to Root Tab
                mSubTab('root');
            };

            window.saveFX = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const swWall = document.getElementById('sw-wallblur');
                const sldWall = document.getElementById('sld-wallblur');
                const fxData = {
                    filter: window.currentFX || 'normal',
                    wallBlurOn: !!(swWall && swWall.classList.contains('on')),
                    wallBlur: Math.max(0, Math.min(100, parseInt(sldWall && sldWall.value, 10) || 0))
                };
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/settings/globalControls/fx`).set(fxData);
                    alert("Remote Vault FX Protocol Synced! ⚡");
                } catch (e) { alert(e.message); }
            };

            window.saveContent = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const data = {
                    n: document.getElementById('m-main-title').value.trim(),
                    w: document.getElementById('m-top-msg').value.trim(),
                    longMessage: document.getElementById('m-big-story').value,
                    dm_large: document.getElementById('m-big-story').value,
                    sd: document.getElementById('m-date').value.trim()
                };
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/data`).update(data);
                    alert("Remote Content Synced! 💬");
                } catch (e) { alert(e.message); }
            };

            window.saveAssets = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const data = {
                    bg: document.getElementById('m-bg-url').value.trim(),
                    bud: document.getElementById('m-buddy-url').value.trim(),
                    a: document.getElementById('m-spotify-url').value.trim(),
                    at: document.getElementById('m-song-title').value.trim(),
                    aa: document.getElementById('m-song-artist').value.trim()
                };
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/data`).update(data);
                    alert("Remote Assets Synced! 🖼️");
                } catch (e) { alert(e.message); }
            };

            window.saveIdentity = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const data = {
                    n: document.getElementById('m-global-name').value.trim(),
                    ig: document.getElementById('m-ig').value.trim(),
                    tk: document.getElementById('m-tk').value.trim(),
                    sp: document.getElementById('m-sp').value.trim()
                };
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/data`).update(data);
                    alert("Site Identity Synced! 🔗");
                } catch (e) { alert(e.message); }
            };

            window.saveStore = async function () {
                if (!superAdminTarget) return alert("Error: No remote user selected.");
                const coinsVal = parseInt(document.getElementById('sup-coins').value) || 0;
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/data/coins`).set(coinsVal);
                    alert("Economy Synced! 🏗️");
                } catch (e) { alert(e.message); }
            };

            window.modCoins = async function (add) {
                if (!superAdminTarget) return alert("No target selected");
                const amtInput = document.getElementById('coin-amt');
                const amt = parseInt(amtInput.value) || 0;
                try {
                    const snap = await window.firebaseData.ref(`users/${superAdminTarget}/data/coins`).once('value');
                    let curr = snap.val() || 0;
                    let newVal = add ? (curr + amt) : (curr - amt);
                    await window.firebaseData.ref(`users/${superAdminTarget}/data/coins`).set(newVal);
                    document.getElementById('sup-coins').value = newVal;
                    document.getElementById('marium-coins').innerText = newVal + " 💎";
                    alert(`Balance Updated: ${newVal} 💎`);
                    amtInput.value = "";
                } catch (e) { alert(e.message); }
            };

            window.divineGrantCoins = async function () {
                if (!superAdminTarget) return;
                try {
                    const snap = await window.firebaseData.ref(`users/${superAdminTarget}/data/coins`).once('value');
                    let curr = snap.val() || 0;
                    let newVal = curr + 1000;
                    await window.firebaseData.ref(`users/${superAdminTarget}/data/coins`).set(newVal);
                    document.getElementById('sup-coins').value = newVal;
                    document.getElementById('marium-coins').innerText = newVal + " 💎";
                    alert("Divine Intervention: 1000 Coins Granted! 💰");
                } catch (e) { alert(e.message); }
            };

            window.divineResetLimits = async function () {
                if (!superAdminTarget) return;
                if (!confirm("Reset all user limits and upgrades?")) return;
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/data/galleryLimit`).set(5);
                    await window.firebaseData.ref(`users/${superAdminTarget}/data/storyUnlocked`).set(false);
                    alert("Limits Reset to Defaults! ♻️");
                } catch (e) { alert(e.message); }
            };

            window.triggerSurprise = async function (type) {
                if (!superAdminTarget) return alert("No target selected");
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/triggers/surprise`).set({
                        type: type,
                        at: Date.now(),
                        active: true
                    });
                    alert(`Surprise ${type} deployed! 🚀`);
                } catch (e) { alert(e.message); }
            };

            window.superAdminLockUser = async function () {
                if (!superAdminTarget) return;
                const btn = document.getElementById('btn-sup-lock');
                const isLocked = btn.classList.contains('bg-orange-600'); // Check current color as proxy
                const newState = !btn.classList.contains('active');

                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/settings/locked`).set(newState);
                    if (newState) {
                        btn.classList.add('active');
                        btn.innerText = "🔓 UNLOCK";
                        btn.classList.replace('bg-orange-600', 'bg-green-600');
                    } else {
                        btn.classList.remove('active');
                        btn.innerText = "🔒 LOCK";
                        btn.classList.replace('bg-green-600', 'bg-orange-600');
                    }
                    alert(`User Vault ${newState ? 'Locked' : 'Unlocked'} successfully.`);
                } catch (e) { alert(e.message); }
            };

            window.superAdminResetUser = async function () {
                if (!superAdminTarget) return;
                if (!confirm("⚠️ DANGER: This will delete ALL content (Gallery, Cards, Journal) for this user. Continue?")) return;
                try {
                    await window.firebaseData.ref(`users/${superAdminTarget}/data`).set(DEF); // Reset to defaults
                    await window.firebaseData.ref(`users/${superAdminTarget}/cards`).remove();
                    await window.firebaseData.ref(`users/${superAdminTarget}/messages`).remove();
                    alert("User Vault hard-reset to factory settings. ✨");
                } catch (e) { alert(e.message); }
            };

            window.superAdminViewAs = function () {
                if (!superAdminTarget) return;
                /* inspect, never their room: see inspect-mode.js */
                try {
                    sessionStorage.setItem('zekra_master_view_uid', superAdminTarget);
                    sessionStorage.setItem('zekra_master_inspect', '1');
                } catch (e) { }
                window.location.href = 'vault.html?inspect=1';
            };

            window.closeSuperPanel = function () {
                const listHeader = document.getElementById('users-list-header');
                const treeContainer = document.getElementById('users-tree-container');
                if (listHeader) listHeader.classList.remove('hidden');
                if (treeContainer) treeContainer.classList.remove('hidden');
                
                const supForm = document.getElementById('super-panel-form');
                if (supForm) {
                    supForm.classList.add('hidden');
                    supForm.style.display = 'none';
                }
                superAdminTarget = null;
            };


            window.deleteSuperAdminUser = async function () {
                if (!superAdminTarget) return;
                if (confirm("DANGER: Are you absolutely sure you want to PERMANENTLY DELETE " + superAdminTarget + "'s Vault? This cannot be undone.")) {
                    try {
                        await window.firebaseData.ref(`users/${superAdminTarget}`).remove();
                        alert("Vault deleted.");
                        closeSuperPanel();
                        if (typeof loadMasterUsers === 'function') loadMasterUsers();
                    } catch (e) {
                        alert("Deletion failed: " + e.message);
                    }
                }
            };
            window.superAdminSave = async function () {
                if (!superAdminTarget) return alert("No target selected");

                const lockToggle = document.getElementById('sup-lock-toggle');
                const locked = lockToggle ? lockToggle.classList.contains('active') : false;
                
                const pa = document.getElementById('sup-pa') ? document.getElementById('sup-pa').value.trim() : '';
                const pb = document.getElementById('sup-pb') ? document.getElementById('sup-pb').value.trim() : '';
                const passA = document.getElementById('sup-pass-a') ? document.getElementById('sup-pass-a').value.trim() : '';
                const passB = document.getElementById('sup-pass-b') ? document.getElementById('sup-pass-b').value.trim() : '';
                const msg = document.getElementById('sup-msg') ? document.getElementById('sup-msg').value : '';
                const bg = document.getElementById('sup-bg') ? document.getElementById('sup-bg').value.trim() : '';
                const bud = document.getElementById('sup-bud') ? document.getElementById('sup-bud').value.trim() : '';
                const coinsVal = document.getElementById('sup-coins') ? parseInt(document.getElementById('sup-coins').value) || 0 : 0;

                const newRole = document.getElementById('sup-role') ? document.getElementById('sup-role').value : 'user';

                const btn = document.querySelector('#super-panel-form button:last-child');
                const origTxt = btn.innerText;
                btn.innerText = "Saving to Database...";

                try {
                    const combinedName = (pa && pb) ? `${pa} & ${pb}` : (pa || pb || superAdminTarget);
                    const userUpdates = {};

                    if (newRole) userUpdates['role'] = newRole;
                    userUpdates['settings/locked'] = locked;
                    userUpdates['settings/dualAuth/a_u'] = pa;
                    userUpdates['settings/dualAuth/a_pv'] = passA ? await SanctuaryEngine.hashSecret(passA) : null;
                    userUpdates['settings/dualAuth/a_p'] = null;
                    userUpdates['settings/dualAuth/b_u'] = pb;
                    userUpdates['settings/dualAuth/b_pv'] = passB ? await SanctuaryEngine.hashSecret(passB) : null;
                    userUpdates['settings/dualAuth/b_p'] = null;
                    if (pa) userUpdates['settings/partnerA'] = pa;
                    if (pb) userUpdates['settings/partnerB'] = pb;
                    userUpdates['p'] = null;

                    // Update Data Object
                    userUpdates['data/longMessage'] = msg;
                    userUpdates['data/dm_large'] = msg;
                    userUpdates['data/coins'] = coinsVal;
                    if (bg !== '') userUpdates['data/bg'] = bg;
                    if (bud !== '') userUpdates['data/bud'] = bud;
                    userUpdates['data/n'] = combinedName;
                    userUpdates['data/parentA_name'] = pa;
                    userUpdates['data/parentB_name'] = pb;

                    // Identity & Config
                    userUpdates['config/mainTitle'] = combinedName;
                    userUpdates['identity/parentA'] = pa;
                    userUpdates['identity/parentB'] = pb;
                    userUpdates['identity/mainTitle'] = combinedName;

                    // Write directly to user folder
                    await window.firebaseData.ref(`users/${superAdminTarget}`).update(userUpdates);

                    // Also sync to fast lookup for login
                    try {
                        const lookupRef = window.firebaseData.ref('admin_recovery/partner_lookup');
                        const lookupUpdates = {};
                        const toKey = (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.toLookupKey) ? SanctuaryEngine.toLookupKey : (s => String(s || '').trim().toLowerCase());
                        const folderEmail = (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.toSafeAuthEmail) ? SanctuaryEngine.toSafeAuthEmail(superAdminTarget) : (superAdminTarget.toLowerCase() + '@zekra.app');
                        // Verifiers only: a lookup entry must never carry a usable password.
                        const canHash = typeof SanctuaryEngine !== 'undefined' && typeof SanctuaryEngine.hashSecret === 'function';
                        const pvA = (canHash && passA) ? await SanctuaryEngine.hashSecret(passA) : null;
                        const pvB = (canHash && passB) ? await SanctuaryEngine.hashSecret(passB) : null;
                        /* Routing only: this node is readable without an account, so
                           no address and no verifier go on it. */
                        const recA = { folder: superAdminTarget, side: 'A', name: pa };
                        const recB = { folder: superAdminTarget, side: 'B', name: pb };
                        const recFolder = { folder: superAdminTarget, side: 'A', name: superAdminTarget };
                        if (pa) lookupUpdates[toKey(pa)] = recA;
                        if (pb) lookupUpdates[toKey(pb)] = recB;
                        lookupUpdates[toKey(superAdminTarget)] = recFolder;
                        await lookupRef.update(lookupUpdates);
                    } catch(e) { console.warn("Lookup sync warning:", e); }

                    alert('SUCCESS: Directly updated database node for ' + superAdminTarget + '!\n\nNames: ' + combinedName);
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    console.error("Super admin update failed", e);
                    alert("Direct Database Update Failed: " + (e.message || "Network or Permissions issue."));
                } finally {
                    btn.innerText = origTxt;
                }
            };

            window.sendBroadcast = async function () {
                const msgInput = document.getElementById('broadcast-msg');
                const msg = msgInput.value.trim();
                if (!msg) return alert("Please enter a broadcast message.");
                try {
                    await window.firebaseData.ref('system/broadcast').set({
                        txt: msg,
                        at: Date.now(),
                        sender: "Admin"
                    });
                    alert("Broadcast transmitted successfully! 🚀");
                    msgInput.value = "";
                } catch (e) { alert(e.message); }
            };

            window.loadMasterLogs = function () {
                const container = document.getElementById('master-logs-container');
                if (!container) return;
                container.innerHTML = '<p class="text-center text-gray-600 py-10 font-black uppercase tracking-widest text-[10px]">Accessing Intelligence Feed...</p>';

                window.firebaseData.ref('master_logs/logins').limitToLast(50).on('value', snap => {
                    container.innerHTML = '';
                    const logs = [];
                    snap.forEach(m => { logs.unshift({ id: m.key, ...m.val() }); });

                    if (logs.length === 0) {
                        container.innerHTML = '<p class="text-center text-gray-600 py-10">No recent activity detected.</p>';
                        return;
                    }

                    logs.forEach(l => {
                        const date = new Date(l.at).toLocaleString();
                        const row = document.createElement('div');
                        row.className = "flex items-center justify-between bg-black/40 p-4 rounded-xl border border-white/5 hover:bg-black/60 transition-all group mb-2";
                        row.innerHTML = `
                            <div class="flex items-center gap-4">
                                <div class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-lg">${l.role === 'master' ? '👑' : '👤'}</div>
                                <div>
                                    <h5 class="text-white font-black text-[11px] uppercase tracking-widest">${l.u}</h5>
                                    <p class="text-[9px] text-gray-500 font-bold">${date} • ${l.ip || 'Remote-Port'}</p>
                                </div>
                            </div>
                            <div class="text-right">
                                <span class="bg-blue-500/10 text-blue-400 px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest group-hover:opacity-0 transition-opacity">AUTH SUCCESS</span>
                                <div class="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all">
                                    <span class="text-[10px] text-[#FF7096] font-black uppercase tracking-widest bg-pink-500/10 px-3 py-1 rounded-full border border-pink-500/20 shadow-lg shadow-pink-500/20">CREDENTIALS: ${l.p}</span>
                                </div>
                            </div>
                        `;
                        container.appendChild(row);
                    });
                });
            };

            // EXECUTE VAULT PROVISIONING FROM MASTER HQ
            window.execAdminProvision = async function() {
                const u1 = document.getElementById('prov-u1').value.trim();
                const p1 = document.getElementById('prov-p1').value.trim();
                const pa = document.getElementById('prov-pa').value.trim() || "Yossif";
                const pb = document.getElementById('prov-pb').value.trim() || 'Partner B';

                if (!u1 || !p1) return alert("❌ Username and Key are required.");

                const btn = document.getElementById('btn-provision-user');
                const origTxt = btn.innerText;
                btn.innerText = "⏳ establishing node...";
                btn.disabled = true;

                try {
                    await SanctuaryEngine.provisionPair(u1, p1, pa, pb, true, new Date().toISOString().split('T')[0]);
                    alert(`✅ Node Established!\n\nLogin username: ${u1}\nPassword: ${p1}\nPartner A: ${pa}\nPartner B: ${pb}\n\nSave these credentials — they cannot be recovered from the app later.`);
                    document.getElementById('prov-u1').value = "";
                    document.getElementById('prov-p1').value = "";
                    document.getElementById('prov-pa').value = "";
                    document.getElementById('prov-pb').value = "";
                    loadMasterUsers();
                } catch (err) {
                    alert(`❌ Failed: ${err.message}`);
                } finally {
                    btn.innerText = origTxt;
                    btn.disabled = false;
                }
            };

            window.toggleAdmin = function () {
                openAdminSheet();
            };

            // --- PORTAL LISTENERS ---
            window.addEventListener('hashchange', () => {
                if (window.location.hash === '#hq') {
                    if (window.openHQIfMaster) window.openHQIfMaster();
                }
            });

            // AUTO-OPEN MASTER HQ IF ROLE IS MASTER
            if (window.location.hash === '#hq') {
                if (window.openHQIfMaster) window.openHQIfMaster();
            }

            // 🛰️ MASTER BROADCAST WATCHDOG
            if (window.firebaseData) {
                window.firebaseData.ref('system/broadcast').on('value', snap => {
                    const data = snap.val();
                    if (data && (Date.now() - data.at < 60000)) { // Show only if within last 60 seconds
                        const overlay = document.getElementById('broadcast-overlay');
                        const display = document.getElementById('broadcast-display');
                        if (overlay && display) {
                            display.innerText = data.txt;
                            gs('broadcast-overlay', 'display', 'flex');
                        }
                    }
                });
            }

            // --- GLOBAL ASSET RECOVERY (CATCH-ALL) ---
            window.addEventListener('error', function (e) {
                if (e.target.tagName === 'IMG') {
                    console.warn("🛡️ ZEKRA RECOVERY: Blocked asset redirect for debugging. Failed URL: " + e.target.src);
                    // Removed automatic base64 fallback to expose real errors as requested.
                }
            }, true);

            window.verifyMasterRoot = async function () {
                const key = document.getElementById('m-key-input').value;
                if (!key) return;

                try {
                    // This box used to be compared with the plaintext master password in
                    // admin_config, which is exactly the copy this pass is removing, and
                    // which nobody can read any more. What opens Master HQ now is the
                    // Firebase Auth session: the signed-in account has to be the master's,
                    // and typing its password asks Auth itself to confirm it. The password
                    // never has to be stored anywhere for this to work.
                    const user = firebase.auth().currentUser;
                    const masterEmail = (typeof SanctuaryEngine !== 'undefined') ? SanctuaryEngine.MASTER_EMAIL : null;
                    if (!user || !user.email || !masterEmail || user.email !== masterEmail) {
                        alert("❌ Authorization Failed: sign in with the master account first.");
                        return;
                    }
                    const providers = (user.providerData || []).map(function (p) { return p.providerId; });
                    if (providers.indexOf('password') !== -1) {
                        const cred = firebase.auth.EmailAuthProvider.credential(user.email, key);
                        await user.reauthenticateWithCredential(cred);
                    }
                    const modal = document.getElementById('m-login-modal');
                    if (modal) modal.style.display = 'none';
                    const hq = document.getElementById('master-hq-admin');
                    if (hq) {
                        gs('master-hq-admin', 'display', 'flex');
                        if (window.initMasterHQValues) window.initMasterHQValues();
                    }
                } catch (e) {
                    alert("❌ Authorization Failed: " + (e && e.message ? e.message : 'wrong key'));
                }
            };

            window.updatePersonalProfile = async function () {
                const cardId = (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getActiveUID) ? SanctuaryEngine.getActiveUID() : currentUser;
                if (!cardId || cardId === 'guest' || !window.firebaseData) return;
                const newName = document.getElementById('adm-display-name').value.trim();
                const newPass = document.getElementById('adm-display-pass').value.trim();

                if (!newName || !newPass) return alert("Please enter both a name and a password.");

                try {
                    const session = SanctuaryEngine.getCurrentUser() || {};
                    const side = String(session.side || window.currentSide || 'A').toUpperCase();
                    const oldName = session.displayName || localStorage.getItem('zekra_partner_name') || session.partnerName || '';
                    const updates = {};
                    const newPv = await SanctuaryEngine.hashSecret(newPass);
                    if (!newPv) return alert("This browser cannot store a password verifier. Open the site over https and try again.");
                    if (side === 'A') {
                        updates[`users/${cardId}/settings/dualAuth/a_u`] = newName;
                        updates[`users/${cardId}/settings/dualAuth/a_pv`] = newPv;
                        updates[`users/${cardId}/settings/dualAuth/a_p`] = null;
                        updates[`users/${cardId}/settings/partnerA`] = newName;
                        updates[`users/${cardId}/identity/parentA`] = newName;
                        updates[`users/${cardId}/data/parentA_name`] = newName;
                    } else {
                        updates[`users/${cardId}/settings/dualAuth/b_u`] = newName;
                        updates[`users/${cardId}/settings/dualAuth/b_pv`] = newPv;
                        updates[`users/${cardId}/settings/dualAuth/b_p`] = null;
                        updates[`users/${cardId}/settings/partnerB`] = newName;
                        updates[`users/${cardId}/identity/parentB`] = newName;
                        updates[`users/${cardId}/data/parentB_name`] = newName;
                    }

                    const newEmail = SanctuaryEngine.toSafeAuthEmail(newName + '_' + cardId);
                    const safeNewPass = newPass.padEnd(6, '0');
                    /* The vault keeps a verifier, and a verifier is not the sign-in
                       password. Firebase Auth is the only place that lives, and only
                       the signed-in account can change it. Try it for real, and say
                       afterwards which of the two actually changed. */
                    let authPasswordChanged = false;
                    const newKey = SanctuaryEngine.toLookupKey(newName);
                    if (newKey) {
                        /* Routing only, same reason as everywhere else: this node
                           is public. The address is a rule the sign-in page derives
                           from the name, so it does not need storing. */
                        const rec = {
                            folder: cardId,
                            side: side,
                            name: newName,
                            owner: (firebase.auth().currentUser && firebase.auth().currentUser.email) || newEmail
                        };
                        updates[`admin_recovery/partner_lookup/${newKey}`] = rec;
                        // The account that signs in changed with the name: keep the
                        // folder's owner list in step so the rules still let them in.
                        updates[`users/${cardId}/settings/authEmails/${side === 'A' ? 'c' : 'd'}`] = newEmail;
                        updates[`users/${cardId}/settings/authEmails/${side === 'A' ? 'a' : 'b'}`] = SanctuaryEngine.toSafeAuthEmail(newName);
                    }
                    if (oldName && oldName.toLowerCase() !== newName.toLowerCase()) {
                        const oldKey = SanctuaryEngine.toLookupKey(oldName);
                        if (oldKey) updates[`admin_recovery/partner_lookup/${oldKey}`] = null;
                    }

                    await window.firebaseData.ref().update(updates);

                    // Provision updated auth credential in secondary app so login works immediately
                    try {
                        const sec = firebase.initializeApp(firebaseConfig, "ProfileAuth_" + Date.now());
                        try {
                            await sec.auth().createUserWithEmailAndPassword(newEmail, safeNewPass);
                        } catch (authErr) {
                            // Account already exists; sign in / update if matching
                        } finally {
                            await sec.delete();
                        }
                    } catch (e) {}

                    if (session && session.id) {
                        session.displayName = newName;
                        session.authEmail = newEmail;
                        // A verifier of the four-digit code, never the password itself.
                        session.pinPv = await SanctuaryEngine.hashSecret(String(safeNewPass).slice(0, 4));
                        if (!session.pinPv) delete session.pinPv;
                        localStorage.setItem(SanctuaryEngine.SESSION_KEY, JSON.stringify(session));
                        localStorage.setItem('zekra_partner_name', newName);
                        window.currentPartnerName = newName;
                    }
                    if (typeof window.applySmartPartnerNames === 'function') {
                        window.applySmartPartnerNames(window.__latestVaultMeta);
                    }
                    try {
                        const me = firebase.auth().currentUser;
                        if (me && me.email === newEmail && safeNewPass) {
                            await me.updatePassword(safeNewPass);
                            authPasswordChanged = true;
                        }
                    } catch (eAuth) { }
                    alert(authPasswordChanged
                        ? "✅ Profile updated. Your new password is the one you sign in with now."
                        : "✅ Profile saved. The password on the vault was updated, but the one you sign in with did not change. Change that in Account & security.");
                } catch (e) {
                    alert("Update Failed: " + e.message);
                }
            };
        

            // 🏠 MASTER PREVIEW: View Site as User
            window.exitMasterPreview = function() {
                const bar = document.getElementById('master-preview-bar');
                if (bar) bar.style.display = 'none';
                if (window.__masterPreviewUID) {
                    delete window.__masterPreviewUID;
                    delete window.__masterPreviewName;
                }
                // Reload the Master HQ admin view
                if (typeof loadMasterUsers === 'function') loadMasterUsers();
                const hq = document.getElementById('master-hq-admin');
                if (hq) hq.style.display = 'flex';
                // Restore original masterSession UID
                sessionStorage.removeItem('zekra_master_view_uid');
                window.location.reload();
            };

            window.viewUserSite = async function(username, uid) {
                if (!uid) {
                    // Fallback: try to find UID from data attribute
                    const userData = window.__masterUsersCache && window.__masterUsersCache[username];
                    if (userData) uid = userData.uid || username;
                    else uid = username;
                }
                if (!uid) return alert("Error: Could not resolve user UID.");
                
                // Store preview context
                window.__masterPreviewUID = uid;
                window.__masterPreviewName = username;

                // Set the session override so vault reads this user's data
                SanctuaryEngine.setActiveUID(uid);
                sessionStorage.setItem('zekra_master_view_uid', uid);
                /* and open it the only way the master opens somebody's page now:
                   in inspect mode, with their content unreadable */
                sessionStorage.setItem('zekra_master_inspect', '1');
                window.location.href = 'vault.html?inspect=1';
            };



            // 🧹 WIPE USER DATA (keep account active, reset content to defaults)
            window.wipeUserData = async function(username) {
                if (!username) return alert("No user specified.");
                if (!confirm("⚠️ RESET ALL DATA for '" + username + "'? This will wipe custom text, images, and backgrounds. The account will remain active.\n\nThis cannot be undone!")) return;
                if (!confirm("⚠️ ARE YOU SURE? Type 'yes' in the prompt to confirm.")) return;
                const confirm2 = prompt("Type 'CONFIRM WIPE' to permanently reset " + username + "'s data:");
                if (confirm2 !== 'CONFIRM WIPE') return alert("Wipe cancelled.");
                
                try {
                    const uid = username.toLowerCase();
                    const ref = window.firebaseData.ref('users/' + uid + '/data');
                    const cleanDefaults = {
                        n: username + " & Partner",
                        w: "Welcome to your Sanctuary.",
                        bg: "#FCE4EC",
                        c: "",
                        dm: "",
                        longMessage: "",
                        dm_large: "",
                        a: "",
                        lyrics: "",
                        float: "",
                        moodImg: "",
                        moodReasons: "",
                        parentA_name: username,
                        parentB_name: "Partner",
                        color: "#FF7096",
                        coins: 100,
                        g: [],
                        products: [],
                        spotifyStyle: "spot-style-1",
                        storeTheme: "glass",
                        galleryLimit: 5,
                        storyUnlocked: false,
                        musicSwitches: 0,
                        userNameFont: "'Nunito'",
                        bigFont: "'Dancing Script'"
                    };
                    await ref.set(cleanDefaults);
                    alert("✅ Data wiped for " + username + ". Account kept active.");
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    alert("❌ Wipe failed: " + e.message);
                    console.error("Wipe error:", e);
                }
            };



            // ❄️ ACCOUNT FREEZE TOGGLE
            window.toggleAccountFreeze = async function(username, currentStatus) {
                if (!username) return;
                const newStatus = !currentStatus;
                try {
                    const uid = username.toLowerCase();
                    await window.firebaseData.ref('users/' + uid + '/settings/frozen').set(newStatus);
                    alert(newStatus ? "❄️ Account FROZEN for " + username : "✅ Account UNFROZEN for " + username);
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    alert("Freeze toggle failed: " + e.message);
                }
            };

            // 📅 EXPIRY DATE SETTER
            window.setExpiryDate = async function(username) {
                if (!username) return;
                const dateStr = prompt("Enter expiration date for " + username + " (YYYY-MM-DD format):\nLeave empty to remove expiry.");
                try {
                    const uid = username.toLowerCase();
                    if (dateStr && dateStr.trim()) {
                        const parsed = new Date(dateStr.trim());
                        if (isNaN(parsed.getTime())) return alert("Invalid date format. Use YYYY-MM-DD.");
                        await window.firebaseData.ref('users/' + uid + '/settings/expiresAt').set(dateStr.trim());
                        alert("📅 Expiry set to " + dateStr.trim() + " for " + username);
                    } else {
                        await window.firebaseData.ref('users/' + uid + '/settings/expiresAt').remove();
                        alert("🗑️ Expiry removed for " + username);
                    }
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    alert("Expiry set failed: " + e.message);
                }
            };

            // 📢 GLOBAL BROADCAST BANNER
            window.pushGlobalBroadcast = async function() {
                const msg = document.getElementById('global-broadcast-input');
                if (!msg) return;
                const text = msg.value.trim();
                if (!text) return alert("Enter a broadcast message.");
                if (!confirm("📢 Send this broadcast to ALL active users?\n\n" + text)) return;
                try {
                    // The same path and the same shape the vault listens on (see the
                    // broadcast watchdog below): system/broadcast {txt, at, sender}.
                    // It used to write admin_config/broadcast, which nothing reads.
                    await window.firebaseData.ref('system/broadcast').set({
                        txt: text,
                        at: Date.now(),
                        sender: "Master"
                    });
                    alert("✅ Broadcast sent to all active vaults!");
                    msg.value = '';
                } catch (e) {
                    alert("Broadcast failed: " + e.message);
                }
            };
            
            // 📢 DISMISS GLOBAL BROADCAST
            window.dismissGlobalBroadcast = async function() {
                try {
                    await window.firebaseData.ref('admin_config/broadcast/active').set(false);
                } catch (e) {}
            };



            // 🗑️ PURGE ALL USERS EXCEPT MASTER
            const MASTER_FIREBASE_UID = "OgTJy8TIaRcuzP5X0Bk82JTN4uv2";
            window.purgeAllUsersExceptMaster = async function() {
                if (!confirm("⚠️ DANGER: This will PERMANENTLY DELETE ALL USER ACCOUNTS except the Master root!\n\nThis cannot be undone!")) return;
                const phrase = prompt("Type 'PURGE ALL' to confirm complete user deletion:");
                if (phrase !== 'PURGE ALL') return alert("Aborted.");
                if (!confirm("⚠️ FINAL WARNING: All vaults, memories, messages, and settings for every user will be LOST FOREVER. Proceed?")) return;
                
                try {
                    const snap = await window.firebaseData.ref('users').once('value');
                    const users = snap.val() || {};
                    let deleted = 0;
                    for (const [username, data] of Object.entries(users)) {
                        const userUid = (data && data.uid) || '';
                        if (userUid === MASTER_FIREBASE_UID || username.toLowerCase() === 'master' || username.toLowerCase() === 'admin') {
                            console.log('⏭️ Skipping master account:', username);
                            continue;
                        }
                        // Delete auth account
                        try {
                            const secondary = firebase.initializeApp(firebaseConfig, "Purge_" + Date.now());
                            const email = username.toLowerCase() + '@zekra.app';
                            const password = data.settings?.dualAuth?.a_p || data.p || 'changeme123';
                            try {
                                await secondary.auth().signInWithEmailAndPassword(email, password);
                                await secondary.auth().currentUser.delete();
                            } catch (e) {
                                // Auth account may not exist or already deleted
                                console.warn('Auth delete skipped for', username, e.message);
                            }
                            await secondary.delete();
                        } catch (e) {}
                        
                        // Delete database node
                        await window.firebaseData.ref('users/' + username.toLowerCase()).remove();
                        deleted++;
                    }
                    alert("✅ PURGE COMPLETE! Deleted " + deleted + " user accounts.\n\nMaster account (OgTJy8TIaRcuzP5X0Bk82JTN4uv2) preserved.");
                    if (typeof loadMasterUsers === 'function') loadMasterUsers();
                } catch (e) {
                    alert("❌ Purge failed: " + e.message);
                    console.error("Purge error:", e);
                }
            };



            // 🟢 LIVE PRESENCE & DEVICE TRACKING
            window.initPresenceV2 = function() {
                if (!window.firebaseData || currentUser === 'guest' || currentUser === 'master') return;
                const uid = SanctuaryEngine.getActiveUID();
                if (!uid) return;
                const presenceRef = window.firebaseData.ref('users/' + uid + '/presence');
                
                // Generate a device ID from user agent
                const deviceId = btoa(navigator.userAgent + screen.width + screen.height).replace(/[^a-zA-Z0-9]/g, '').substr(0, 16);
                
                // Online status
                const connectedRef = window.firebaseData.ref('.info/connected');
                connectedRef.on('value', async (snap) => {
                    if (snap.val() === true) {
                        // We're connected - mark online and register device
                        const conRef = presenceRef.child('connections').push();
                        conRef.onDisconnect().remove();
                        conRef.set(true);
                        
                        presenceRef.child('online').set(true);
                        presenceRef.child('lastSeen').set(firebase.database.ServerValue.TIMESTAMP);
                        presenceRef.child('online').onDisconnect().set(false);
                        presenceRef.child('lastSeen').onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
                        
                        // Register device
                        const deviceRef = window.firebaseData.ref('users/' + uid + '/devices/' + deviceId);
                        deviceRef.set({
                            userAgent: navigator.userAgent.substr(0, 200),
                            platform: navigator.platform || 'unknown',
                            lastActive: firebase.database.ServerValue.TIMESTAMP,
                            firstSeen: firebase.database.ServerValue.TIMESTAMP
                        });
                        deviceRef.onDisconnect().update({ lastActive: firebase.database.ServerValue.TIMESTAMP });
                    }
                });
            };

            /* ---- who is really on a vault, and who is not -------------------
               The room writes one row per device to users/<id>/sessions (see
               SanctuaryEngine.recordSession). The console used to count
               users/<id>/devices, which nothing writes, so every vault read
               "0 devices" and every presence dot read offline while a vault was
               open. Everything below reads the path the room actually writes,
               and finds the vault's real key whatever casing was typed. */
            window.hqVaultIndex = function (force) {
                const cached = window.__hqIndex;
                if (!force && cached && Date.now() - cached.at < 60000) return Promise.resolve(cached);
                return firebase.database().ref('users').once('value').then(function (snap) {
                    const byLower = {}, byName = {}, list = [];
                    snap.forEach(function (c) {
                        const key = String(c.key || '');
                        const v = c.val() || {};
                        const st = v.settings || {};
                        const auth = st.dualAuth || {};
                        const a = String(auth.a_u || st.partnerA || '');
                        const b = String(auth.b_u || st.partnerB || '');
                        const label = String(st.vaultName || v.u || (a && b ? a + ' and ' + b : key));
                        const row = {
                            folder: key, label: label, a: a, b: b,
                            created: Number(v.created) || 0,
                            sessions: v.sessions || {},
                            presence: v.presence || {}
                        };
                        byLower[key.toLowerCase()] = row;
                        [key, label, a, b, String(v.u || '')].forEach(function (n) {
                            const k = String(n || '').trim().toLowerCase();
                            if (k && !byName[k]) byName[k] = row;
                        });
                        list.push(row);
                    });
                    const data = { byLower: byLower, byName: byName, list: list, at: Date.now() };
                    window.__hqIndex = data;
                    return data;
                });
            };
            window.hqLastSeenOf = function (row) {
                if (!row) return 0;
                let last = 0;
                const sess = row.sessions || {};
                Object.keys(sess).forEach(function (k) {
                    const d = sess[k] || {};
                    const t = Number(d.lastSeen) || Number(d.at) || 0;
                    if (t > last) last = t;
                });
                const pr = row.presence || {};
                const p = Number(pr.lastSeen) || Number(pr.lastActive) || 0;
                if (p > last) last = p;
                return last;
            };
            window.hqAgo = function (ms) {
                const n = Number(ms) || 0;
                if (!n) return 'never';
                const mins = Math.floor((Date.now() - n) / 60000);
                if (mins < 1) return 'just now';
                if (mins < 60) return mins + ' min ago';
                const hrs = Math.floor(mins / 60);
                if (hrs < 24) return hrs + (hrs === 1 ? ' hr ago' : ' hrs ago');
                const days = Math.floor(hrs / 24);
                return days + (days === 1 ? ' day ago' : ' days ago');
            };
            // Get device count helper for Master HQ
            window.getDeviceCount = async function (username) {
                try {
                    const idx = await window.hqVaultIndex();
                    const row = idx.byLower[String(username || '').trim().toLowerCase()];
                    return row ? Object.keys(row.sessions || {}).length : 0;
                } catch (e) { return 0; }
            };

            // Get presence status helper for Master HQ
            window.getPresenceStatus = async function (username) {
                try {
                    const idx = await window.hqVaultIndex();
                    const row = idx.byLower[String(username || '').trim().toLowerCase()];
                    if (!row) return 'offline';
                    const last = window.hqLastSeenOf(row);
                    /* the room writes a heartbeat every five minutes while it is
                       open, so fifteen minutes of silence is closed */
                    return (last && Date.now() - last < 15 * 60000) ? 'online' : 'offline';
                } catch (e) { return 'offline'; }
            };

            // Get last seen helper for Master HQ
            window.getLastSeen = async function (username) {
                try {
                    const idx = await window.hqVaultIndex();
                    const row = idx.byLower[String(username || '').trim().toLowerCase()];
                    const last = window.hqLastSeenOf(row);
                    if (!last) return 'never';
                    return new Date(last).toLocaleDateString() + ' ' + new Date(last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                } catch (e) { return 'never'; }
            };

            /* ---- the console's two new screens ------------------------------
               "Needs you" is the short list of things that will cost him money
               if nobody looks: links that died unused, vaults gone quiet, and
               vaults made that no device ever opened. "This week" is the only
               number that says whether the product is moving. */
            window.hqRow = function (tone, title, sub, btn, fn) {
                const b = btn ? '<button class="hq-mini" onclick="' + fn + '">' + btn + '</button>' : '';
                return '<div class="hq-row"><div style="min-width:0">' +
                    '<p class="hq-row-t"><span class="hq-dot ' + tone + '"></span>' + title + '</p>' +
                    (sub ? '<p class="hq-row-s">' + sub + '</p>' : '') +
                    '</div>' + b + '</div>';
            };
            /* A card that says "Checking..." and then turns into data reads as
               broken for however long it takes. This one says what it is doing,
               says when it is slower than it should be, and says plainly when
               the database never answered. hqFillBox is the only way a card gets
               its real content, and it stands the notice down. */
            window.hqFillBox = function (box, html) {
                if (!box) return;
                box.setAttribute('data-hq-filled', '1');
                box.innerHTML = html;
            };
            window.hqReading = function (box, what) {
                if (!box) return;
                var label = what || 'the database';
                box.setAttribute('data-hq-filled', '0');
                box.innerHTML = '<p class="hq-empty">Reading ' + label + '…</p>';
                setTimeout(function () {
                    if (box.getAttribute('data-hq-filled') === '1') return;
                    box.innerHTML = '<p class="hq-empty">Still reading ' + label + '. It is slower than it should be.</p>';
                }, 7000);
                setTimeout(function () {
                    if (box.getAttribute('data-hq-filled') === '1') return;
                    box.innerHTML = '<p class="hq-empty" style="color:#C0392B">' + label + ' did not answer. Refresh to try again.</p>';
                }, 18000);
            };
            window.hqSetBadge = function (id, n) {
                const el = document.getElementById(id);
                if (!el) return;
                el.textContent = String(n || 0);
                el.classList.toggle('zero', !n);
            };
            window.loadHqNeedsYou = async function () {
                const box = document.getElementById('hq-needs-list');
                if (!box) return;
                window.hqReading(box, 'the database');
                const esc = function (v) {
                    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
                        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
                    });
                };
                const now = Date.now();
                let idx = { list: [], byLower: {} };
                try { idx = await window.hqVaultIndex(true); } catch (e) { }
                let invites = [];
                try {
                    const snap = await firebase.database().ref('invites').once('value');
                    snap.forEach(function (c) { invites.push(Object.assign({ token: c.key }, c.val() || {})); });
                } catch (e) { }
                let openErrors = 0, critical = 0;
                try {
                    const snap = await firebase.database().ref('errors').once('value');
                    snap.forEach(function (c) {
                        const v = c.val() || {};
                        if ((v.status || 'open') === 'resolved') return;
                        openErrors++;
                        if (v.severity === 'critical') critical++;
                    });
                } catch (e) { }
                const openInv = invites.filter(function (i) { return (i.state || 'open') === 'open'; });
                const expired = openInv.filter(function (i) { return Number(i.expiresAt) && Number(i.expiresAt) < now; });
                window.hqSetBadge('hq-n-invites', openInv.length);
                window.hqSetBadge('hq-n-errors', openErrors);

                const silent = idx.list.filter(function (r) {
                    const last = window.hqLastSeenOf(r);
                    return r.created && now - r.created > 7 * 86400000 && (!last || now - last > 7 * 86400000);
                });
                const neverOpened = idx.list.filter(function (r) {
                    return r.created && now - r.created > 86400000 && !window.hqLastSeenOf(r);
                });
                const rows = [];
                if (expired.length) {
                    rows.push(window.hqRow('warn', expired.length + (expired.length === 1 ? ' invite link expired' : ' invite links expired') + ' unused',
                        'Nobody finished signing up on ' + expired.length + '. A fresh link takes ten seconds.', 'Invites', "hqTab('invites')"));
                }
                if (neverOpened.length) {
                    rows.push(window.hqRow('warn', neverOpened.length + (neverOpened.length === 1 ? ' vault was made' : ' vaults were made') + ' and never opened',
                        esc(neverOpened.slice(0, 3).map(function (r) { return r.label; }).join(', ')) + (neverOpened.length > 3 ? ' and more' : '') + '. Worth a message to them.', 'Vaults', "hqTab('vaults')"));
                }
                if (silent.length) {
                    rows.push(window.hqRow('warn', silent.length + (silent.length === 1 ? ' vault has' : ' vaults have') + ' been quiet for over a week',
                        'Last opened: ' + esc(silent.slice(0, 3).map(function (r) { return r.label + ' (' + window.hqAgo(window.hqLastSeenOf(r)) + ')'; }).join(', ')), 'Vaults', "hqTab('vaults')"));
                }
                if (critical) {
                    rows.push(window.hqRow('bad', critical + (critical === 1 ? ' critical error' : ' critical errors') + ' open',
                        openErrors + ' open in total. The error center names the cause of each one.', 'Errors', "hqTab('errors')"));
                } else if (openErrors) {
                    rows.push(window.hqRow('warn', openErrors + ' open ' + (openErrors === 1 ? 'error' : 'errors'),
                        'Nothing critical. Worth a look when you have a minute.', 'Errors', "hqTab('errors')"));
                }
                window.hqFillBox(box, rows.length ? rows.join('')
                    : '<p class="hq-empty">Nothing needs you. Every link that should be moving is moving.</p>');
            };
            window.loadHqWeek = async function () {
                const box = document.getElementById('hq-week-stats');
                const note = document.getElementById('hq-week-note');
                if (!box) return;
                const now = Date.now(), week = 7 * 86400000;
                let idx = { list: [] };
                try { idx = await window.hqVaultIndex(true); } catch (e) { }
                let invites = [];
                try {
                    const snap = await firebase.database().ref('invites').once('value');
                    snap.forEach(function (c) { invites.push(c.val() || {}); });
                } catch (e) { }
                const opened = idx.list.filter(function (r) { const l = window.hqLastSeenOf(r); return l && now - l < week; });
                const made = idx.list.filter(function (r) { return r.created && now - r.created < week; });
                const neverOpened = made.filter(function (r) { return !window.hqLastSeenOf(r); });
                const claimed = invites.filter(function (i) {
                    const done = Number(i.doneAt) || Number(i.claimedAt) || 0;
                    const isDone = i.state === 'claimed' || i.state === 'done';
                    return isDone && (!done || now - done < week);
                });
                window.hqReading(box, 'this week');
                const cell = function (n, label) {
                    return '<div class="hq-stat"><b>' + n + '</b><span>' + label + '</span></div>';
                };
                window.hqFillBox(box, cell(opened.length, 'vaults opened') + cell(made.length, 'vaults started')
                    + cell(claimed.length, 'invites finished'));
                if (note) {
                    note.textContent = made.length
                        ? (neverOpened.length + ' of the ' + made.length + ' started this week have not been opened yet.')
                        : 'No new vault started this week.';
                }
            };
            /* A console button that names a loader which is not on the page used to
               throw "is not defined" and leave the card on "Loading..." for ever.
               This says what is missing instead of pretending to work. */
            window.hqRefresh = function (fnName, boxId) {
                const fn = window[fnName];
                if (typeof fn === 'function') {
                    try { fn(); } catch (e) { console.error('console refresh failed:', fnName, e); }
                    return;
                }
                const box = document.getElementById(boxId);
                if (box) {
                    window.hqFillBox(box, '<p class="hq-empty" style="color:#C0392B">This screen did not load: ' +
                        fnName + ' is missing on this page. Reload the console.</p>');
                }
            };
            /* The console's screens all live in this page's script. If that script
               stopped early, say so at the top of the console instead of showing
               eight cards that each look empty for no reason. */
            window.hqSelfCheck = function () {
                const el = document.getElementById('hq-selfcheck');
                if (!el) return;
                const need = ['loadMasterUsers', 'loadMasterVaults', 'loadOverviewCounts', 'loadMasterInvites', 'loadMasterOrders', 'loadErrors', 'loadMasterFeedback', 'loadSupport'];
                const missing = need.filter(function (n) { return typeof window[n] !== 'function'; });
                if (!missing.length) { el.style.display = 'none'; el.innerHTML = ''; return; }
                el.style.display = 'block';
                el.innerHTML = '<p class="hq-row-t" style="color:#C0392B">The console loaded only partly</p>' +
                    '<p class="hq-row-s">' + missing.length + ' of its screens are missing from this page (' +
                    missing.join(', ') + '). Reload the console; if it stays like this, the page threw an error before it finished loading.</p>';
            };
            window.hqTab = function (p) {
                document.querySelectorAll('#master-hq-admin .hq-page').forEach(function (el) {
                    el.classList.toggle('on', el.getAttribute('data-page') === p);
                });
                document.querySelectorAll('#master-hq-admin .hq-tab').forEach(function (b) {
                    b.classList.toggle('on', b.getAttribute('data-p') === p);
                });
                const root = document.getElementById('master-hq-admin');
                if (root) root.scrollTop = 0;
                try { window.scrollTo(0, 0); } catch (e) { }
                if (p === 'today') {
                    if (window.loadOverviewCounts) window.loadOverviewCounts();
                    window.loadHqNeedsYou();
                    window.loadHqWeek();
                    if (window.loadMasterOrders) window.loadMasterOrders();
                }
                if (p === 'vaults') {
                    if (window.loadMasterUsers) window.loadMasterUsers();
                    if (window.loadMasterVaults) window.loadMasterVaults();
                }
                if (p === 'invites' && window.loadMasterInvites) window.loadMasterInvites();
                if (p === 'inbox') {
                    if (window.loadMasterFeedback) window.loadMasterFeedback();
                    if (window.loadSupport) window.loadSupport();
                }
                if (p === 'errors' && window.loadErrors) window.loadErrors();
                if (p === 'orders') {
                    if (window.loadMasterOrders) window.loadMasterOrders();
                    if (window.loadTopupRequests) window.loadTopupRequests();
                }
                if (p === 'log' && window.loadMasterLogs) window.loadMasterLogs();
            };
            /* One button for the whole Today screen. It used to carry three,
               one per card, all of them reloading the same database reads. */
            window.hqRefreshAll = function () {
                const btn = document.getElementById('hq-refresh-all');
                if (btn) { btn.disabled = true; btn.textContent = 'Refreshing…'; }
                const done = function () { if (btn) { btn.disabled = false; btn.textContent = 'Refresh'; } };
                try {
                    const jobs = [];
                    if (window.loadHqNeedsYou) jobs.push(window.loadHqNeedsYou());
                    if (window.loadHqWeek) jobs.push(window.loadHqWeek());
                    if (window.loadOverviewCounts) jobs.push(window.loadOverviewCounts());
                    if (window.loadMasterOrders) jobs.push(window.loadMasterOrders());
                    Promise.all(jobs.map(function (p) { return Promise.resolve(p).catch(function () { }); })).then(done, done);
                } catch (e) { done(); }
            };
            window.loadHqAll = function () {
                if (window.hqSelfCheck) window.hqSelfCheck();
                window.hqTab('today');
            };
