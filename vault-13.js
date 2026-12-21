// ========================================================
    // ZEKRA FEATURE ENGINE: Live Vibe, Love Notes, Future Plans
    // ========================================================
    (function() {
        let currentGender = localStorage.getItem('zekra_user_gender') || (window.currentSide === 'B' ? 'female' : 'male');
        let selectedPlanCategory = 'Date Out';
        let selectedPlanIcon = '🚗';
        let loveNotesList = [];
        let currentNoteIndex = 0;
        // Sender filter for the love-letters switch (A / B / all)
        let noteFilter = 'all';
        let futurePlansList = [];

        // ============================================================
        // EVENT DELEGATION LAYER (survives any section reorder/DOM move)
        // All feature buttons carry a data-zk="action" (+ optional data-arg).
        // A single document-level listener handles them, so clicks keep
        // working even after applySectionOrder() moves sections around.
        // ============================================================
        document.addEventListener('click', function (ev) {
            if (!ev.target) return;
            const el = ev.target.closest ? ev.target.closest('[data-zk]') : null;
            if (!el || !el.getAttribute) return;
            const action = el.getAttribute('data-zk');
            if (!action) return;
            const fn = window[action];
            if (typeof fn !== 'function') {
                console.warn('ZEKRA: action not found →', action);
                return;
            }
            const rawArg = el.getAttribute('data-arg');
            if (rawArg === null || rawArg === '') fn();
            else if (rawArg === 'true') fn(true);
            else if (rawArg === 'false') fn(false);
            else if (rawArg !== '' && !isNaN(Number(rawArg))) fn(Number(rawArg));
            else fn(rawArg);
        });

        // Keeps the Live Vibe preset grid alive even if it was emptied or the
        // section got removed & re-attached by the section-order engine.
        function ensureVibeGridPopulated() {
            const c = document.getElementById('vibe-buttons-container');
            if (c && c.children.length === 0) renderVibeButtons();
        }

        // Watch #d-zone for any DOM move (reorder, re-render, cloud section
        // order) and re-populate the vibe grid lazily afterwards.
        // NOTE: do NOT call applySectionOrder() here — doing that would create
        // an infinite reorder loop (each move triggers this observer again).
        function watchSectionZone() {
            const zone = document.getElementById('d-zone');
            if (!zone || !window.MutationObserver) return;
            let t = null;
            const mo = new MutationObserver(function () {
                clearTimeout(t);
                t = setTimeout(function () {
                    ensureVibeGridPopulated();
                }, 200);
            });
            mo.observe(zone, { childList: true, subtree: true });
        }

        // Give lazy-loaded images explicit dimensions (set once they render)
        // so Chrome stops reporting "Lazy-loaded images should have explicit
        // dimensions". No visual change — attributes only codify current size.
        function fixLazyImageDims() {
            try {
                document.querySelectorAll('img[loading="lazy"]:not([width])').forEach(function (img) {
                    if (img.complete && img.naturalWidth) {
                        if (!img.getAttribute('width')) img.setAttribute('width', img.naturalWidth);
                        if (!img.getAttribute('height')) img.setAttribute('height', img.naturalHeight);
                    } else {
                        img.addEventListener('load', function h() {
                            img.removeEventListener('load', h);
                            if (!img.getAttribute('width') && img.naturalWidth) img.setAttribute('width', img.naturalWidth);
                            if (!img.getAttribute('height') && img.naturalHeight) img.setAttribute('height', img.naturalHeight);
                        }, { once: true });
                    }
                });
            } catch (e) {}
        }

        // --- 1. LIVE VIBE / MOOD SYNC ENGINE ---
        const malePresets = [
            { id: 'm1', emoji: '🥺', text: 'Missing You' },
            { id: 'm2', emoji: '🍔', text: 'Hungry' },
            { id: 'm3', emoji: '🥱', text: 'Bored' },
            { id: 'm4', emoji: '💼', text: 'Busy' },
            { id: 'm5', emoji: '☕', text: 'Free' },
            { id: 'm6', emoji: '🩹', text: 'Tired' }
        ];

        const femalePresets = [
            { id: 'f1', emoji: '🥺', text: 'Missing You' },
            { id: 'f2', emoji: '🍕', text: 'Hungry' },
            { id: 'f3', emoji: '🥱', text: 'Bored' },
            { id: 'f4', emoji: '💼', text: 'Busy' },
            { id: 'f5', emoji: '☕', text: 'Free' },
            { id: 'f6', emoji: '🩹', text: 'Tired' }
        ];

        function getFeatureCardId() {
            if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getActiveUID) {
                const u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return u;
            }
            if (window.currentUser && window.currentUser !== 'undefined' && window.currentUser !== 'null') {
                return window.currentUser;
            }
            return 'yoyo&jojo';
        }

        async function safeFbWrite(cardId, subPath, payload, method = 'set') {
            if (!window.firebaseData) return null;
            if (method === 'push') {
                const sharedKey = (payload && payload.id) || window.firebaseData.ref(`users/${cardId}/${subPath}`).push().key || ('zk_' + Date.now());
                const itemPayload = (payload && typeof payload === 'object') ? { ...payload, id: sharedKey } : payload;
                try {
                    await window.firebaseData.ref(`users/${cardId}/${subPath}/${sharedKey}`).set(itemPayload);
                } catch (e) { console.warn(`Firebase users/ ${subPath} write note:`, e?.message || e); }
                try {
                    await window.firebaseData.ref(`cards/${cardId}/${subPath}/${sharedKey}`).set(itemPayload);
                } catch (e) { console.warn(`Firebase cards/ ${subPath} write note:`, e?.message || e); }
                return sharedKey;
            }
            try {
                await window.firebaseData.ref(`users/${cardId}/${subPath}`).set(payload);
            } catch (e) { console.warn(`Firebase users/ ${subPath} write note:`, e?.message || e); }
            try {
                await window.firebaseData.ref(`cards/${cardId}/${subPath}`).set(payload);
            } catch (e) { console.warn(`Firebase cards/ ${subPath} write note:`, e?.message || e); }
            return null;
        }

        async function safeFbDeleteItem(cardId, subPath, item) {
            if (!window.firebaseData || !item) return;
            const userKeys = new Set(item._userKeys || (item.id ? [item.id] : []));
            const cardKeys = new Set(item._cardKeys || (item.id ? [item.id] : []));
            const matchLegacy = (val) => {
                if (!val || typeof val !== 'object') return false;
                if (item.id && val.id && val.id === item.id) return true;
                if (item.timestamp && val.timestamp && val.timestamp === item.timestamp && (val.text === item.text)) return true;
                return false;
            };
            const removeFromRoot = async (root, keySet) => {
                try {
                    const snap = await window.firebaseData.ref(`${root}/${cardId}/${subPath}`).once('value');
                    const obj = snap.val() || {};
                    Object.keys(obj).forEach(k => {
                        if (matchLegacy(obj[k])) keySet.add(k);
                    });
                } catch(e) {}
                for (const k of keySet) {
                    if (!k || String(k).startsWith('local_')) continue;
                    try {
                        await window.firebaseData.ref(`${root}/${cardId}/${subPath}/${k}`).remove();
                    } catch (e) { console.warn(`Firebase delete ${root}/${subPath}/${k} note:`, e?.message || e); }
                }
            };
            await Promise.all([removeFromRoot('users', userKeys), removeFromRoot('cards', cardKeys)]);
        }

        // --- 0. DUAL STORY ENGINE (His Story / Her Story) ---
        let activeStorySide = 'A';
        let editingStorySide = 'A';
        let storyCache = { A: { text: '' }, B: { text: '' } };

        function getStoryStoreKey(cardId) {
            return 'zekra_stories_' + (cardId || getFeatureCardId());
        }

        function loadLocalStories() {
            const cardId = getFeatureCardId();
            try {
                const raw = localStorage.getItem(getStoryStoreKey(cardId));
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        if (parsed.A) storyCache.A = { ...storyCache.A, ...parsed.A };
                        if (parsed.B) storyCache.B = { ...storyCache.B, ...parsed.B };
                    }
                }
                const savedActive = localStorage.getItem('zekra_active_story_' + cardId);
                if (savedActive === 'A' || savedActive === 'B') activeStorySide = savedActive;
                else activeStorySide = (window.currentSide === 'B' ? 'B' : 'A');
            } catch(e) {}
        }

        function saveLocalStories() {
            const cardId = getFeatureCardId();
            try {
                localStorage.setItem(getStoryStoreKey(cardId), JSON.stringify(storyCache));
                localStorage.setItem('zekra_active_story_' + cardId, activeStorySide);
            } catch(e) {}
        }

        // pushToCloud runs in an earlier script block and needs the freshest
        // story it can get, so it asks for this snapshot instead of reading the
        // mirrors it is about to write.
        window.getStorySnapshot = function() { return storyCache; };

        // A story written before the canonical key existed only lives in the
        // mirrors. Copy it into stories/A once so it can never be lost to a
        // later mirror write.
        function migrateMirrorStory() {
            const vs = window.vaultState || {};
            const legacy = vs.longMessage || vs.dm_large || vs.storyA || '';
            const cur = storyCache.A || {};
            if (!legacy || String(cur.text || '').trim()) return;
            const at = storyMirrorStamp(vs) || Date.now();
            const payload = { text: String(legacy), side: 'A', by: getStoryPartnerNames().a, updatedAt: at };
            storyCache.A = payload;
            saveLocalStories();
            if (window.__zkStoryMigrated) return;
            window.__zkStoryMigrated = true;
            safeFbWrite(getFeatureCardId(), 'stories/A', payload, 'set');
        }
        window.migrateMirrorStory = migrateMirrorStory;

        function cleanStoryName(val) {
            if (!val) return '';
            const s = String(val).trim();
            if (!s) return '';
            const low = s.toLowerCase();
            if (/^(parent\s*[ab]|partner\s*[ab]?|soulmate|soulmates|vault|guest|user|undefined|null)$/.test(low)) return '';
            return s;
        }

        function resolveSmartPartnerNames(vaultData) {
            const meta = vaultData || window.__latestVaultMeta || {};
            const vs = window.vaultState || {};
            let a = '';
            let b = '';

            if (typeof SanctuaryEngine !== 'undefined' && typeof SanctuaryEngine.extractPartnerNames === 'function') {
                const mergedMeta = {
                    settings: meta.settings || {},
                    identity: meta.identity || {},
                    config: meta.config || {},
                    data: Object.assign({}, vs, meta.data || {})
                };
                const ext = SanctuaryEngine.extractPartnerNames(mergedMeta);
                a = cleanStoryName(ext.p1);
                b = cleanStoryName(ext.p2);
            }

            if (!a || !b) {
                const uiN = document.getElementById('ui-n');
                const titleRaw = (vs.n || (uiN ? uiN.innerText : '') || '').trim();
                const parts = titleRaw.split(/\s*(?:&|♥|♡|\+|\band\b|و)\s*/i).map(cleanStoryName).filter(Boolean);
                if (!a && parts[0]) a = parts[0];
                if (!b && parts[1]) b = parts[1];
            }

            if (!a) a = cleanStoryName(window.__zkPartnerNames && window.__zkPartnerNames.a) || cleanStoryName(vs.parentA_name) || cleanStoryName(vs.y_n) || 'My Love';
            if (!b) b = cleanStoryName(window.__zkPartnerNames && window.__zkPartnerNames.b) || cleanStoryName(vs.parentB_name) || cleanStoryName(vs.m_n) || 'Beloved';

            return { a, b };
        }

            window.applySmartPartnerNames = function(vaultData) {
            const { a, b } = resolveSmartPartnerNames(vaultData);
            window.__zkPartnerNames = { a, b };
            /* The header is painted before the vault record arrives, so a cold open
               shows the generic name and then never corrects itself. Once both real
               names are known, the title is the couple's own names. */
            try {
                const uiN = document.getElementById('ui-n');
                const unknown = !a || !b || a === 'My Love' || b === 'Beloved';
                if (uiN && !unknown) {
                    const title = a + ' & ' + b;
                    if (String(uiN.innerText || '').trim() !== title) uiN.innerText = title;
                }
            } catch (e) { }
            const elA = document.getElementById('nf-a-name');
            const elB = document.getElementById('nf-b-name');
            if (elA) elA.innerText = String(a).substring(0, 12);
            if (elB) elB.innerText = String(b).substring(0, 12);
            updateGenderLabel();
            window.renderDualStory();
            if (typeof window.syncAdminStoryFields === 'function') window.syncAdminStoryFields();
            if (typeof window.updateFirstDatePairEmblem === 'function') window.updateFirstDatePairEmblem();
            if (window.ZekraCompanion && typeof window.ZekraCompanion.refresh === 'function') window.ZekraCompanion.refresh();
        };

        function getStoryPartnerNames() {
            return resolveSmartPartnerNames(window.__latestVaultMeta);
        }

        function getMyStorySide() {
            const rawSide = String(window.currentSide || localStorage.getItem('zekra_partner_side') || '').trim().toUpperCase();
            if (rawSide === 'A' || rawSide === 'B') return rawSide;
            const session = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getCurrentUser() : null);
            const sSide = session && session.side ? String(session.side).trim().toUpperCase() : '';
            if (sSide === 'A' || sSide === 'B') return sSide;
            const myName = cleanStoryName(window.currentPartnerName || (session && (session.displayName || session.username)));
            const { a, b } = getStoryPartnerNames();
            if (myName) {
                if (b && myName.toLowerCase() === b.toLowerCase()) return 'B';
                if (a && myName.toLowerCase() === a.toLowerCase()) return 'A';
            }
            return (localStorage.getItem('zekra_user_gender') === 'female') ? 'B' : 'A';
        }

        window.getActiveStorySide = function() {
            return activeStorySide;
        };

        // A story has one home: stories/A and stories/B, each stamped with the
        // moment it was written. longMessage, dm_large and storyA are older
        // mirrors that other screens still read, so they are kept in step but
        // never trusted over a newer canonical entry.
        function storyMirrorStamp(vs) {
            return Number((vs && (vs.longMessageAt || vs.dmLargeAt)) || 0) || 0;
        }
        window.getStoryTextForSide = function(side) {
            const s = (side === 'B') ? 'B' : 'A';
            const vs = window.vaultState || {};
            const entry = storyCache[s] || {};
            const entryText = (typeof entry.text === 'string') ? entry.text : '';
            const entryAt = Number(entry.updatedAt || 0) || 0;
            if (s === 'B') {
                if (entryText.trim() || entryAt) return entryText;
                return vs.storyB || '';
            }
            const mirrorText = vs.longMessage || vs.dm_large || vs.storyA || '';
            const mirrorAt = storyMirrorStamp(vs);
            if (!entryText.trim() && !entryAt) return mirrorText;
            if (mirrorAt > entryAt) return mirrorText;
            return entryText;
        };

        // The admin holds one story field: the signed-in person's own. The other
        // side is named, never editable, and never written from here.
        /* The story field opens as two lines instead of eating the panel. It
           opens the moment he writes in it, folds back when he leaves it, and
           the control beside the text tools opens it on demand. Only this field
           changes height: nothing else in the panel is moved. */
        (function () {
            var manual = false;
            function wrap() { return document.querySelector('#admin-panel .adm-write'); }
            function field() { return document.getElementById('welcome-msg-input'); }
            function paint(open) {
                var w = wrap(), b = document.getElementById('adm-story-more');
                if (w) w.classList.toggle('adm-story-open', !!open);
                if (b) {
                    b.setAttribute('aria-expanded', open ? 'true' : 'false');
                    var lbl = b.querySelector('.adm-story-more-lbl');
                    var ic = b.querySelector('i');
                    var word = open ? 'Show less' : 'Show all';
                    if (lbl) lbl.textContent = word;
                    if (ic) ic.className = open ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line';
                    b.setAttribute('aria-label', word);
                    b.setAttribute('title', word);
                }
            }
            window.zkStoryFold = function () { manual = false; paint(false); };
            window.zkStoryOpen = function () { paint(true); };
            window.toggleStoryField = function () { manual = !manual; paint(manual); };
            document.addEventListener('focusin', function (e) {
                if (e.target && e.target.id === 'welcome-msg-input') paint(true);
            }, true);
            document.addEventListener('input', function (e) {
                if (e.target && e.target.id === 'welcome-msg-input') paint(true);
            }, true);
            document.addEventListener('focusout', function (e) {
                if (e.target && e.target.id === 'welcome-msg-input') {
                    setTimeout(function () { if (!manual) paint(false); }, 200);
                }
            }, true);
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', function () { paint(false); });
            } else {
                paint(false);
            }
        })();

        window.getMyStorySide = getMyStorySide;
        window.syncAdminStoryFields = function() {
            const { a, b } = getStoryPartnerNames();
            const side = window.getMyStorySide();
            const myName = (side === 'B' ? b : a) || 'You';
            const partnerName = (side === 'B' ? a : b) || 'Your partner';

            const lbl = document.getElementById('adm-story-own-label');
            if (lbl) lbl.innerText = 'Your story';
            const note = document.getElementById('adm-partner-note');
            if (note) note.innerText = `Only you can write this. ${partnerName}'s story is theirs alone: it shows on the page, and you cannot edit it.`;

            // Never refill the field while the panel is open: a cloud snapshot
            // arriving mid-sentence must not replace what the person is typing.
            const panel = document.getElementById('admin-panel');
            const panelOpen = !!(panel && panel.classList.contains('open'));
            const inp = document.getElementById('welcome-msg-input');
            if (inp && !panelOpen && document.activeElement !== inp) {
                inp.innerHTML = window.getStoryTextForSide(side) || '';
            }
            const legacyB = document.getElementById('story-b-input');
            if (legacyB) legacyB.remove();
        };

        // Writes exactly one side: the caller's own. Never the partner's.
        window.saveAdminStoriesToCloud = async function(text, side) {
            const cardId = getFeatureCardId();
            const { a, b } = getStoryPartnerNames();
            const ownSide = (side === 'A' || side === 'B') ? side : window.getMyStorySide();
            const payload = {
                text: String(text || ''),
                side: ownSide,
                by: ownSide === 'A' ? a : b,
                updatedAt: Date.now()
            };

            storyCache[ownSide] = payload;
            saveLocalStories();

            if (window.vaultState) {
                if (ownSide === 'A') {
                    window.vaultState.storyA = payload.text;
                    window.vaultState.longMessage = payload.text;
                    window.vaultState.dm_large = payload.text;
                    window.vaultState.longMessageAt = payload.updatedAt;
                    window.vaultState.dmLargeAt = payload.updatedAt;
                } else {
                    window.vaultState.storyB = payload.text;
                }
            }

            window.renderDualStory();
            await safeFbWrite(cardId, 'stories/' + ownSide, payload, 'set');
        };

        window.renderDualStory = function() {
            const msgEl = document.getElementById('ui-msg');
            const switchBtn = document.getElementById('btn-story-switch');
            const ownerNameEl = document.getElementById('story-owner-name');
            const { a, b } = getStoryPartnerNames();

            const textA = window.getStoryTextForSide('A');
            const textB = window.getStoryTextForSide('B');
            const shownText = activeStorySide === 'A' ? textA : textB;
            const activeAuthorName = activeStorySide === 'A' ? a : b;
            const partnerTargetName = activeStorySide === 'A' ? b : a;

            if (ownerNameEl) ownerNameEl.innerText = activeAuthorName;
            if (switchBtn) {
                switchBtn.setAttribute('title', `Switch to ${partnerTargetName}`);
            }

            if (msgEl) {
                // Single click and double click NEVER open a standalone modal on story text; editing is in Admin Settings
                msgEl.onclick = null;
                msgEl.ondblclick = null;
                msgEl.classList.remove('cursor-pointer');
                msgEl.removeAttribute('title');

                /* a long story steps the type down instead of pushing the card
                   wider than the phone */
                const shownLen = (shownText || '').trim().length;
                msgEl.classList.toggle('zk-msg-long', shownLen > 240 && shownLen <= 520);
                msgEl.classList.toggle('zk-msg-xlong', shownLen > 520);
                if (!shownText || !shownText.trim()) {
                    const emptyHint = `${activeAuthorName} hasn't written their story yet ✨`;
                    msgEl.innerHTML = `<span class="opacity-60 italic">${emptyHint}</span>`;
                } else {
                    msgEl.innerHTML = (typeof window.parseStoryText === 'function') ? window.parseStoryText(shownText) : shownText;
                }
            }
        };

        window.toggleStorySide = function() {
            const msgEl = document.getElementById('ui-msg');
            const cardId = getFeatureCardId();
            const doSwap = () => {
                activeStorySide = activeStorySide === 'A' ? 'B' : 'A';
                try { localStorage.setItem('zekra_active_story_' + cardId, activeStorySide); } catch(e) {}
                window.renderDualStory();
                if (msgEl) msgEl.classList.remove('story-fade-out');
            };
            var sw = document.getElementById('btn-story-switch');
            if (sw) { sw.classList.add('zk-turn'); setTimeout(function () { sw.classList.remove('zk-turn'); }, 260); }
            if (msgEl) {
                msgEl.classList.add('story-fade-out');
                setTimeout(doSwap, 120);
            } else {
                doSwap();
            }
            if (navigator.vibrate) navigator.vibrate(8);
        };

        window.selectStoryEditSide = function() {
            editingStorySide = getMyStorySide();
        };

        // Standalone double-click story modal disabled per request; editing lives in Admin Settings
        window.openStoryEditor = function() {};
        window.closeStoryEditor = function() {
            hideFeatureModal(document.getElementById('modal-story-editor'));
        };
        window.saveStorySubmit = async function() {};

        function initStoriesListener() {
            if (!window.firebaseData) return;
            const cardId = getFeatureCardId();
            const latestTs = { A: 0, B: 0 };
            const applySnap = (snap) => {
                const val = snap.val();
                if (!val || typeof val !== 'object') return;
                ['A', 'B'].forEach(side => {
                    const entry = val[side];
                    if (entry && typeof entry.text === 'string' && (entry.updatedAt || 0) >= latestTs[side]) {
                        latestTs[side] = entry.updatedAt || 1;
                        storyCache[side] = entry;
                        if (window.vaultState) {
                            if (side === 'A') {
                                const entryAt = Number(entry.updatedAt || 0) || 0;
                                const localAt = Number(window.vaultState.longMessageAt || 0) || 0;
                                if (entryAt >= localAt) {
                                    window.vaultState.storyA = entry.text;
                                    window.vaultState.longMessage = entry.text;
                                    window.vaultState.dm_large = entry.text;
                                    window.vaultState.longMessageAt = entryAt;
                                    window.vaultState.dmLargeAt = entryAt;
                                }
                            } else {
                                window.vaultState.storyB = entry.text;
                            }
                        }
                    }
                });
                saveLocalStories();
                try { migrateMirrorStory(); } catch (migErr) { }
                window.renderDualStory();
                window.syncAdminStoryFields();
            };
            const onErr = (err) => console.warn('stories listener error:', err && err.message);
            window.firebaseData.ref(`users/${cardId}/stories`).on('value', applySnap, onErr);
            window.firebaseData.ref(`cards/${cardId}/stories`).on('value', applySnap, onErr);
        }

        let activeMoodRefs = [];
        let activeCustomRefs = [];

        function detachVibeRefs() {
            activeMoodRefs.forEach(({ r, cb }) => { try { r.off('value', cb); } catch (e) {} });
            activeMoodRefs = [];
            activeCustomRefs.forEach(({ r, cb }) => { try { r.off('value', cb); } catch (e) {} });
            activeCustomRefs = [];
        }

        window.toggleGenderRole = function() {
            currentGender = currentGender === 'male' ? 'female' : 'male';
            localStorage.setItem('zekra_user_gender', currentGender);
            renderVibeButtons();
            updateGenderLabel();
            initVibeListeners();
        };

        function updateGenderLabel() {
            const lbl = document.getElementById('gender-role-label');
            if (lbl) {
                const { a, b } = getStoryPartnerNames();
                lbl.innerText = currentGender === 'male' ? `👦 ${a}` : `👧 ${b}`;
            }
        }

        window.deleteCustomMood = async function(moodItem) {
            if (!moodItem) return;
            const cardId = getFeatureCardId();
            window.__customMoodsCache = (window.__customMoodsCache || []).filter(m =>
                (m.id && moodItem.id) ? m.id !== moodItem.id : m.text !== moodItem.text
            );
            renderVibeButtons();
            await safeFbDeleteItem(cardId, 'custom_moods', moodItem);
            if (navigator.vibrate) navigator.vibrate(8);
        };

        function renderVibeButtons() {
            const container = document.getElementById('vibe-buttons-container');
            if (!container) return;
            const presets = currentGender === 'male' ? malePresets : femalePresets;
            
            // Get custom moods from localStorage / state
            const customMoods = (window.__customMoodsCache || []).map(m => ({ ...m, _isCustom: true }));
            const allMoods = [...presets, ...customMoods];
            const cardId = getFeatureCardId();
            let savedText = '';
            try {
                const localV = JSON.parse(localStorage.getItem(`zekra_my_vibe_${cardId}_${currentGender}`) || 'null');
                if (localV && localV.text) savedText = localV.text;
            } catch(e) {}

            container.innerHTML = '';
            allMoods.forEach(m => {
                const isSel = savedText && m.text === savedText;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `vibe-btn relative z-20 hover:bg-pink-50 border rounded-[20px] p-2.5 text-xs font-bold font-quicksand shadow-2xs transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer ${m._isCustom ? 'pr-6' : ''} ${isSel ? 'bg-pink-100 border-pink-400 text-pink-600' : 'bg-white border-pink-100 hover:border-pink-300 text-gray-700'}`;
                btn.setAttribute('data-text', m.text);
                btn.innerHTML = `<span class="text-base select-none pointer-events-none">${m.emoji}</span> <span class="whitespace-nowrap pointer-events-none">${m.text}</span>`;
                btn.onclick = () => window.selectMyVibe(m.emoji, m.text);

                if (m._isCustom) {
                    const delBadge = document.createElement('span');
                    delBadge.setAttribute('role', 'button');
                    delBadge.setAttribute('title', 'Delete the custom mood');
                    delBadge.className = 'absolute top-1 right-1.5 w-4 h-4 rounded-full bg-red-50 hover:bg-red-500 text-red-400 hover:text-white flex items-center justify-center text-[10px] font-black transition-all cursor-pointer z-30';
                    delBadge.innerHTML = '×';
                    delBadge.onclick = (ev) => {
                        ev.stopPropagation();
                        ev.preventDefault();
                        window.deleteCustomMood(m);
                    };
                    btn.appendChild(delBadge);
                }

                container.appendChild(btn);
            });
        }

        const selectMyVibe = async function(emoji, text) {
            const cardId = getFeatureCardId();
            const myRole = currentGender;
            const session = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getCurrentUser() : null);
            const { a: nameA, b: nameB } = getStoryPartnerNames();
            const myName = cleanStoryName(window.currentPartnerName) || cleanStoryName(session && (session.displayName || session.username)) || (myRole === 'male' ? nameA : nameB);

            // Highlight button immediately
            document.querySelectorAll('.vibe-btn').forEach(b => {
                if (b.getAttribute('data-text') === text) {
                    b.classList.add('bg-pink-100', 'border-pink-400', 'text-pink-600');
                    b.classList.remove('bg-white', 'border-pink-100', 'text-gray-700');
                } else {
                    b.classList.remove('bg-pink-100', 'border-pink-400', 'text-pink-600');
                    b.classList.add('bg-white', 'border-pink-100', 'text-gray-700');
                }
            });

            const vibeData = {
                emoji: emoji,
                text: text,
                timestamp: Date.now(),
                by: myName,
                role: myRole
            };

            try {
                localStorage.setItem(`zekra_my_vibe_${cardId}_${myRole}`, JSON.stringify(vibeData));
            } catch(e) {}

            // Save independently to users/ and cards/
            await safeFbWrite(cardId, `moods/${myRole}`, vibeData, 'set');
            if (navigator.vibrate) navigator.vibrate(10);
        };
        window.selectMyVibe = selectMyVibe;

        function initVibeListeners() {
            if (!window.firebaseData) return;
            detachVibeRefs();
            const cardId = getFeatureCardId();
            const partnerRole = currentGender === 'male' ? 'female' : 'male';
            let latestMoodTs = 0;

            const handleMoodSnap = snap => {
                const data = snap.val();
                if (data && (data.timestamp || 0) >= latestMoodTs) {
                    latestMoodTs = data.timestamp || 1;
                    updatePartnerVibeUI(data);
                }
            };

            [`users/${cardId}/moods/${partnerRole}`, `cards/${cardId}/moods/${partnerRole}`].forEach(path => {
                try {
                    const r = window.firebaseData.ref(path);
                    r.on('value', handleMoodSnap, () => {});
                    activeMoodRefs.push({ r, cb: handleMoodSnap });
                } catch(e) {}
            });

            // Merge custom moods from both users/ and cards/ while tracking all Firebase keys
            const customSources = { users: {}, cards: {} };
            const mergeCustomMoods = () => {
                const byIdentity = new Map();
                const collect = (obj, sourceType) => {
                    Object.keys(obj || {}).forEach(k => {
                        const m = obj[k];
                        if (!m || !m.text) return;
                        const mapKey = m.id || m.text;
                        if (!byIdentity.has(mapKey)) {
                            byIdentity.set(mapKey, { ...m, id: m.id || k, _userKeys: [], _cardKeys: [] });
                        }
                        const entry = byIdentity.get(mapKey);
                        if (sourceType === 'users') entry._userKeys.push(k);
                        else entry._cardKeys.push(k);
                    });
                };
                collect(customSources.users, 'users');
                collect(customSources.cards, 'cards');
                window.__customMoodsCache = Array.from(byIdentity.values());
                renderVibeButtons();
            };

            const uCustomRef = window.firebaseData.ref(`users/${cardId}/custom_moods`);
            const uCustomCb = snap => { customSources.users = snap.val() || {}; mergeCustomMoods(); };
            uCustomRef.on('value', uCustomCb, () => {});
            activeCustomRefs.push({ r: uCustomRef, cb: uCustomCb });

            const cCustomRef = window.firebaseData.ref(`cards/${cardId}/custom_moods`);
            const cCustomCb = snap => { customSources.cards = snap.val() || {}; mergeCustomMoods(); };
            cCustomRef.on('value', cCustomCb, () => {});
            activeCustomRefs.push({ r: cCustomRef, cb: cCustomCb });
        }

        function updatePartnerVibeUI(data) {
            const emojiEl = document.getElementById('partner-vibe-emoji');
            const textEl = document.getElementById('partner-vibe-text');
            const timeEl = document.getElementById('partner-vibe-time');
            const titleEl = document.getElementById('partner-vibe-title');

            if (emojiEl) emojiEl.innerText = data.emoji || '❤️';
            if (textEl) textEl.innerText = data.text || 'Waiting for update...';
            if (titleEl && data.by) titleEl.innerText = `${data.by}'s Vibe:`;
            if (timeEl && data.timestamp) {
                const diffMin = Math.floor((Date.now() - data.timestamp) / 60000);
                if (diffMin < 1) timeEl.innerText = 'Just now 🟢';
                else if (diffMin < 60) timeEl.innerText = `${diffMin}m ago`;
                else timeEl.innerText = new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }
        }

        function showFeatureModal(m) {
            if (!m) return;
            m.classList.remove('hidden');
            m.style.display = 'flex';
            m.style.opacity = '1';
            m.style.visibility = 'visible';
            m.style.pointerEvents = 'auto';
            m.style.zIndex = '100050';
        }
        function hideFeatureModal(m) {
            if (!m) return;
            m.style.display = 'none';
            m.style.pointerEvents = 'none';
            m.classList.add('hidden');
        }

        window.openCustomMoodModal = function() {
            showFeatureModal(document.getElementById('modal-custom-mood'));
        };
        window.closeCustomMoodModal = function() {
            hideFeatureModal(document.getElementById('modal-custom-mood'));
        };
        window.pickCustomEmoji = function(emoji) {
            const inp = document.getElementById('custom-emoji-input');
            if (inp) inp.value = emoji;
        };
        window.saveCustomMoodSubmit = async function() {
            const emojiInp = document.getElementById('custom-emoji-input');
            const textInp = document.getElementById('custom-text-input');
            const emoji = (emojiInp ? emojiInp.value.trim() : '') || '✨';
            const text = textInp ? textInp.value.trim() : '';
            if (!text) return alert("Please enter vibe text! 🌸");

            const cardId = getFeatureCardId();
            const newMood = { emoji, text, id: 'c_' + Date.now() };

            // Update local cache & buttons immediately
            window.__customMoodsCache = [...(window.__customMoodsCache || []), newMood];
            renderVibeButtons();

            await safeFbWrite(cardId, 'custom_moods', newMood, 'push');

            if (textInp) textInp.value = '';
            closeCustomMoodModal();
            selectMyVibe(emoji, text);
        };

        // --- 2. SHARED LOVE NOTES ENGINE ---
        window.toggleNewNoteModal = function(show) {
            const m = document.getElementById('modal-new-note');
            if (!m) return;
            if (show) {
                showFeatureModal(m);
                const authorInp = document.getElementById('new-note-author');
                const dateInp = document.getElementById('new-note-date');
                if (authorInp && !authorInp.value) {
                    const session = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getCurrentUser() : null);
                    const { a: nameA, b: nameB } = getStoryPartnerNames();
                    /* the author of a note is the person holding the phone, so the
                       name comes from the side this session is on - not from the
                       partner's name, which used to be prefilled here and made a
                       note written by one partner read as the other's. */
                    let mySide = 'A';
                    try { mySide = (typeof getMyStorySide === 'function') ? getMyStorySide() : 'A'; } catch (e) { }
                    const ownName = cleanStoryName(mySide === 'B' ? nameB : nameA);
                    authorInp.value = ownName || cleanStoryName(session && (session.displayName || session.username)) || (currentGender === 'male' ? nameA : nameB);
                }
                if (dateInp && !dateInp.value) {
                    dateInp.value = new Date().toISOString().split('T')[0];
                }
            } else {
                hideFeatureModal(m);
            }
        };

        // --- SENDER FILTER HELPERS (Partner A / Partner B / All) ---
        // Determines which partner wrote a note. New notes store a `side`
        // field; legacy notes are matched by comparing the author name.
        function getNoteSide(note) {
            if (note && (note.side === 'A' || note.side === 'B')) return note.side;
            if (note && note.author) {
                const author = String(note.author).trim().toLowerCase();
                const names = window.__zkPartnerNames || {};
                if (names.a && author.indexOf(String(names.a).toLowerCase()) > -1) return 'A';
                if (names.b && author.indexOf(String(names.b).toLowerCase()) > -1) return 'B';
            }
            return null;
        }

        function currentFilteredNotes() {
            if (noteFilter === 'all') return loveNotesList;
            return loveNotesList.filter(n => getNoteSide(n) === noteFilter);
        }

        window.setNoteFilter = function(v) {
            if (v !== 'all' && v !== 'A' && v !== 'B') v = 'all';
            noteFilter = v;
            currentNoteIndex = 0;
            updateNoteFilterUI();
            renderCurrentNote();
        };

        function updateNoteFilterUI() {
            const map = { A: 'nf-a', B: 'nf-b', all: 'nf-all' };
            Object.keys(map).forEach(k => {
                const el = document.getElementById(map[k]);
                if (!el) return;
                const on = (noteFilter === k);
                el.classList.toggle('bg-pink-100/70', on);
                el.classList.toggle('text-pink-600', on);
                el.classList.toggle('border-pink-200/70', on);
                el.classList.toggle('opacity-100', on);
                el.classList.toggle('opacity-70', !on);
                if (on) {
                    el.classList.remove('bg-white/45', 'text-pink-500', 'border-white/70');
                } else {
                    el.classList.add('bg-white/45', 'text-pink-500', 'border-white/70');
                }
            });
        }

        // Fill the switch labels with the real partner names when available.
        function applyPartnerNames(me, partner, side) {
            const rawA = (side === 'A') ? me : partner;
            const rawB = (side === 'B') ? me : partner;
            const prev = resolveSmartPartnerNames(window.__latestVaultMeta);
            const aName = cleanStoryName(rawA) || prev.a;
            const bName = cleanStoryName(rawB) || prev.b;
            window.__zkPartnerNames = { a: aName, b: bName };
            const elA = document.getElementById('nf-a-name');
            const elB = document.getElementById('nf-b-name');
            if (elA && aName) elA.innerText = String(aName).substring(0, 12);
            if (elB && bName) elB.innerText = String(bName).substring(0, 12);
            updateGenderLabel();
            if (typeof window.renderDualStory === 'function') window.renderDualStory();
            if (window.ZekraCompanion && typeof window.ZekraCompanion.refresh === 'function') window.ZekraCompanion.refresh();
        }

        function loadPartnerNames() {
            window.applySmartPartnerNames(window.__latestVaultMeta);
            try {
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getPartnerData) {
                    SanctuaryEngine.getPartnerData().then(d => {
                        if (d && (d.p1 || d.p2 || d.me)) {
                            const side = window.currentSide || 'A';
                            if (d.p1 && d.p2) {
                                applyPartnerNames(d.p1, d.p2, 'A');
                            } else {
                                applyPartnerNames(d.me, d.partner || '', side);
                            }
                        }
                    }).catch(() => {});
                }
            } catch (e) {}
        }

        /* --- tasks inside a letter ---------------------------------------
           A letter can carry a few things to do. They live on the note itself,
           so they reach the other side with the letter, and a tick is written
           back to both database paths the letter came from. */

        let draftNoteTasks = [];

        function noteEsc(t) {
            return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
                return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
            });
        }

        function renderDraftNoteTasks() {
            const box = document.getElementById('new-note-task-list');
            if (!box) return;
            box.innerHTML = draftNoteTasks.map(function (t, i) {
                return '<div class="flex items-center gap-2 bg-rose-50/60 border border-rose-100 rounded-xl px-3 py-2">'
                    + '<span class="text-[12px] font-bold text-gray-700 flex-1 text-left f-qs">' + noteEsc(t.text) + '</span>'
                    + '<button type="button" data-draft-task="' + i + '" class="w-6 h-6 rounded-full bg-white border border-rose-200 text-rose-400 text-[11px] leading-none active:scale-90">&times;</button>'
                    + '</div>';
            }).join('');
        }

        function addDraftNoteTask() {
            const inp = document.getElementById('new-note-task');
            if (!inp) return;
            const text = String(inp.value || '').trim();
            if (!text) return;
            draftNoteTasks.push({ id: 't_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 999), text: text, done: false });
            inp.value = '';
            renderDraftNoteTasks();
        }

        function renderNoteItems(note) {
            const box = document.getElementById('note-items');
            if (!box) return;
            const items = (note && Array.isArray(note.items)) ? note.items : [];
            if (!items.length) {
                box.innerHTML = '';
                box.classList.add('hidden');
                return;
            }
            box.classList.remove('hidden');
            box.innerHTML = items.map(function (it) {
                const done = !!it.done;
                return '<label style="display:flex;width:100%;align-items:flex-start;gap:8px;padding:4px 0;cursor:pointer">'
                    + '<input type="checkbox" data-note-item="' + noteEsc(it.id) + '"' + (done ? ' checked' : '')
                    + ' style="margin-top:3px;width:16px;height:16px;flex:0 0 16px;accent-color:#e65c87">'
                    + '<span style="flex:1;min-width:0;text-align:left;font-size:12.5px;font-weight:600;line-height:1.45;'
                    + (done ? 'text-decoration:line-through;color:#9ca3af' : 'color:#374151') + '">'
                    + noteEsc(it.text) + '</span></label>';
            }).join('');
        }

        async function persistNoteItems(note) {
            if (!note || !window.firebaseData) return;
            const cardId = getFeatureCardId();
            const payload = { items: Array.isArray(note.items) ? note.items : [] };
            const uKeys = (note._userKeys && note._userKeys.length) ? note._userKeys : (note.id ? [note.id] : []);
            const cKeys = (note._cardKeys && note._cardKeys.length) ? note._cardKeys : (note.id ? [note.id] : []);
            for (const k of uKeys) {
                try { await window.firebaseData.ref(`users/${cardId}/notes/${k}`).update(payload); } catch (e) { /* the other path may carry it */ }
            }
            for (const k of cKeys) {
                try { await window.firebaseData.ref(`cards/${cardId}/notes/${k}`).update(payload); } catch (e) { /* refused, nothing to do */ }
            }
        }

        window.submitNewNote = async function() {
            const author = document.getElementById('new-note-author').value.trim() || 'Anonymous';
            const date = document.getElementById('new-note-date').value || new Date().toISOString().split('T')[0];
            const content = document.getElementById('new-note-content').value.trim();
            if (!content) return alert("Please write a message! 💌");

            const cardId = getFeatureCardId();
            const side = window.currentSide || (currentGender === 'female' ? 'B' : 'A');
            const noteData = {
                author,
                date,
                text: content,
                side,
                timestamp: Date.now(),
                items: draftNoteTasks.map(function (t) { return { id: t.id, text: t.text, done: false }; })
            };

            // Optimistically show immediately
            const tempItem = { id: 'local_' + noteData.timestamp, ...noteData, _userKeys: [], _cardKeys: [] };
            loveNotesList = [tempItem, ...loveNotesList];
            currentNoteIndex = 0;
            renderCurrentNote();

            const savedKey = await safeFbWrite(cardId, 'notes', noteData, 'push');
            if (savedKey) {
                tempItem.id = savedKey;
                tempItem._userKeys.push(savedKey);
                tempItem._cardKeys.push(savedKey);
            }

            document.getElementById('new-note-content').value = '';
            draftNoteTasks = [];
            renderDraftNoteTasks();
            toggleNewNoteModal(false);
            if (navigator.vibrate) navigator.vibrate(10);
        };

        window.deleteCurrentNote = async function() {
            const list = currentFilteredNotes();
            if (!list.length) return;
            const note = list[currentNoteIndex];
            if (!note) return;

            const cardId = getFeatureCardId();
            loveNotesList = loveNotesList.filter(n => n !== note && n.id !== note.id);
            if (currentNoteIndex >= currentFilteredNotes().length) {
                currentNoteIndex = Math.max(0, currentFilteredNotes().length - 1);
            }
            renderCurrentNote();

            await safeFbDeleteItem(cardId, 'notes', note);
            if (navigator.vibrate) navigator.vibrate(10);
        };

        window.navigateNotes = function(dir) {
            const list = currentFilteredNotes();
            if (!list.length) {
                alert("No love notes in this view yet! Click 'Write a Love Note ✨' to write one 💕");
                return;
            }
            currentNoteIndex = (currentNoteIndex + dir + list.length) % list.length;
            renderCurrentNote();
        };

        window.randomNote = function() {
            const list = currentFilteredNotes();
            if (!list.length) {
                alert("No love notes in this view yet! Click 'Write a Love Note ✨' to write one 💕");
                return;
            }
            currentNoteIndex = Math.floor(Math.random() * list.length);
            renderCurrentNote();
        };

        function renderCurrentNote() {
            const authorBadge = document.getElementById('note-author-badge');
            const dateBadge = document.getElementById('note-date-badge');
            const textEl = document.getElementById('note-display-text');
            const counterEl = document.getElementById('note-counter');
            const delBtn = document.getElementById('btn-delete-note');
            const list = currentFilteredNotes();

            if (!list.length) {
                if (textEl) textEl.innerText = loveNotesList.length
                    ? "No letters in this view yet."
                    : "No letters yet. Leave a quiet note here.";
                if (authorBadge) authorBadge.innerHTML = `<i class="ri-quill-pen-line"></i> <span>Our Memories</span>`;
                if (dateBadge) dateBadge.innerText = "Today";
                if (counterEl) counterEl.innerText = "0 / 0";
                renderNoteItems(null);
                if (delBtn) { delBtn.classList.add('hidden'); delBtn.style.display = 'none'; }
                return;
            }

            if (currentNoteIndex >= list.length || currentNoteIndex < 0) currentNoteIndex = 0;
            const note = list[currentNoteIndex];
            if (textEl) textEl.innerText = note.text || '';
            renderNoteItems(note);
            /* the name as written: an uppercase transform turned QaA into QAA */
            if (authorBadge) authorBadge.innerHTML = `<i class="ri-quill-pen-line"></i> <span style="text-transform:none">${note.author || 'Sweetheart'}</span>`;
            if (dateBadge) dateBadge.innerText = note.date || '';
            if (counterEl) counterEl.innerText = `${currentNoteIndex + 1} / ${list.length}`;
            if (delBtn) { delBtn.classList.remove('hidden'); delBtn.style.display = 'flex'; }
        }

        // The composer's task field and the card's ticks. Delegated, so they
        // keep working however often the card is redrawn.
        document.addEventListener('click', function (e) {
            const add = e.target && e.target.closest && e.target.closest('#new-note-task-add');
            if (add) { e.preventDefault(); addDraftNoteTask(); return; }
            const rm = e.target && e.target.closest && e.target.closest('[data-draft-task]');
            if (rm) {
                e.preventDefault();
                const i = parseInt(rm.getAttribute('data-draft-task'), 10);
                if (!isNaN(i)) { draftNoteTasks.splice(i, 1); renderDraftNoteTasks(); }
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target && e.target.id === 'new-note-task') {
                e.preventDefault();
                addDraftNoteTask();
            }
        });
        document.addEventListener('change', function (e) {
            const cb = e.target;
            if (!cb || !cb.matches || !cb.matches('#note-items input[data-note-item]')) return;
            const list = currentFilteredNotes();
            const note = list[currentNoteIndex];
            if (!note) return;
            const id = cb.getAttribute('data-note-item');
            const items = Array.isArray(note.items) ? note.items : [];
            const item = items.find(function (x) { return x && x.id === id; });
            if (!item) return;
            item.done = !!cb.checked;
            // when it was ticked, so the plant can count what happened after a
            // reset and nothing that happened before it
            item.doneAt = item.done ? (item.doneAt || Date.now()) : 0;
            note.items = items;
            renderCurrentNote();
            persistNoteItems(note);
            // a tick is real activity: the room's plant has to hear about it
            // now, not at the next reload
            try { document.dispatchEvent(new CustomEvent('zk:note-changed', { detail: { note: note } })); } catch (err) { /* no CustomEvent */ }
            if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* no motor */ } }
        });

        function initNotesListener() {
            if (!window.firebaseData) return;
            const cardId = getFeatureCardId();
            const sources = { users: {}, cards: {} };
            const mergeNotes = () => {
                const byTs = new Map();
                const collect = (obj, sourceType) => {
                    Object.keys(obj || {}).forEach(k => {
                        const n = obj[k];
                        if (!n || !n.text) return;
                        const dedupeKey = `${n.timestamp || k}_${n.text}`;
                        if (!byTs.has(dedupeKey)) {
                            byTs.set(dedupeKey, { id: n.id || k, ...n, _userKeys: [], _cardKeys: [] });
                        }
                        const entry = byTs.get(dedupeKey);
                        if (sourceType === 'users') entry._userKeys.push(k);
                        else entry._cardKeys.push(k);
                    });
                };
                collect(sources.users, 'users');
                collect(sources.cards, 'cards');
                loveNotesList = Array.from(byTs.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                if (currentNoteIndex >= currentFilteredNotes().length) currentNoteIndex = 0;
                renderCurrentNote();
            };

            window.firebaseData.ref(`users/${cardId}/notes`).on('value', snap => {
                sources.users = snap.val() || {};
                mergeNotes();
            }, () => {});
            window.firebaseData.ref(`cards/${cardId}/notes`).on('value', snap => {
                sources.cards = snap.val() || {};
                mergeNotes();
            }, () => {});
        }

        // --- 2b. OUR FIRST DATE EDIT ENGINE (Text OR Image) ---
        let currentFirstDateMode = 'text';
        let firstDateExtraState = { mode: '', freeText: '', imageUrl: '', updatedAt: 0 };
        let firstDateUploadPromise = null;

        function getFirstDateData() {
            const vs = window.vaultState || {};
            const hasExtra = (firstDateExtraState && (firstDateExtraState.updatedAt > 0 || firstDateExtraState.mode !== ''));
            const freeText = hasExtra
                ? (firstDateExtraState.freeText || '')
                : (vs.c1note || '');
            const imageUrl = hasExtra
                ? (firstDateExtraState.imageUrl || '')
                : (vs.c1img || '');
            let mode = hasExtra
                ? (firstDateExtraState.mode || '')
                : (vs.c1mode || '');
            if (!mode) {
                mode = (imageUrl && String(imageUrl).trim()) ? 'image' : 'text';
            }
            return { mode, freeText, imageUrl };
        }

        window.renderFirstDateExtra = function() {
            const slot = document.getElementById('first-date-extra-slot');
            if (!slot) return;
            const { mode, freeText, imageUrl } = getFirstDateData();
            slot.innerHTML = '';

            if (mode === 'image' && imageUrl && String(imageUrl).trim()) {
                const frame = document.createElement('div');
                frame.className = 'w-full h-44 rounded-2xl overflow-hidden border-2 border-white shadow-sm bg-white/60';
                const img = document.createElement('img');
                img.src = String(imageUrl).trim();
                img.alt = 'Our First Date Memory';
                img.className = 'w-full h-full object-cover block';
                img.onerror = () => {
                    frame.innerHTML = '<div class="w-full h-full flex items-center justify-center text-[11px] font-bold text-pink-500 font-quicksand px-3 text-center">The picture did not load — check the link or upload it again</div>';
                };
                frame.appendChild(img);
                slot.appendChild(frame);
                slot.classList.remove('hidden');
                slot.style.display = 'block';
            } else if (mode === 'text' && freeText && String(freeText).trim()) {
                const noteBox = document.createElement('div');
                noteBox.className = 'bg-white/65 border border-white/80 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-gray-700 font-quicksand leading-relaxed shadow-2xs whitespace-pre-line';
                noteBox.innerText = String(freeText).trim();
                slot.appendChild(noteBox);
                slot.classList.remove('hidden');
                slot.style.display = 'block';
            } else {
                slot.classList.add('hidden');
                slot.style.display = 'none';
            }
        };

        window.setFirstDateMode = function(mode) {
            currentFirstDateMode = (mode === 'image') ? 'image' : 'text';
            const textBtn = document.getElementById('fd-mode-text-btn');
            const imgBtn = document.getElementById('fd-mode-image-btn');
            const textPan = document.getElementById('fd-text-panel');
            const imgPan = document.getElementById('fd-image-panel');
            const isImg = currentFirstDateMode === 'image';

            if (textBtn && imgBtn) {
                textBtn.classList.toggle('border-pink-300', !isImg);
                textBtn.classList.toggle('bg-pink-100', !isImg);
                textBtn.classList.toggle('text-pink-600', !isImg);
                textBtn.classList.toggle('border-gray-200', isImg);
                textBtn.classList.toggle('bg-white', isImg);
                textBtn.classList.toggle('text-gray-600', isImg);

                imgBtn.classList.toggle('border-pink-300', isImg);
                imgBtn.classList.toggle('bg-pink-100', isImg);
                imgBtn.classList.toggle('text-pink-600', isImg);
                imgBtn.classList.toggle('border-gray-200', !isImg);
                imgBtn.classList.toggle('bg-white', !isImg);
                imgBtn.classList.toggle('text-gray-600', !isImg);
            }
            if (textPan) {
                textPan.classList.toggle('hidden', isImg);
                textPan.style.display = isImg ? 'none' : 'block';
            }
            if (imgPan) {
                imgPan.classList.toggle('hidden', !isImg);
                imgPan.style.display = isImg ? 'block' : 'none';
            }
        };

        function updateFirstDatePreview(url) {
            const wrap = document.getElementById('first-date-img-preview-wrap');
            const img = document.getElementById('first-date-img-preview');
            if (!wrap || !img) return;
            if (url && String(url).trim()) {
                img.src = String(url).trim();
                wrap.classList.remove('hidden');
                wrap.style.display = 'block';
            } else {
                img.removeAttribute('src');
                wrap.classList.add('hidden');
                wrap.style.display = 'none';
            }
        }

        window.clearFirstDateImage = function() {
            const urlInp = document.getElementById('first-date-image-url');
            const fileInp = document.getElementById('first-date-image-file');
            const lbl = document.getElementById('first-date-file-label');
            firstDateUploadPromise = null;
            if (urlInp) urlInp.value = '';
            if (fileInp) fileInp.value = '';
            if (lbl) lbl.innerText = '📷 Tap to choose a picture from your device';
            updateFirstDatePreview('');
        };

        function bindFirstDateImageInputs() {
            const fileInp = document.getElementById('first-date-image-file');
            const urlInp = document.getElementById('first-date-image-url');
            const lbl = document.getElementById('first-date-file-label');
            const dateInp = document.getElementById('first-date-calendar-input');
            const subInp = document.getElementById('first-date-sub-input');

            if (dateInp && !dateInp.__fdBound) {
                dateInp.__fdBound = true;
                dateInp.addEventListener('change', () => {
                    if (dateInp.value && subInp) {
                        const dObj = new Date(dateInp.value + 'T00:00:00');
                        if (!isNaN(dObj.getTime())) {
                            subInp.value = dObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + ' ♡';
                        }
                    }
                });
            }

            if (urlInp && !urlInp.__fdBound) {
                urlInp.__fdBound = true;
                urlInp.addEventListener('input', () => {
                    updateFirstDatePreview(urlInp.value);
                    if (urlInp.value && urlInp.value.trim()) {
                        window.setFirstDateMode('image');
                    }
                });
            }
            if (fileInp && !fileInp.__fdBound) {
                fileInp.__fdBound = true;
                fileInp.addEventListener('change', async (e) => {
                    const file = e.target.files && e.target.files[0];
                    if (!file) return;
                    if (lbl) lbl.innerText = '⏳ Preparing the picture...';
                    window.setFirstDateMode('image');

                    let tempObjUrl = '';
                    try {
                        tempObjUrl = URL.createObjectURL(file);
                        updateFirstDatePreview(tempObjUrl);
                    } catch (e0) {}

                    firstDateUploadPromise = (async () => {
                        let uploadedUrl = '';
                        try {
                            if (typeof window.compressToBlob === 'function' && typeof window.uploadToStorage === 'function') {
                                const blob = await window.compressToBlob(file, 900, 0.72);
                                uploadedUrl = await window.uploadToStorage(blob, `first_date/${getFeatureCardId()}_${Date.now()}.jpg`);
                            }
                        } catch (err) {
                            console.warn('First Date cloud upload fallback to base64:', err);
                        }
                        if (!uploadedUrl && typeof window.compressToBase64 === 'function') {
                            try {
                                uploadedUrl = await window.compressToBase64(file, 700, 0.65);
                            } catch (e2) {
                                console.warn('First Date compressToBase64 fallback note:', e2);
                            }
                        }
                        if (!uploadedUrl && window.SanctuaryEngine && typeof SanctuaryEngine.readFileAsDataURL === 'function') {
                            try {
                                uploadedUrl = await SanctuaryEngine.readFileAsDataURL(file);
                            } catch (e3) {}
                        }
                        if (tempObjUrl) {
                            try { URL.revokeObjectURL(tempObjUrl); } catch (e4) {}
                        }
                        if (uploadedUrl) {
                            if (urlInp) urlInp.value = uploadedUrl;
                            if (lbl) lbl.innerText = '✅ ' + file.name;
                            updateFirstDatePreview(uploadedUrl);
                            window.setFirstDateMode('image');
                        } else {
                            if (lbl) lbl.innerText = '❌ The picture did not upload, try a direct link';
                        }
                        return uploadedUrl;
                    })();

                    try {
                        await firstDateUploadPromise;
                    } finally {
                        firstDateUploadPromise = null;
                    }
                });
            }
        }

        window.openFirstDateEditor = function() {
            const m = document.getElementById('modal-first-date');
            if (!m) return;
            bindFirstDateImageInputs();
            const titleInp = document.getElementById('first-date-title-input');
            const subInp = document.getElementById('first-date-sub-input');
            const dateInp = document.getElementById('first-date-calendar-input');
            const freeInp = document.getElementById('first-date-free-text');
            const urlInp = document.getElementById('first-date-image-url');
            const fileInp = document.getElementById('first-date-image-file');
            const lbl = document.getElementById('first-date-file-label');
            const walC1 = document.getElementById('wal-c1');
            const curTitle = (window.vaultState && window.vaultState.c1t) || (walC1 && walC1.querySelector('h4')?.innerText) || 'Our First Date';
            const curSubRaw = (window.vaultState && window.vaultState.c1s) || (walC1 && walC1.querySelector('p')?.innerText) || '';
            /* the card shows an invitation, not a date, until a date is set; it
               must never come back into the editor as if it were one */
            const curSub = (curSubRaw.trim() === 'Add the day it started ♡') ? '' : curSubRaw;
            const { mode, freeText, imageUrl } = getFirstDateData();

            if (titleInp) titleInp.value = curTitle;
            if (subInp) subInp.value = curSub;
            if (dateInp) {
                dateInp.value = (window.vaultState && /^\d{4}-\d{2}-\d{2}$/.test(window.vaultState.sd || ''))
                    ? window.vaultState.sd
                    : '';
            }
            if (freeInp) freeInp.value = freeText || '';
            if (urlInp) urlInp.value = imageUrl || '';
            if (fileInp) fileInp.value = '';
            if (lbl) lbl.innerText = imageUrl ? '📷 Tap to choose a new picture' : '📷 Tap to choose a picture from your device';
            updateFirstDatePreview(imageUrl || '');
            window.setFirstDateMode(mode);
            showFeatureModal(m);
        };

        window.closeFirstDateEditor = function() {
            hideFeatureModal(document.getElementById('modal-first-date'));
        };

        window.saveFirstDateSubmit = async function() {
            if (firstDateUploadPromise) {
                try { await firstDateUploadPromise; } catch (e) {}
            }
            const title = (document.getElementById('first-date-title-input')?.value || '').trim() || 'Our First Date';
            const sub = (document.getElementById('first-date-sub-input')?.value || '').trim();
            const calDate = document.getElementById('first-date-calendar-input')?.value || '';
            const freeText = (document.getElementById('first-date-free-text')?.value || '').trim();
            const imageUrl = (document.getElementById('first-date-image-url')?.value || '').trim();
            const mode = currentFirstDateMode === 'image' ? 'image' : 'text';

            let finalSub = sub;
            if (!finalSub && calDate) {
                const dObj = new Date(calDate + 'T00:00:00');
                if (!isNaN(dObj.getTime())) {
                    finalSub = dObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + ' ♡';
                }
            }
            if (!finalSub) finalSub = 'Add the day it started ♡';

            if (mode === 'image' && !imageUrl) {
                alert('⚠️ Choose a picture or paste a link first, or switch to free text.');
                return;
            }

            /* The card's whole point is the day, and the counter reads it. Without
               a date nothing was saved and the counter stayed at 0, while the
               message said it had been saved. Refuse, and say what is missing. */
            const knownStartDate = (window.vaultState && /^\d{4}-\d{2}-\d{2}$/.test(window.vaultState.sd || ''))
                ? window.vaultState.sd : '';
            if (!calDate && !knownStartDate) {
                const dateField = document.getElementById('first-date-calendar-input');
                if (dateField) {
                    try { dateField.focus({ preventScroll: false }); } catch (e) {}
                    try { dateField.scrollIntoView({ block: 'center' }); } catch (e) {}
                }
                alert('⚠️ Pick the day it started first. The counter stays at 0 until you do, so nothing was saved.');
                return;
            }

            firstDateExtraState = { mode, freeText, imageUrl, updatedAt: Date.now() };
            const cardId = getFeatureCardId();

            if (window.vaultState) {
                window.vaultState.c1t = title;
                window.vaultState.c1s = finalSub;
                window.vaultState.c1mode = mode;
                window.vaultState.c1note = freeText;
                window.vaultState.c1img = imageUrl;
                if (calDate) {
                    window.vaultState.sd = calDate;
                    window.vaultState.sdUpdatedAt = Date.now();
                }
            }

            const walC1 = document.getElementById('wal-c1');
            if (walC1) {
                const titleEl = walC1.querySelector('h4');
                if (titleEl) titleEl.innerText = title;
                const subEl = walC1.querySelector('p');
                if (subEl) subEl.innerText = finalSub;
            }
            window.renderFirstDateExtra();

            const admT = document.getElementById('vaultState-c1t');
            if (admT) admT.value = title;
            const admS = document.getElementById('vaultState-c1s');
            if (admS) admS.value = finalSub;
            const admSd = document.getElementById('vaultState-sd');
            if (admSd && calDate) admSd.value = calDate;
            const admStartSd = document.getElementById('admin-start-date-input');
            if (admStartSd && calDate) admStartSd.value = calDate;
            if (calDate && typeof window.updateDaysTogetherCounter === 'function') {
                window.updateDaysTogetherCounter(calDate);
            }

            if (typeof window.svDB === 'function') window.svDB(true);
            /* The memory is written first, on its own. Writing it wakes the vault
               listener, which reloads users/<vault>/data into the room. While that
               reload and the vault push ran side by side, the reloaded copy (the
               old title, the old start date) was the one the push carried, so the
               card and the days counter went back to what they were before the
               save. Write the memory, put these values back on the room, then push
               once. */
            await safeFbWrite(cardId, 'first_date', { title, subtitle: finalSub, date: calDate || '', ...firstDateExtraState }, 'set');
            if (window.vaultState) {
                window.vaultState.c1t = title;
                window.vaultState.c1s = finalSub;
                window.vaultState.c1mode = mode;
                window.vaultState.c1note = freeText;
                window.vaultState.c1img = imageUrl;
                if (calDate) {
                    window.vaultState.sd = calDate;
                    window.vaultState.sdUpdatedAt = Date.now();
                }
            }
            if (typeof window.pushToCloud === 'function') await window.pushToCloud();
            if (walC1) {
                const titleEl = walC1.querySelector('h4');
                if (titleEl) titleEl.innerText = title;
                const subEl = walC1.querySelector('p');
                if (subEl) subEl.innerText = finalSub;
            }
            if (calDate && typeof window.updateDaysTogetherCounter === 'function') {
                window.updateDaysTogetherCounter(calDate);
            }
            closeFirstDateEditor();
            alert("✅ First date details saved. 💕");
        };

        function initFirstDateListener() {
            if (!window.firebaseData) return;
            const cardId = getFeatureCardId();
            let latestTs = 0;
            const onFdSnap = snap => {
                const val = snap.val();
                if (!val || typeof val !== 'object') return;
                if ((val.updatedAt || 0) < latestTs) return;
                latestTs = val.updatedAt || 1;
                firstDateExtraState = {
                    mode: val.mode || ((val.imageUrl && String(val.imageUrl).trim()) ? 'image' : 'text'),
                    freeText: val.freeText || '',
                    imageUrl: val.imageUrl || '',
                    updatedAt: latestTs
                };
                if (window.vaultState) {
                    if (val.title) window.vaultState.c1t = val.title;
                    if (val.subtitle) window.vaultState.c1s = val.subtitle;
                    if (val.date && (!window.vaultState.sd || (val.updatedAt || 0) > (window.vaultState.sdUpdatedAt || 0))) {
                        window.vaultState.sd = val.date;
                        if (typeof window.updateDaysTogetherCounter === 'function') {
                            window.updateDaysTogetherCounter(val.date);
                        }
                    }
                    window.vaultState.c1mode = firstDateExtraState.mode;
                    window.vaultState.c1note = firstDateExtraState.freeText;
                    window.vaultState.c1img = firstDateExtraState.imageUrl;
                    try {
                        const dbKey = 'ZK_VX_' + ((typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getCurrentUser()?.id) || 'guest');
                        localStorage.setItem(dbKey, JSON.stringify(window.vaultState));
                    } catch (e) {}
                }
                const walC1 = document.getElementById('wal-c1');
                if (walC1) {
                    const titleEl = walC1.querySelector('h4');
                    if (titleEl && val.title) titleEl.innerText = val.title;
                    const subEl = walC1.querySelector('p');
                    if (subEl && val.subtitle) subEl.innerText = val.subtitle;
                }
                window.renderFirstDateExtra();
            };
            const logErr = (err) => { console.warn('first_date listener error:', err && err.message); };
            window.firebaseData.ref(`users/${cardId}/first_date`).on('value', onFdSnap, logErr);
            window.firebaseData.ref(`cards/${cardId}/first_date`).on('value', onFdSnap, logErr);
        }

        // --- 3. OUR NEXT MEMORY (FUTURE PLANS) ENGINE ---
        window.togglePlanForm = function() {
            const f = document.getElementById('plan-add-form');
            if (f) f.classList.toggle('hidden');
        };

        window.selectPlanCat = function(el, cat, icon) {
            selectedPlanCategory = cat;
            selectedPlanIcon = icon;
            document.querySelectorAll('.plan-cat-btn').forEach(b => {
                b.classList.remove('border-pink-300', 'bg-pink-100', 'text-pink-600');
                b.classList.add('border-gray-200', 'bg-white', 'text-gray-600');
            });
            el.classList.add('border-pink-300', 'bg-pink-100', 'text-pink-600');
            el.classList.remove('border-gray-200', 'bg-white', 'text-gray-600');
        };

        window.submitNewPlan = async function() {
            const inp = document.getElementById('new-plan-input');
            const text = inp ? inp.value.trim() : '';
            if (!text) return alert("Please enter your plan! ✨");

            const cardId = getFeatureCardId();
            const session = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getCurrentUser() : null);
            /* Who added the plan is the person at the keyboard. The vault's own
               two names and the side they are signed in on decide it, so a stored
               name that belongs to the other partner cannot label their plan. */
            const planNames = (typeof getStoryPartnerNames === 'function') ? getStoryPartnerNames() : { a: '', b: '' };
            const planMySide = (typeof getMyStorySide === 'function') ? getMyStorySide() : String(window.currentSide || 'A').toUpperCase();
            const planVaultName = cleanStoryName(planMySide === 'B' ? planNames.b : planNames.a);
            const planNameIsPlaceholder = !planVaultName || planVaultName === 'My Love' || planVaultName === 'Beloved';
            const planAuthor = (!planNameIsPlaceholder ? planVaultName : '')
                || cleanStoryName(window.currentPartnerName)
                || cleanStoryName(session && (session.displayName || session.username))
                || '';
            const planData = {
                text,
                category: selectedPlanCategory,
                icon: selectedPlanIcon,
                completed: false,
                timestamp: Date.now(),
                createdBy: planAuthor
            };

            const tempPlan = { id: 'local_' + planData.timestamp, ...planData, _userKeys: [], _cardKeys: [] };
            futurePlansList = [tempPlan, ...futurePlansList];
            renderPlansList();

            const savedKey = await safeFbWrite(cardId, 'future_plans', planData, 'push');
            if (savedKey) {
                tempPlan.id = savedKey;
                tempPlan._userKeys.push(savedKey);
                tempPlan._cardKeys.push(savedKey);
            }

            if (inp) inp.value = '';
            togglePlanForm();
        };

        window.togglePlanDone = async function(planObj, currentStatus) {
            const cardId = getFeatureCardId();
            const newStatus = !currentStatus;
            const item = typeof planObj === 'object' ? planObj : futurePlansList.find(p => p.id === planObj);
            if (item) {
                item.completed = newStatus;
                renderPlansList();
                const userKeys = (item._userKeys && item._userKeys.length) ? item._userKeys : [item.id];
                const cardKeys = (item._cardKeys && item._cardKeys.length) ? item._cardKeys : [item.id];
                for (const k of userKeys) {
                    if (!k || String(k).startsWith('local_')) continue;
                    try { await window.firebaseData.ref(`users/${cardId}/future_plans/${k}/completed`).set(newStatus); } catch(e) {}
                }
                for (const k of cardKeys) {
                    if (!k || String(k).startsWith('local_')) continue;
                    try { await window.firebaseData.ref(`cards/${cardId}/future_plans/${k}/completed`).set(newStatus); } catch(e) {}
                }
            }
            if (navigator.vibrate) navigator.vibrate(8);
        };

        window.deletePlan = async function(planObj) {
            if (!planObj) return;
            const cardId = getFeatureCardId();
            futurePlansList = futurePlansList.filter(p => p !== planObj && p.id !== planObj.id);
            renderPlansList();
            await safeFbDeleteItem(cardId, 'future_plans', planObj);
            if (navigator.vibrate) navigator.vibrate(10);
        };

        function renderPlansList() {
            const container = document.getElementById('plans-list-container');
            if (!container) return;
            if (!futurePlansList.length) {
                container.innerHTML = `<div class="text-center py-4 text-xs text-gray-400 f-qs">No plans added yet.</div>`;
                if (window.ZekraCompanion && typeof window.ZekraCompanion.refresh === 'function') window.ZekraCompanion.refresh();
                return;
            }

            container.innerHTML = '';
            futurePlansList.forEach(p => {
                const item = document.createElement('div');
                item.dataset.planId = p.id || `${p.timestamp || ''}_${p.text || ''}`;
                item.className = `p-3 rounded-2xl border transition-all flex flex-col gap-1.5 cursor-pointer ${p.completed ? 'bg-pink-50/40 border-pink-200/50 opacity-70' : 'bg-white/80 border-gray-100 hover:border-pink-200 shadow-xs'}`;
                item.onclick = () => togglePlanDone(p, p.completed);

                const left = document.createElement('div');
                left.className = 'flex items-center gap-2 shrink-0';
                left.innerHTML = `
                    <span class="text-sm w-6 h-6 rounded-full flex items-center justify-center ${p.completed ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}">
                        ${p.completed ? '✔️' : '○'}
                    </span>
                    <span class="text-[10px] bg-pink-50 text-pink-600 px-2 py-0.5 rounded-full font-bold font-quicksand">${p.icon || '🚗'} ${p.category || 'Plan'}</span>
                `;

                const right = document.createElement('div');
                right.className = 'flex items-center gap-2 min-w-0 flex-1';

                const textSpan = document.createElement('span');
                textSpan.className = `text-xs font-bold font-quicksand ${p.completed ? 'line-through text-gray-400' : 'text-gray-800'}`;
        /* his own entries have to be readable on a phone: two lines, then
           an ellipsis, instead of one clipped line at 155px */
        textSpan.style.cssText = 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;overflow-wrap:anywhere;line-height:1.45;max-width:100%';
                textSpan.innerText = p.text || '';

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.title = 'Delete the plan';
                delBtn.className = 'plan-del-btn relative z-20 shrink-0 w-7 h-7 rounded-full bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 flex items-center justify-center transition-all active:scale-90 cursor-pointer';
                delBtn.style.minHeight = '28px';
                delBtn.style.minWidth = '28px';
                delBtn.innerHTML = '<i class="ri-delete-bin-line text-xs pointer-events-none"></i>';
                delBtn.onclick = (ev) => {
                    ev.stopPropagation();
                    ev.preventDefault();
                    window.deletePlan(p);
                };

                /* the chips and the delete button take the top row, and the
                   words get the full width underneath: on a phone the old
                   single row left about 150px for the text and cut his own
                   entries off mid-word */
                const topRow = document.createElement('div');
                topRow.className = 'flex items-center justify-between gap-2 w-full';
                topRow.appendChild(left);
                topRow.appendChild(delBtn);
                item.appendChild(topRow);
                item.appendChild(textSpan);
                container.appendChild(item);
            });
            if (window.ZekraCompanion && typeof window.ZekraCompanion.refresh === 'function') window.ZekraCompanion.refresh();
        }

        function initPlansListener() {
            if (!window.firebaseData) return;
            const cardId = getFeatureCardId();
            const sources = { users: {}, cards: {} };
            const mergePlans = () => {
                const byKey = new Map();
                const collect = (obj, sourceType) => {
                    Object.keys(obj || {}).forEach(k => {
                        const p = obj[k];
                        if (!p || !p.text) return;
                        const dedupeKey = p.id || `${p.timestamp || k}_${p.text}`;
                        if (!byKey.has(dedupeKey)) {
                            byKey.set(dedupeKey, { id: p.id || k, ...p, _userKeys: [], _cardKeys: [] });
                        }
                        const entry = byKey.get(dedupeKey);
                        if (sourceType === 'users') entry._userKeys.push(k);
                        else entry._cardKeys.push(k);
                    });
                };
                collect(sources.users, 'users');
                collect(sources.cards, 'cards');
                futurePlansList = Array.from(byKey.values()).sort((a,b) => (a.completed === b.completed ? (b.timestamp||0) - (a.timestamp||0) : a.completed ? 1 : -1));
                renderPlansList();
            };

            window.firebaseData.ref(`users/${cardId}/future_plans`).on('value', snap => {
                sources.users = snap.val() || {};
                mergePlans();
            }, () => {});
            window.firebaseData.ref(`cards/${cardId}/future_plans`).on('value', snap => {
                sources.cards = snap.val() || {};
                mergePlans();
            }, () => {});
        }

        // --- 🔀 SECTION ORDER & LAYOUT ENGINE ---
        const SECTION_DEFS = {
            'msc': { name: 'Our Song 🎵', desc: 'The song and music player', icon: 'ri-music-2-line' },
            'gal': { name: 'Our Moments 📸', desc: 'Photo and memory cards', icon: 'ri-gallery-line' },
            'stt': { name: 'Daily Msg & Days ⏳', desc: 'The daily message and the day counter', icon: 'ri-calendar-line' },
            'qts': { name: 'What We Feel 💬', desc: 'Our words and feelings', icon: 'ri-chat-quote-line' },
            'vibe': { name: 'Heartbeats in Sync 💫', desc: 'Mood and live heartbeat', icon: 'ri-heart-pulse-line' },
            'notes': { name: 'Our Love Letters 💌', desc: 'The love letters box', icon: 'ri-mail-heart-line' },
            'memory': { name: 'Our Next Memory ✨', desc: 'Plans and wishes', icon: 'ri-sparkling-line' },
            'first_date': { name: 'Our First Date 💕', desc: 'The first date card', icon: 'ri-heart-3-fill' }
        };
        const DEFAULT_SECTION_ORDER = ['msc', 'gal', 'stt', 'qts', 'vibe', 'notes', 'memory', 'first_date'];

        window.getCurrentSectionOrder = function() {
            let order = null;
            if (window.vaultState && Array.isArray(window.vaultState.sectionOrder) && window.vaultState.sectionOrder.length) {
                order = [...window.vaultState.sectionOrder];
            } else {
                const cardId = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getActiveUID() : null) || window.currentUser || 'global';
                try {
                    const local = localStorage.getItem('zekra_section_order_' + cardId) || localStorage.getItem('zekra_section_order');
                    if (local) {
                        const parsed = JSON.parse(local);
                        if (Array.isArray(parsed) && parsed.length) order = parsed;
                    }
                } catch(e) {}
            }
            if (!order || !order.length) order = [...DEFAULT_SECTION_ORDER];
            // Ensure all 8 default keys are included
            DEFAULT_SECTION_ORDER.forEach(k => {
                if (!order.includes(k)) order.push(k);
            });
            return order;
        };

        window.applySectionOrder = function(orderList) {
            const dZone = document.getElementById('d-zone');
            if (!dZone) return;
            const order = (Array.isArray(orderList) && orderList.length) ? orderList : window.getCurrentSectionOrder();
            const fullList = [...order];
            DEFAULT_SECTION_ORDER.forEach(k => {
                if (!fullList.includes(k)) fullList.push(k);
            });

            fullList.forEach((k, idx) => {
                const sec = dZone.querySelector(`[data-k="${k}"]`);
                if (sec) {
                    sec.style.order = (idx + 1).toString();
                    dZone.appendChild(sec);
                    if (window.vaultState) {
                        if (!window.vaultState.o) window.vaultState.o = {};
                        window.vaultState.o[k] = idx + 1;
                    }
                }
            });
            // After any reorder the vibe grid must stay populated & clickable.
            ensureVibeGridPopulated();
        };

        let tempSectionOrder = [];

        window.renderSectionOrderAdminUI = function(fromSaved = false) {
            const container = document.getElementById('admin-section-order-list');
            if (!container) return;
            if (fromSaved || !tempSectionOrder || !tempSectionOrder.length) {
                tempSectionOrder = window.getCurrentSectionOrder();
            }

            container.innerHTML = '';
            tempSectionOrder.forEach((k, idx) => {
                const def = SECTION_DEFS[k] || { name: k, desc: '', icon: 'ri-layout-grid-line' };
                const isFirst = idx === 0;
                const isLast = idx === tempSectionOrder.length - 1;

                const row = document.createElement('div');
                row.className = 'flex items-center justify-between p-3.5 bg-gray-50 hover:bg-pink-50/50 rounded-[20px] border border-gray-100 transition-all shadow-xs';
                row.innerHTML = `
                    <div class="flex items-center gap-3">
                        <span class="w-6 h-6 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xs font-black font-quicksand">
                            ${idx + 1}
                        </span>
                        <div class="text-left">
                            <h4 class="text-xs font-black text-gray-800 flex items-center gap-1.5 font-quicksand">
                                <i class="${def.icon} text-pink-500"></i> ${def.name}
                            </h4>
                            <p class="text-[10px] text-gray-400 font-quicksand">${def.desc}</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="window.moveSectionOrder(${idx}, -1)" ${isFirst ? 'disabled' : ''}
                            class="w-8 h-8 rounded-full flex items-center justify-center border text-xs font-bold transition-all ${isFirst ? 'opacity-30 border-gray-200 text-gray-300 cursor-not-allowed' : 'bg-white hover:bg-pink-100 border-gray-200 text-gray-700 shadow-xs active:scale-90 cursor-pointer'}">
                            ▲
                        </button>
                        <button type="button" onclick="window.moveSectionOrder(${idx}, 1)" ${isLast ? 'disabled' : ''}
                            class="w-8 h-8 rounded-full flex items-center justify-center border text-xs font-bold transition-all ${isLast ? 'opacity-30 border-gray-200 text-gray-300 cursor-not-allowed' : 'bg-white hover:bg-pink-100 border-gray-200 text-gray-700 shadow-xs active:scale-90 cursor-pointer'}">
                            ▼
                        </button>
                    </div>
                `;
                container.appendChild(row);
            });
        };

        window.moveSectionOrder = function(index, direction) {
            const newIndex = index + direction;
            if (newIndex < 0 || newIndex >= tempSectionOrder.length) return;
            const temp = tempSectionOrder[index];
            tempSectionOrder[index] = tempSectionOrder[newIndex];
            tempSectionOrder[newIndex] = temp;
            
            // Re-render UI list showing swapped order
            window.renderSectionOrderAdminUI(false);
            // Apply live preview to dZone immediately
            window.applySectionOrder(tempSectionOrder);
            if (navigator.vibrate) navigator.vibrate(10);
        };

        window.saveSectionOrder = async function() {
            if (!Array.isArray(tempSectionOrder) || !tempSectionOrder.length) return;
            const newOrder = [...tempSectionOrder];
            if (window.vaultState) {
                window.vaultState.sectionOrder = [...newOrder];
                if (!window.vaultState.o) window.vaultState.o = {};
                newOrder.forEach((k, idx) => { window.vaultState.o[k] = idx + 1; });
            }
            const cardId = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getActiveUID() : null) || window.currentUser || 'global';
            
            // 1. Save locally
            try {
                localStorage.setItem('zekra_section_order_' + cardId, JSON.stringify(newOrder));
                localStorage.setItem('zekra_section_order', JSON.stringify(newOrder));
            } catch(e) {}
            if (typeof svDB === 'function') svDB();

            // 2. Apply instantly to DOM
            window.applySectionOrder(newOrder);

            // 3. Save to Firebase independently
            if (window.firebaseData) {
                try {
                    await window.firebaseData.ref(`users/${cardId}/settings/section_order`).set(newOrder);
                } catch(e) {
                    console.warn("Section order users/ save note:", e.message);
                }
                try {
                    await window.firebaseData.ref(`cards/${cardId}/section_order`).set(newOrder);
                } catch(e) {
                    console.warn("Section order cards/ save note:", e.message);
                }
            }

            alert("✅ The section order is saved.");
            if (typeof closeAdminPanel === 'function') closeAdminPanel();
        };

        window.resetSectionOrder = function() {
            if (!confirm("Restore the default order for every section?")) return;
            tempSectionOrder = [...DEFAULT_SECTION_ORDER];
            window.renderSectionOrderAdminUI(false);
            window.saveSectionOrder();
        };

        function initSectionOrderListener() {
            if (!window.firebaseData) return;
            const cardId = (typeof SanctuaryEngine !== 'undefined' ? SanctuaryEngine.getActiveUID() : null) || window.currentUser || 'global';
            window.firebaseData.ref(`cards/${cardId}/section_order`).on('value', snap => {
                const order = snap.val();
                if (order && Array.isArray(order) && order.length) {
                    if (window.vaultState) window.vaultState.sectionOrder = order;
                    tempSectionOrder = [...order];
                    window.applySectionOrder(order);
                }
            }, () => {});
            window.firebaseData.ref(`users/${cardId}/settings/section_order`).on('value', snap => {
                const order = snap.val();
                if (order && Array.isArray(order) && order.length) {
                    if (window.vaultState) window.vaultState.sectionOrder = order;
                    tempSectionOrder = [...order];
                    window.applySectionOrder(order);
                }
            }, () => {});
        }

        function ensureFirebaseReady(cb) {
            const runWithAuth = () => {
                const cardId = getFeatureCardId();
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                    let fired = false;
                    const done = () => { if (!fired) { fired = true; cb(); } };
                    const t = setTimeout(done, 2500);
                    SanctuaryEngine.ensureAuth(cardId).then(() => {
                        clearTimeout(t);
                        done();
                    }).catch(() => {
                        clearTimeout(t);
                        done();
                    });
                } else {
                    cb();
                }
            };
            if (window.firebaseData) {
                runWithAuth();
            } else {
                let attempts = 0;
                const timer = setInterval(() => {
                    attempts++;
                    if (window.firebaseData) {
                        clearInterval(timer);
                        runWithAuth();
                    } else if (attempts > 30) {
                        clearInterval(timer);
                    }
                }, 200);
            }
        }

        // --- INITIALIZATION ---
        // Run eagerly: if the document already finished parsing (e.g. cached/edge
        // cases where DOMContentLoaded already fired), run now instead of waiting.
        function initFeatures() {
            loadLocalStories();
            window.renderDualStory();
            window.renderFirstDateExtra();
            bindFirstDateImageInputs();
            updateGenderLabel();
            renderVibeButtons();
            ensureVibeGridPopulated();
            loadPartnerNames();
            updateNoteFilterUI();
            watchSectionZone();
            fixLazyImageDims();
            ensureFirebaseReady(() => {
                initStoriesListener();
                initVibeListeners();
                initNotesListener();
                initFirstDateListener();
                initPlansListener();
                initSectionOrderListener();
                if (typeof window.loadJournalData === 'function') window.loadJournalData();
            });
            window.applySectionOrder();
            window.renderSectionOrderAdminUI(true);
        }
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initFeatures);
        } else {
            initFeatures();
        }

        // Hook after buildUI runs
        const origBuildUICore = window._buildUICore;
        if (typeof origBuildUICore === 'function') {
            window._buildUICore = function() {
                origBuildUICore.apply(this, arguments);
                renderPlansList();
                window.applySectionOrder();
                if (window.ZekraCompanion && typeof window.ZekraCompanion.refresh === 'function') window.ZekraCompanion.refresh();
            };
        }
    })();
