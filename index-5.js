/* The room's controls are dimmed until this file is running. */
document.documentElement.classList.remove('zk-waiting');

// --- [CRITICAL] SESSION GUARD & DATA ISOLATION ---
        (function () {
            /* Storage can be refused outright (privacy browser, embed, sandboxed
               frame). That used to throw here and stop the room before it drew;
               a session id that lives only for this page is still a session id. */
            var id = 'SESS_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            try {
                if (!sessionStorage.getItem('ZEKRA_SESSION_ID')) {
                    sessionStorage.setItem('ZEKRA_SESSION_ID', id);
                }
                id = sessionStorage.getItem('ZEKRA_SESSION_ID') || id;
            } catch (e) { }
            window.ZEKRA_SESSION_ID = id;
            console.log("🛡️ ZEKRA SESSION ACTIVE: " + window.ZEKRA_SESSION_ID);
        })();

        // GLOBAL PROXY FOR LEGACY CALLS
        async function saveUserCard(id, data) {
            if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.saveCard) {
                // Delegation to Engine (Isolation handled in sanctuary-engine.js)
                return await SanctuaryEngine.saveCard(id, data);
            }
        }

        // --- SESSION ISOLATION & LOCAL AUTO-SAVE ---
        const AUTO_SAVE_KEY = `zekra_draft_${window.ZEKRA_SESSION_ID}`;

        function triggerAutoSave() {
            try {
                const state = serializeProject();
                localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(state));
                // Signed-in customers also get the draft saved to their account,
                // so it follows them to another device.
                if (window.ZekraAccount && window.ZekraAccount.saveDraft) {
                    window.ZekraAccount.saveDraft(state);
                }
                console.log("Session Auto-Save Success");
            } catch (e) { console.warn("Auto-save failed:", e); }
        }

        /* Where the saved work comes back. The old block read a field that does
           not exist (#in-name) and called a function that does not exist
           (updateName), and it ran at page load, which is before the studio
           wipes its own fields when it opens. So the draft is applied here, on
           open, from the freshest copy, and the fields that exist are the ones
           the account-draft path below already uses. */
        let accountDraft = null;

        function applySavedDraft() {
            let draft = null;
            try {
                const raw = localStorage.getItem(AUTO_SAVE_KEY);
                if (raw) draft = JSON.parse(raw);
            } catch (e) { }
            if (!draft) draft = accountDraft;
            if (!draft) return;
            const a = draft.sideA || {};
            const b = draft.sideB || {};
            const set = (id, value) => {
                const el = document.getElementById(id);
                if (el && value) el.value = value;
            };
            set('studio-header', a.header);
            set('studio-name', a.name);
            set('studio-date', a.date);
            set('studio-addr', a.addr);
            set('studio-date-b', b.date);
            set('studio-message-b', b.message);
            if (b.spotify && b.spotify.link) set('studio-spotify-url', b.spotify.link);
            if (b.qr && b.qr.link) set('studio-qr-url', b.qr.link);
            if (typeof updateLivePreview === 'function') updateLivePreview();
            /* the back of the card has its own painter, so the message and the
               back date are not on the card without this */
            if (typeof updateSideBPreview === 'function') updateSideBPreview();
            console.log("Draft restored into the studio.");
        }

        /* Typing is work. Nothing saved it until a photo upload or the checkout,
           so a name typed and a tab closed was gone. */
        let autoSaveTimer = null;
        function scheduleAutoSave() {
            clearTimeout(autoSaveTimer);
            autoSaveTimer = setTimeout(() => { try { triggerAutoSave(); } catch (e) { } }, 700);
        }
        function watchStudioFields() {
            ['studio-header', 'studio-name', 'studio-date', 'studio-addr',
                'studio-date-b', 'studio-message-b', 'studio-spotify-url', 'studio-qr-url']
                .forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.addEventListener('input', scheduleAutoSave);
                });
        }
        window.addEventListener('load', watchStudioFields);

        // Signed-in customers: if this device has no local draft, pull the one
        // saved to their account so they can carry on where they left off.
        async function loadAccountDraft() {
            if (!window.ZekraAccount || !window.ZekraAccount.loadDraft) return;
            if (localStorage.getItem(AUTO_SAVE_KEY)) return;
            try {
                const draft = await window.ZekraAccount.loadDraft();
                if (!draft) return;
                /* kept for the studio to apply when it opens, the same way the
                   local draft is, so opening the studio cannot wipe it */
                accountDraft = draft;
                console.log("Account draft ready.");
            } catch (e) { console.warn("Account draft restore skipped:", e); }
        }

        window.addEventListener('load', loadAccountDraft);

        // --- GLOBAL STATE ---
        // - [x] Dual Card "Mirror Effect" System
        // - [x] Add Toggle UI (Boyfriend/Girlfriend Buttons) to Studio
        // - [x] Implement `activeVersion` State Management
        // - [x] Code `captureState` & `loadState` for manifest restoration
        // - [x] Implement `switchVersion` with Automatic Mirroring Logic
        // - [x] Add Finalization Checkmarks & Theme Auto-Flip
        // - [/] Update Submission Logic (Validation & Dual-Packaging)
        let designDraft = { theme: 'theme-clear-pro', stickers: [] };
        let activeVersion = 'bf';
        let versionStates = { bf: null, gf: null };
        let isTemplateMode = false;

        function resetStudioState() {
            console.log("🧼 Wiping Studio State for Fresh Design...");

            // 1. Reset Version States & Data
            versionStates = { bf: null, gf: null };
            activeVersion = 'bf';

            // 2. Clear All Standard Inputs
            const inputs = ['studio-header', 'studio-name', 'studio-date', 'studio-addr', 'studio-header-label'];
            inputs.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });

            // 3. Clear Canvas Layers (Fix Task 5: Memory Management)
            const canvases = ['drawing-layer', 'drawing-layer-back'];
            canvases.forEach(id => {
                const canvas = document.getElementById(id);
                if (canvas) {
                    const ctx = canvas.getContext('2d');
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.beginPath(); // Essential for GPU path reset
                }
            });

            // 4. Reset Photos & QR
            const photo = document.getElementById('canvas-img');
            if (photo) {
                photo.removeAttribute('src');
                photo.style.opacity = '0';
            }
            const photoOverlay = document.getElementById('canvas-avatar-container');
            if (photoOverlay) {
                const icon = photoOverlay.querySelector('i');
                if (icon) icon.style.display = 'flex';
            }

            // 5. Remove any dynamic stickers
            document.querySelectorAll('.draggable-item').forEach(item => {
                if (item.id && item.id.startsWith('sticker-')) {
                    item.remove();
                }
            });

            // 6. Reset Side B specific toggles
            ['canvas-spotify-container', 'canvas-qr-container', 'canvas-date-line', 'canvas-message-box'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });

            // 7. Reset Version Indicators
            document.querySelectorAll('.bf-check, .gf-check').forEach(el => el.classList.add('hidden'));

            // 8. Refresh Preview
            if (typeof updateLivePreview === 'function') updateLivePreview();

            // 9. Aggressive Canvas Reset (Pure White Default)
            const liveCanvas = document.getElementById('live-canvas');
            const liveCanvasBack = document.getElementById('live-canvas-back');
            if (liveCanvas) {
                liveCanvas.style.backgroundImage = 'none';
                liveCanvas.style.backgroundColor = '#ffffff';
                liveCanvas.className = liveCanvas.className.replace(/\btheme-[^\s]+\b/g, '');
                liveCanvas.classList.add('theme-clear-pro');
            }
            if (liveCanvasBack) {
                liveCanvasBack.style.backgroundImage = 'none';
                liveCanvasBack.style.backgroundColor = '#ffffff';
                liveCanvasBack.className = liveCanvasBack.className.replace(/\btheme-[^\s]+\b/g, '');
                liveCanvasBack.classList.add('theme-clear-pro-back');
            }

            // 10. Firebase Storage Check
            if (firebase && firebase.storage) {
                console.log("📂 Firebase Storage Ready for Uploads.");
            }
        }

        let canvas, ctx;
        let isDrawing = false;
        let activeBrush = '#000000';
        let brushSize = 4;
        let brushOpacity = 1;
        let brushMode = 'draw';
        let activeSticker = null;
        let interactionMode = 'drag'; // 'drag' or 'draw'

        let isPanningBg = false;
        let bgPosX = 50, bgPosY = 50, bgScale = 100;
        let photoX = 50, photoY = 50, photoScale = 100, photoRot = 0;
        const MAX_ZOOM = 500, MIN_ZOOM = 10;

        // --- CORE UI ---
        function switchTab(tabId) {
            const btns = document.querySelectorAll('.tab-btn');
            const contents = document.querySelectorAll('.tab-content');
            
            if (btns.length === 0 || contents.length === 0) return;

            btns.forEach(btn => {
                if (btn) {
                    btn.classList.toggle('active', btn.id === 'tab-' + tabId);
                    btn.classList.toggle('text-slate-400', btn.id !== 'tab-' + tabId);
                }
            });
            contents.forEach(content => {
                if (content) {
                    content.style.display = (content.id === 'content-' + tabId) ? 'block' : 'none';
                }
            });
        }

        // --- DUAL VERSION LOGIC (MIRROR SYSTEM) ---
        function captureState() {
            // Pack everything including canvas drawings & draggable positions
            return {
                timestamp: new Date().getTime(),
                inputs: {
                    header: document.getElementById('studio-header').value,
                    name: document.getElementById('studio-name').value,
                    date: document.getElementById('studio-date').value,
                    addr: document.getElementById('studio-addr').value,
                    dateB: document.getElementById('studio-date-b').value,
                    messageB: document.getElementById('studio-message-b').value,
                    spotifyUrl: document.getElementById('studio-spotify-url').value,
                    qrUrl: document.getElementById('studio-qr-url').value,
                    font: document.getElementById('font-selector').value
                },
                styles: {
                    theme: designDraft.theme,
                    avatarColor: document.getElementById('canvas-avatar-container').style.borderColor,
                    spotifyColor: document.getElementById('svg-spotify-logo').style.fill,
                    qrColor: document.getElementById('svg-qr-placeholder').style.fill,
                    qrBg: document.getElementById('canvas-qr-container').style.backgroundColor
                },
                draggables: Array.from(document.querySelectorAll('.draggable-item')).map(el => ({
                    id: el.id,
                    x: el.getAttribute('data-x') || 0,
                    y: el.getAttribute('data-y') || 0,
                    angle: el.getAttribute('data-angle') || 0,
                    scale: el.getAttribute('data-scale') || 1,
                    w: el.style.width,
                    h: el.style.height,
                    display: el.style.display
                })),
                drawings: {
                    sideA: (() => { try { return document.getElementById('drawing-layer').toDataURL(); } catch (e) { return ''; } })(),
                    sideB: (() => { try { return document.getElementById('drawing-layer-back').toDataURL(); } catch (e) { return ''; } })()
                },
                photo: {
                    src: document.getElementById('canvas-img').src,
                    opacity: document.getElementById('canvas-img').style.opacity,
                    x: photoX,
                    y: photoY,
                    scale: photoScale
                },
                lockedElements: Array.from(document.querySelectorAll('.draggable-item.is-locked')).map(el => el.id)
            };
        }

        function restoreState(state) {
            if (!state) return;
            // Restore inputs
            Object.keys(state.inputs).forEach(key => {
                const el = document.getElementById('studio-' + (key === 'header' || key === 'name' || key === 'date' || key === 'addr' ? key : key.toLowerCase().replace('url', '-url').replace('b', '-b')));
                if (el) el.value = state.inputs[key];
            });
            document.getElementById('font-selector').value = state.inputs.font;

            // Restore Styles & Theme
            designDraft.theme = state.styles.theme;
            applyCustomColor(state.styles.avatarColor); // Basic restore
            // Spotify/QR colors
            setMediaStyle('spotify', state.styles.spotifyColor);
            setMediaStyle('qr', state.styles.qrColor);

            // Restore Draggables
            state.draggables.forEach(data => {
                const el = document.getElementById(data.id);
                if (el) {
                    el.setAttribute('data-x', data.x);
                    el.setAttribute('data-y', data.y);
                    el.setAttribute('data-angle', data.angle);
                    el.setAttribute('data-scale', data.scale || 1);
                    el.style.width = data.w;
                    el.style.height = data.h;
                    el.style.display = data.display;
                    el.style.transform = `translate3d(${data.x}px, ${data.y}px, 0) rotate(${data.angle}deg) scale(${data.scale || 1})`;
                }
            });

            // Restore Photo
            const img = document.getElementById('canvas-img');
            const pSrc = state.photo.src;
            if (pSrc && pSrc !== 'undefined' && pSrc !== 'null') {
                img.src = pSrc;
            } else {
                img.removeAttribute('src');
            }
            img.style.opacity = state.photo.opacity;
            photoX = state.photo.x || 50;
            photoY = state.photo.y || 50;
            photoScale = state.photo.scale || 100;
            img.style.objectPosition = `${photoX}% ${photoY}%`;
            img.style.transform = `translate(-50%, -50%) scale(${photoScale / 100}) rotate(${photoRot}deg)`;

            // Restore Locks
            document.querySelectorAll('.draggable-item').forEach(el => {
                const isLocked = state.lockedElements && state.lockedElements.includes(el.id);
                el.classList.toggle('is-locked', isLocked);
                el.setAttribute('data-locked', isLocked ? 'true' : 'false');
                const icon = el.querySelector('.lock-handle i');
                if (icon) icon.className = isLocked ? 'ri-lock-fill' : 'ri-lock-unlock-line';
            });

            // Restore Canvas Drawings
            const restoreCanvas = (id, dataUrl) => {
                const c = document.getElementById(id);
                const x = c.getContext('2d');
                x.clearRect(0, 0, c.width, c.height);
                if (dataUrl && dataUrl.length > 10) {
                    const i = new Image();
                    i.onload = () => x.drawImage(i, 0, 0);
                    i.src = dataUrl;
                }
            };
            restoreCanvas('drawing-layer', state.drawings.sideA);
            restoreCanvas('drawing-layer-back', state.drawings.sideB);

            // Force visual sync
            updateLivePreview();
            updateSideBPreview();
            updateFont(state.inputs.font);
        }

        // The printed label follows the card you are designing.
        function defaultHeaderLabel(ver) {
            return ver === 'gf' ? 'GIRLFRIEND ID' : 'BOYFRIEND ID';
        }

        function syncHeaderLabel(ver) {
            const inp = document.getElementById('studio-header-label');
            if (!inp) return;
            const next = defaultHeaderLabel(ver);
            const other = defaultHeaderLabel(ver === 'gf' ? 'bf' : 'gf');
            inp.placeholder = next;
            const now = (inp.value || '').trim().toUpperCase();
            if (!now || now === other) inp.value = next;
        }

        function switchVersion(newVer) {
            if (activeVersion === newVer) return;

            // 1. Save current one
            versionStates[activeVersion] = captureState();
            document.querySelector(`.${activeVersion}-check`).classList.remove('hidden');

            // 2. Clone if necessary (Mirror Effect)
            if (!versionStates[newVer]) {
                const clone = JSON.parse(JSON.stringify(versionStates[activeVersion]));
                // Color Flip Logic
                if (newVer === 'gf') {
                    clone.styles.theme = 'theme-soulmate';
                    clone.styles.avatarColor = '#E91E63'; // Girl Pink
                } else {
                    clone.styles.theme = 'theme-boyfriend';
                    clone.styles.avatarColor = '#2196F3'; // Boy Blue
                }
                versionStates[newVer] = clone;
            }

            // 3. Switch UI
            activeVersion = newVer;
            syncHeaderLabel(newVer);
            document.querySelectorAll('.version-btn').forEach(btn => {
                const isActive = btn.id === 'btn-version-' + newVer;
                btn.classList.toggle('opacity-60', !isActive);
                btn.style.borderColor = isActive ? 'var(--zebra-select)' : 'var(--ink)';
            });

            // 4. Restore target
            restoreState(versionStates[newVer]);
            if (isTemplateMode) refreshTemplateUI();
            console.log(`Switched to ${newVer} version.`);
        }


        function setInteractionMode(mode) {
            interactionMode = mode;
            const isDraw = mode === 'draw';

            // Update UI
            document.getElementById('mode-btn-drag').classList.toggle('bg-blue-500', !isDraw);
            document.getElementById('mode-btn-drag').classList.toggle('text-white', !isDraw);
            document.getElementById('mode-btn-drag').classList.toggle('text-slate-400', isDraw);
            document.getElementById('mode-btn-drag').classList.toggle('hover:bg-blue-50', isDraw);

            document.getElementById('mode-btn-draw').classList.toggle('bg-pink-500', isDraw);
            document.getElementById('mode-btn-draw').classList.toggle('text-white', isDraw);
            document.getElementById('mode-btn-draw').classList.toggle('text-slate-400', !isDraw);
            document.getElementById('mode-btn-draw').classList.toggle('hover:bg-pink-50', !isDraw);

            // Toggle Canvas
            document.getElementById('drawing-layer').style.pointerEvents = isDraw ? 'auto' : 'none';
            document.getElementById('drawing-layer-back').style.pointerEvents = isDraw ? 'auto' : 'none';

            // Update Cursor
            document.getElementById('live-canvas').style.cursor = isDraw ? 'crosshair' : 'default';

            if (isDraw) selectElement(null); // Deselect when drawing
        }

        function toggleLock(event) {
            event.stopPropagation();
            const handle = event.currentTarget;
            const container = handle.parentElement;
            const isLocked = container.classList.toggle('is-locked');
            const icon = handle.querySelector('i');

            if (isLocked) {
                icon.className = 'ri-lock-fill';
                container.setAttribute('data-locked', 'true');
            } else {
                icon.className = 'ri-lock-unlock-line';
                container.setAttribute('data-locked', 'false');
            }
        }

        function initInteract() {
            // Universal Scaling Logic: Decoupled Resize & Drag for Zero-Conflict interaction
            interact('.draggable-item')
                .on('tap', (event) => {
                    if (interactionMode === 'draw') return;
                    selectElement(event.currentTarget);
                })
                .draggable({
                    inertia: true,
                    // Ignore handles so dragging doesn't start when you mean to resize
                    ignoreFrom: '.resize-handle, .rotate-handle, .lock-handle',
                    listeners: {
                        start(event) {
                            if (interactionMode === 'draw' || event.target.getAttribute('data-locked') === 'true') {
                                return event.interaction.stop();
                            }
                            // Reset transition during drag for smoothness
                            event.target.style.transition = 'none';
                        },
                        move(event) {
                            const target = event.target;
                            if (target.getAttribute('data-locked') === 'true') return;

                            // BACK-FACE PHYSICS FIX: 
                            // When the flipper is at 180 and the face is at 180, total is 360 (aligned).
                            // But interact.js might still need delta adjustment depending on parent container state.
                            const isBackSide = target.closest('.card-back');
                            // If it's a back element and NOT flipped, it would be reversed. 
                            // But we only drag when flipped. If it still jumps, we force alignment.
                            let dx = event.dx;
                            let dy = event.dy;

                            const x = (parseFloat(target.getAttribute('data-x')) || 0) + dx;
                            const y = (parseFloat(target.getAttribute('data-y')) || 0) + dy;
                            const angle = parseFloat(target.getAttribute('data-angle')) || 0;
                            const scale = parseFloat(target.getAttribute('data-scale')) || 1;
                            target.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;
                            target.setAttribute('data-x', x);
                            target.setAttribute('data-y', y);
                        },
                        end(event) {
                            event.target.style.transition = 'transform 0.1s ease-out';
                        }
                    }
                })
                .gesturable({
                    listeners: {
                        start(event) {
                            if (interactionMode === 'draw' || event.target.getAttribute('data-locked') === 'true') {
                                return event.interaction.stop();
                            }
                            event.target.style.transition = 'none';
                        },
                        move(event) {
                            const target = event.target;
                            let angle = (parseFloat(target.getAttribute('data-angle')) || 0) + event.da;
                            let scale = (parseFloat(target.getAttribute('data-scale')) || 1) * (1 + event.ds);

                            // Professional Bounds
                            scale = Math.min(8, Math.max(0.1, scale));

                            const x = parseFloat(target.getAttribute('data-x')) || 0;
                            const y = parseFloat(target.getAttribute('data-y')) || 0;

                            // Apply smooth transform
                            target.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;

                            target.setAttribute('data-angle', angle);
                            target.setAttribute('data-scale', scale);
                        },
                        end(event) {
                            event.target.style.transition = 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                        }
                    }
                })
                .resizable({
                    // Full 8-Point Control
                    edges: {
                        top: '.handle-t, .handle-tl, .handle-tr',
                        left: '.handle-l, .handle-tl, .handle-bl',
                        bottom: '.handle-b, .handle-bl, .handle-br',
                        right: '.handle-r, .handle-tr, .handle-br'
                    },
                    listeners: {
                        start(event) {
                            if (interactionMode === 'draw' || event.target.getAttribute('data-locked') === 'true') {
                                return event.interaction.stop();
                            }
                        },
                        move(event) {
                            const target = event.target;
                            let x = (parseFloat(target.getAttribute('data-x')) || 0);
                            let y = (parseFloat(target.getAttribute('data-y')) || 0);
                            const angle = parseFloat(target.getAttribute('data-angle')) || 0;

                            // Stretch width and height independently
                            target.style.width = event.rect.width + 'px';
                            target.style.height = event.rect.height + 'px';

                            // Font Scaling Strategy: Prioritize Height for base size, let Width reflow
                            const scaleMap = {
                                'canvas-message-box': { q: '#canvas-message-render', d: 5 },
                                'canvas-date-line': { q: '#canvas-date-b-render', d: 3 },
                                'canvas-line-name': { q: '#canvas-name-render', d: 2 },
                                'canvas-line-date': { q: '#canvas-date-render', d: 1.5 },
                                'canvas-line-addr': { q: '#canvas-addr-render', d: 1.5 },
                                'canvas-header': { q: '#canvas-header-render', d: 2.5 }
                            };

                            if (scaleMap[target.id]) {
                                const render = target.querySelector(scaleMap[target.id].q);
                                if (render) {
                                    render.style.fontSize = Math.max(8, event.rect.height / scaleMap[target.id].d) + 'px';
                                    render.style.width = '100%';
                                    render.style.textAlign = 'center';
                                }
                            }

                            x += event.deltaRect.left;
                            y += event.deltaRect.top;

                            const scale = parseFloat(target.getAttribute('data-scale')) || 1;
                            target.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;
                            target.setAttribute('data-x', x);
                            target.setAttribute('data-y', y);
                        }
                    }
                });

            // Rotation Handle Logic
            interact('.rotate-handle').draggable({
                onstart: function (event) {
                    const container = event.target.parentElement;
                    if (interactionMode === 'draw' || container.getAttribute('data-locked') === 'true') {
                        return event.interaction.stop();
                    }
                },
                onmove: function (event) {
                    const handle = event.target;
                    const container = handle.parentElement;
                    const rect = container.getBoundingClientRect();

                    // Center of the element
                    const centerX = rect.left + rect.width / 2;
                    const centerY = rect.top + rect.height / 2;

                    // Calculate angle
                    const angle = Math.atan2(event.clientY - centerY, event.clientX - centerX);
                    const degree = angle * (180 / Math.PI) + 90; // Offset by 90 to match handle position

                    const x = parseFloat(container.getAttribute('data-x')) || 0;
                    const y = parseFloat(container.getAttribute('data-y')) || 0;
                    const scale = parseFloat(container.getAttribute('data-scale')) || 1;

                    container.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${degree}deg) scale(${scale})`;
                    container.setAttribute('data-angle', degree);
                }
            });

            interact('#canvas-avatar-container').resizable({
                // Full 8-Point Control for Avatar
                edges: {
                    top: '.handle-t, .handle-tl, .handle-tr',
                    left: '.handle-l, .handle-tl, .handle-bl',
                    bottom: '.handle-b, .handle-bl, .handle-br',
                    right: '.handle-r, .handle-tr, .handle-br'
                },
                listeners: {
                    move(event) {
                        const target = event.target;
                        let x = (parseFloat(target.getAttribute('data-x')) || 0);
                        let y = (parseFloat(target.getAttribute('data-y')) || 0);
                        target.style.width = event.rect.width + 'px';
                        target.style.height = event.rect.height + 'px';
                        x += event.deltaRect.left;
                        y += event.deltaRect.top;

                        const angle = parseFloat(target.getAttribute('data-angle')) || 0;
                        const scale = parseFloat(target.getAttribute('data-scale')) || 1;
                        target.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;

                        target.setAttribute('data-x', x);
                        target.setAttribute('data-y', y);

                        document.getElementById('avatar-w-val').innerText = Math.round((event.rect.width / 600) * 100) + '%';
                        document.getElementById('avatar-h-val').innerText = Math.round((event.rect.height / 300) * 100) + '%';
                    }
                }
            });

            interact('.internal-drag').draggable({
                axis: 'xy',
                listeners: {
                    start(event) {
                        if (interactionMode === 'draw' || !isPanningPhoto) return event.interaction.stop();
                        event.target.classList.add('is-dragging');
                    },
                    move(event) {
                        const target = event.target;
                        photoX += event.dx;
                        photoY += event.dy;
                        target.style.transform = `translate(calc(-50% + ${photoX}px), calc(-50% + ${photoY}px)) scale(${photoScale / 100}) rotate(${photoRot}deg)`;
                        event.stopPropagation();
                    },
                    end(event) {
                        event.target.classList.remove('is-dragging');
                    }
                }
            }).gesturable({
                listeners: {
                    start(event) {
                        if (interactionMode === 'draw' || !isPanningPhoto) return event.interaction.stop();
                    },
                    move(event) {
                        photoScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, photoScale * (1 + event.ds)));
                        event.target.style.transform = `translate(calc(-50% + ${photoX}px), calc(-50% + ${photoY}px)) scale(${photoScale / 100}) rotate(${photoRot}deg)`;
                        document.getElementById('photo-zoom-val').innerText = Math.round(photoScale) + '%';
                    }
                }
            });

            interact('#live-canvas').draggable({
                listeners: {
                    start(event) {
                        if (interactionMode === 'draw' || !isPanningBg) return event.interaction.stop();
                    },
                    move(event) {
                        if (!isPanningBg) return;
                        bgPosX += (event.dx / event.target.offsetWidth) * 100;
                        bgPosY += (event.dy / event.target.offsetHeight) * 100;
                        event.target.style.backgroundPosition = `${bgPosX}% ${bgPosY}%`;
                    }
                }
            }).gesturable({
                listeners: {
                    start(event) {
                        if (interactionMode === 'draw' || !isPanningBg) return event.interaction.stop();
                    },
                    move(event) {
                        if (!isPanningBg) return;
                        bgScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, bgScale * (1 + event.ds)));
                        event.target.style.backgroundSize = `${bgScale}% auto`;
                    }
                }
            });

            const handleWheel = (e, type) => {
                if (interactionMode === 'draw') return;
                e.preventDefault();
                const mult = e.deltaY > 0 ? 0.92 : 1.08;
                if (type === 'bg' && isPanningBg) {
                    bgScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, bgScale * mult));
                    document.getElementById('live-canvas').style.backgroundSize = `${bgScale}% auto`;
                } else if (type === 'photo') {
                    photoScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, photoScale * mult));
                    document.getElementById('canvas-img').style.transform = `translate(calc(-50% + ${photoX}px), calc(-50% + ${photoY}px)) scale(${photoScale / 100}) rotate(${photoRot}deg)`;
                    document.getElementById('photo-zoom-val').innerText = Math.round(photoScale) + '%';
                }
            };
            document.getElementById('live-canvas').addEventListener('wheel', (e) => handleWheel(e, 'bg'), { passive: false });
            document.getElementById('canvas-img').addEventListener('wheel', (e) => handleWheel(e, 'photo'), { passive: false });
        }

        /* selectElement lives once, further down: the second copy was a superset
           of this one and silently replaced it, so this weaker copy is removed. */

        // --- DRAWING ---
        let activeCanvas, activeCtx;
        function initCanvas(canvasId = 'drawing-layer') {
            activeCanvas = document.getElementById(canvasId);
            activeCtx = activeCanvas.getContext('2d');
            activeCtx.beginPath(); // Reset GPU state for stability (Task 5)

            // Shared listeners for the active canvas
            const start = (e) => { isDrawing = true; draw(e); };
            const stop = () => { isDrawing = false; activeCtx.beginPath(); };
            const draw = (e) => {
                if (!isDrawing) return;
                const r = activeCanvas.getBoundingClientRect();
                const x = (e.clientX || (e.touches && e.touches[0].clientX)) - r.left;
                const y = (e.clientY || (e.touches && e.touches[0].clientY)) - r.top;

                activeCtx.lineWidth = brushSize;
                activeCtx.lineCap = 'round';
                activeCtx.strokeStyle = activeBrush;
                activeCtx.globalAlpha = brushOpacity;
                activeCtx.globalCompositeOperation = brushMode === 'erase' ? 'destination-out' : 'source-over';

                activeCtx.lineTo(x * (activeCanvas.width / r.width), y * (activeCanvas.height / r.height));
                activeCtx.stroke();
                activeCtx.beginPath();
                activeCtx.moveTo(x * (activeCanvas.width / r.width), y * (activeCanvas.height / r.height));
            };

            // Attach to the specific target
            activeCanvas.onmousedown = start; activeCanvas.onmousemove = draw; activeCanvas.onmouseup = stop;
            activeCanvas.ontouchstart = (e) => { e.preventDefault(); start(e); };
            activeCanvas.ontouchmove = (e) => { e.preventDefault(); draw(e); };
            activeCanvas.ontouchend = stop;
        }

        // Helper to switch context when flipping
        function switchCanvasContext() {
            const targetId = isFlipped ? 'drawing-layer-back' : 'drawing-layer';
            initCanvas(targetId);
            console.log("Switched drawing context to:", targetId);
        }

        function setBrush(c) { activeBrush = c; brushMode = 'draw'; }
        function setBrushMode(m) { brushMode = m; }
        function updateBrushSettings() {
            brushSize = document.getElementById('brush-size').value;
            brushOpacity = document.getElementById('brush-opacity').value / 100;
            document.getElementById('brush-size-val').innerText = brushSize + 'px';
            document.getElementById('brush-opacity-val').innerText = Math.round(brushOpacity * 100) + '%';
        }

        function applyCustomColor(c) {
            const el = document.getElementById('live-canvas');
            const elBack = document.getElementById('live-canvas-back');

            // Apply to both sides for a cohesive white canvas experience
            if (el) {
                el.style.backgroundColor = c;
                el.style.backgroundImage = 'none';
            }
            if (elBack) {
                elBack.style.backgroundColor = c;
                elBack.style.backgroundImage = 'none';
            }
        }

        // --- IMAGE COMPRESSION UTILS ---
        async function compressImage(file, maxW = 1000, qual = 0.7) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = (e) => {
                    const img = new Image();
                    img.src = e.target.result;
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let w = img.width, h = img.height;
                        if (w > maxW) { h = (maxW / w) * h; w = maxW; }
                        canvas.width = w; canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, w, h);
                        canvas.toBlob((blob) => {
                            if (blob) resolve(blob);
                            else reject("Compression failed");
                        }, 'image/jpeg', qual);
                    };
                    img.onerror = () => reject("Image load error");
                };
                reader.onerror = () => reject("File read error");
            });
        }

        /* ---- signing an upload ------------------------------------------
           Cloudinary refuses an unsigned POST now, so every upload on this
           page asks the signer for a signature first. The proof is the tab's
           own Firebase session; a visitor who has not signed in yet is given
           an anonymous one, which is what the studio already runs on. */
        var ZK_SIGNER = 'https://athr-upload-signer.pages.dev/sign';
        async function zkSignUpload() {
            if (!window.firebase || !firebase.auth) throw new Error('Signing an upload needs the page sign-in.');
            var user = firebase.auth().currentUser;
            if (!user) {
                try { await firebase.auth().signInAnonymously(); } catch (e) { }
                user = firebase.auth().currentUser;
            }
            if (!user) throw new Error('Signing an upload needs the page sign-in.');
            var token = await user.getIdToken();
            var res = await fetch(ZK_SIGNER, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                body: JSON.stringify({ params: { upload_preset: 'zekra_vault_media' } })
            });
            if (!res || !res.ok) {
                /* A refusal is not one thing. The signer refuses an anonymous
                   session on purpose, and "check your internet" for that is a
                   lie to a customer whose internet is fine. The sentence that
                   reaches them has to say the true one. */
                var refusal = new Error('The upload signer refused it (' + (res ? res.status : 'no answer') + ').');
                refusal.zkNeedsSignIn = !!(res && res.status === 401);
                throw refusal;
            }
            var out = await res.json();
            if (!out || !out.signature || !out.timestamp || !out.api_key) throw new Error('The upload signer returned no signature.');
            return out;
        }

        async function uploadLocalImage(e) {
            const file = e.target.files[0];
            if (!file) return;

            // COMPRESSION CHECK (Max 1MB)
            let finalFile = file;
            if (file.size > 1024 * 1024 || file.type.includes('image')) {
                try {
                    finalFile = await compressImage(file, 1000, 0.7);
                    if (finalFile.size > 1024 * 1024) {
                        finalFile = await compressImage(file, 800, 0.6); // Extra aggressive
                    }
                } catch (err) { console.error("Compression failed, using original."); }
            }
            
            const r = new FileReader();
            r.onload = async () => {
                const img = document.getElementById('canvas-img');
                if (!img) return;
                img.src = r.result;
                img.style.opacity = 1;
                const doodle = document.getElementById('canvas-doodle-avatar');
                if (doodle) doodle.style.display = 'none';

                // Reset photo transforms
                photoX = 0; photoY = 0; photoScale = 100; photoRot = 0;
                img.style.transform = `translate(-50%, -50%) scale(1) rotate(0deg)`;

                // Sync sliders in sidebar
                const zoomInp = document.querySelector('[oninput="updatePhotoZoom(this.value)"]');
                const rotInp = document.querySelector('[oninput="updatePhotoRotation(this.value)"]');
                if (zoomInp) zoomInp.value = photoScale;
                if (rotInp) rotInp.value = photoRot;
                const zVal = document.getElementById('photo-zoom-val');
                const rVal = document.getElementById('photo-rot-val');
                if (zVal) zVal.innerText = photoScale + '%';
                if (rVal) rVal.innerText = photoRot + '°';

                // Auto-enable adjust mode for convenience
                if (!isPanningPhoto) togglePhotoMove();

                // FIREBASE SYNC (PREPARATION)
                const uploadBtn = document.querySelector('button[onclick*="real-photo-input"]');
                const originalContent = uploadBtn ? uploadBtn.innerHTML : "";
                if (uploadBtn) uploadBtn.innerHTML = '<i class="ri-loader-4-line animate-spin text-3xl mb-1 block"></i> Syncing...';

                try {
                    const formData = new FormData();
                    formData.append('file', finalFile);
                    /* the preset is signed from now on: an unsigned POST is
                       refused by Cloudinary (the preset is not whitelisted for
                       unsigned uploads). The signature comes from the same
                       signer the room uses, with this tab's own Firebase token,
                       and a visitor who has not signed in yet gets an anonymous
                       one first. No unsigned fallback: a fallback is the hole. */
                    const signed = await zkSignUpload();
                    formData.append('upload_preset', signed.upload_preset || 'zekra_vault_media');
                    formData.append('timestamp', signed.timestamp);
                    formData.append('api_key', signed.api_key);
                    formData.append('signature', signed.signature);

                    const response = await fetch('https://api.cloudinary.com/v1_1/dtxzjtlju/image/upload', {
                        method: 'POST',
                        body: formData
                    });

                    if (!response.ok) throw new Error("Cloudinary Upload Failed");
                    
                    const data = await response.json();
                    const url = data.secure_url;
                    img.src = url;
                    console.log("✅ Photo Synced to Cloudinary:", url);
                    triggerAutoSave();
                } catch (e) {
                    console.error("Cloudinary Sync Failed:", e);
                    alert((e && e.zkNeedsSignIn)
                        ? "Sign in to upload your photo."
                        : "Upload Failed. Please check your internet or Cloudinary settings.");
                } finally {
                    if (uploadBtn) uploadBtn.innerHTML = originalContent;
                }
            };
            r.readAsDataURL(finalFile);
        }

        async function uploadBackgroundImage(e) {
            const file = e.target.files[0];
            if (!file) return;

            // COMPRESSION CHECK (Max 1MB)
            let finalFile = file;
            if (file.size > 1024 * 1024) {
                try {
                    finalFile = await compressImage(file, 1200, 0.7);
                } catch (err) { console.error("Compression failed"); }
            }

            const r = new FileReader();
            r.onload = async () => {
                const el = document.getElementById('live-canvas');
                if (el) {
                    el.style.backgroundImage = `url(${r.result})`;
                    el.style.backgroundSize = 'cover';
                }
                isPanningBg = true;
                const toggleBtn = document.getElementById('btn-toggle-bg-move');
                if (toggleBtn) toggleBtn.classList.add('bg-blue-500', 'text-white');

                // FIREBASE SYNC (PREPARATION)
                const uploadBtn = document.querySelector('button[onclick*="real-bg-input"]');
                const originalContent = uploadBtn ? uploadBtn.innerHTML : "";
                if (uploadBtn) uploadBtn.innerHTML = '<i class="ri-loader-4-line animate-spin text-3xl mb-1 block"></i> Syncing...';

                try {
                    const formData = new FormData();
                    formData.append('file', finalFile);
                    /* the preset is signed from now on: an unsigned POST is
                       refused by Cloudinary (the preset is not whitelisted for
                       unsigned uploads). The signature comes from the same
                       signer the room uses, with this tab's own Firebase token,
                       and a visitor who has not signed in yet gets an anonymous
                       one first. No unsigned fallback: a fallback is the hole. */
                    const signed = await zkSignUpload();
                    formData.append('upload_preset', signed.upload_preset || 'zekra_vault_media');
                    formData.append('timestamp', signed.timestamp);
                    formData.append('api_key', signed.api_key);
                    formData.append('signature', signed.signature);

                    const response = await fetch('https://api.cloudinary.com/v1_1/dtxzjtlju/image/upload', {
                        method: 'POST',
                        body: formData
                    });

                    if (!response.ok) throw new Error("Cloudinary Upload Failed");

                    const data = await response.json();
                    const url = data.secure_url;
                    if (el) el.style.backgroundImage = `url(${url})`;
                    console.log("✅ BG Synced to Cloudinary:", url);
                    triggerAutoSave();
                } catch (e) {
                    console.error("Cloudinary Sync Failed:", e);
                    alert((e && e.zkNeedsSignIn)
                        ? "Sign in to upload your photo."
                        : "Upload Failed. Please check your internet or Cloudinary settings.");
                } finally {
                    if (uploadBtn) uploadBtn.innerHTML = originalContent;
                }
            };
            r.readAsDataURL(finalFile);
        }

        function clearBgImage() {
            if (isTemplateMode) {
                alert("Canvas Protection: Background template cannot be removed in Soulmates Mode.");
                return;
            }
            document.getElementById('live-canvas').style.backgroundImage = 'none';
            isPanningBg = false;
            document.getElementById('btn-toggle-bg-move').classList.remove('bg-blue-500', 'text-white');
        }

        function toggleBgMove() {
            isPanningBg = !isPanningBg;
            document.getElementById('btn-toggle-bg-move').classList.toggle('bg-blue-500', isPanningBg);
            document.getElementById('btn-toggle-bg-move').classList.toggle('text-white', isPanningBg);
            document.getElementById('live-canvas').classList.toggle('cursor-move', isPanningBg);
        }

        let isPanningPhoto = false;
        function togglePhotoMove() {
            isPanningPhoto = !isPanningPhoto;
            document.getElementById('btn-toggle-photo-move').classList.toggle('bg-orange-500', isPanningPhoto);
            document.getElementById('btn-toggle-photo-move').classList.toggle('text-white', isPanningPhoto);
            document.getElementById('canvas-img').style.pointerEvents = isPanningPhoto ? 'auto' : 'none';
            document.getElementById('canvas-img').classList.toggle('cursor-move', isPanningPhoto);

            // Show/Hide Hint
            document.getElementById('canvas-avatar-hint').style.opacity = isPanningPhoto ? '1' : '0';

            // If moving photo, disable container drag to avoid conflict
            const container = document.getElementById('canvas-avatar-container');
            container.setAttribute('data-locked', isPanningPhoto ? 'true' : 'false');
        }

        function updateAvatarSize(v, type) {
            const el = document.getElementById('canvas-avatar-container');
            if (type === 'width') el.style.width = v + '%'; else el.style.height = v + '%';
            document.getElementById('avatar-' + (type === 'width' ? 'w' : 'h') + '-val').innerText = v + '%';
        }

        function updatePhotoZoom(v) {
            photoScale = v;
            document.getElementById('canvas-img').style.transform = `translate(calc(-50% + ${photoX}px), calc(-50% + ${photoY}px)) scale(${v / 100}) rotate(${photoRot}deg)`;
            document.getElementById('photo-zoom-val').innerText = v + '%';
        }

        function toggleAvatarRatio() {
            const el = document.getElementById('canvas-avatar-container');
            el.style.aspectRatio = (el.style.aspectRatio === '1 / 1') ? '' : '1 / 1';
            document.getElementById('btn-avatar-ratio').innerText = (el.style.aspectRatio === '1 / 1') ? 'Free Ratio' : 'Square Mode';
        }

        function applyFrame(f) {
            const el = document.getElementById('canvas-frame');
            el.className = 'canvas-frame' + (f !== 'none' ? ' frame-' + f : '');
        }

        function applyPreset(p) {
            const presets = {
                'boyfriend': { h: "BOYFRIEND'S LICENCE", c: '#e3f2fd' },
                'pet': { h: "PET IDENTITY CARD", c: '#fffde7' },
                'soulmate': { h: "SOULMATE ID", c: '#fce4ec' },
                'clear-pro': { h: "CUSTOM ID", c: '#ffffff' }
            };
            const data = presets[p];
            if (!data) return; // Silent safety
            document.getElementById('studio-header').value = data.h;
            applyCustomColor(data.c);

            // Switch canvas class theme
            const liveCanvas = document.getElementById('live-canvas');
            const liveCanvasBack = document.getElementById('live-canvas-back');
            if (liveCanvas) {
                liveCanvas.className = liveCanvas.className.replace(/\btheme-[^\s]+\b/g, '');
                liveCanvas.classList.add('theme-' + p);
            }
            if (liveCanvasBack) {
                // If it's clear pro, apply clear-pro-back to hide decorations on back
                if (p === 'clear-pro') {
                    liveCanvasBack.classList.add('theme-clear-pro-back');
                } else {
                    liveCanvasBack.classList.remove('theme-clear-pro-back');
                }
            }

            updateLivePreview();
        }

        let previewTimeout;
        function updateLivePreview() {
            if (previewTimeout) clearTimeout(previewTimeout);
            previewTimeout = setTimeout(() => {
                const headerVal = document.getElementById('studio-header').value;
                const nameVal = document.getElementById('studio-name').value;
                const dateVal = document.getElementById('studio-date').value;
                const addrVal = document.getElementById('studio-addr').value;

                if (isTemplateMode) {
                    const labelEl = document.getElementById('studio-header-label');
                    const label = labelEl ? (labelEl.value || defaultHeaderLabel(activeVersion)) : defaultHeaderLabel(activeVersion);
                    
                    const headerR = document.getElementById('canvas-header-render');
                    const nameR = document.getElementById('canvas-name-render');
                    const dateR = document.getElementById('canvas-date-render');
                    const addrR = document.getElementById('canvas-addr-render');

                    if (headerR) headerR.innerText = headerVal ? label + ': ' + headerVal : label + ': ';
                    if (nameR) nameR.innerText = nameVal ? 'NAME: ' + nameVal : 'NAME: ';
                    if (dateR) dateR.innerText = dateVal ? 'DATE: ' + dateVal : 'DATE: ';
                    if (addrR) addrR.innerText = addrVal ? 'ADDR: ' + addrVal : 'ADDR: ';
                } else {
                    const headerR = document.getElementById('canvas-header-render');
                    const nameR = document.getElementById('canvas-name-render');
                    const dateR = document.getElementById('canvas-date-render');
                    const addrR = document.getElementById('canvas-addr-render');

                    if (headerR) headerR.innerText = headerVal || 'ID CARD';
                    if (nameR) nameR.innerText = nameVal || 'YOUR NAME';
                    if (dateR) dateR.innerText = dateVal || '22 / 05 / 2024';
                    if (addrR) addrR.innerText = addrVal || 'LOCATION';
                }

                if (isTemplateMode) refreshTemplateUI();
                console.log("Preview Updated (Throttled)");
                
                // Real-time Sync to Master HQ (Task 4)
                if (typeof syncToMasterHQ === 'function') syncToMasterHQ();
            }, 100); // 100ms throttle for smoothness
        }



        function updateFontSize(id, v) {
            document.getElementById(id).style.fontSize = v + 'px';
        }

        function updateFont(f) {
            const el = document.getElementById('live-canvas');
            el.className = el.className.replace(/font-[a-z-]+/g, '') + ' ' + f;
        }

        function toggleElement(id, btn) {
            const el = document.getElementById(id);
            if (!el) return;
            // Check computed style or inline style for hidden state
            const isHidden = (el.style.display === 'none' || el.style.display === '' || getComputedStyle(el).display === 'none');

            // Toggle Display (using flex as default for containers)
            el.style.display = isHidden ? 'flex' : 'none';

            if (isHidden) {
                // If showing Spotify, ensure waves are rendered
                if (id === 'canvas-spotify-container') {
                    setTimeout(() => updateSpotifyDynamics(), 50);
                }
                selectElement(el);
            }

            // Toggle Button State (Icon + Color)
            const icon = btn.querySelector('i');
            if (icon) {
                icon.className = isHidden ? 'ri-checkbox-circle-line' : 'ri-close-line';
            }
            btn.className = isHidden ? 'text-green-500 scale-110' : 'text-red-500 opacity-40';
        }

        function clearCanvas() { if (activeCtx) activeCtx.clearRect(0, 0, activeCanvas.width, activeCanvas.height); }
        function clearActiveCanvas() {
            if (activeCtx && confirm("Clear all drawings on this side?")) {
                activeCtx.clearRect(0, 0, activeCanvas.width, activeCanvas.height);
            }
        }

        // --- SIDE B LOGIC ---
        let isFlipped = false;
        /* the word after "flip to" is the side the card would turn to, so it
           follows the flip and the language together: the map skips this label
           (index-4.js) and this repaints it when the page changes language */
        function paintFlipLabel() {
            const label = document.getElementById('flip-side-label');
            if (!label) return;
            const arNow = (document.documentElement.getAttribute('data-lang') || 'ar') === 'ar';
            label.innerText = arNow ? (isFlipped ? 'الوش' : 'الضهر') : (isFlipped ? 'the front' : 'the back');
        }
        document.addEventListener('zk:lang', function () { try { paintFlipLabel(); } catch (e) { } });
        /* the markup carries the Arabic word; an English page has to say it
           before the first flip too */
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { paintFlipLabel(); } catch (e) { } });
        else { try { paintFlipLabel(); } catch (e) { } }

        function flipCard() {
            isFlipped = !isFlipped;
            document.getElementById('card-flipper').classList.toggle('is-flipped', isFlipped);

            paintFlipLabel();

            // Switch Contexts
            switchCanvasContext();

            // Force visibility update for mobile browsers
            const front = document.querySelector('.card-front');
            const back = document.querySelector('.card-back');
            if (isFlipped) {
                // back.style.visibility = 'visible';
                // front.style.visibility = 'hidden';
                front.style.pointerEvents = 'none';
                back.style.pointerEvents = 'auto';
                back.style.zIndex = '100';
                front.style.zIndex = '1';
            } else {
                // front.style.visibility = 'visible';
                // back.style.visibility = 'hidden';
                front.style.pointerEvents = 'auto';
                back.style.pointerEvents = 'none';
                front.style.zIndex = '100';
                back.style.zIndex = '1';
            }

            if (isFlipped) {
                switchTab('media-b');
            } else {
                switchTab('brush');
            }
            if (isTemplateMode) refreshTemplateUI();
        }


        function addSideBElement(type) {
            const types = {
                'spotify': { el: 'canvas-spotify-container', ctrl: 'controls-spotify-links' },
                'qr': { el: 'canvas-qr-container', ctrl: 'controls-qr-links' },
                'date': { el: 'canvas-date-line', ctrl: 'controls-date' },
                'message': { el: 'canvas-message-box', ctrl: 'controls-message' }
            };

            const config = types[type];
            if (!config) return;

            const element = document.getElementById(config.el);
            const control = document.getElementById(config.ctrl);

            if (!element) {
                console.error(`Element ${config.el} not found on card back.`);
                return;
            }

            element.style.setProperty('display', 'flex', 'important');
            if (type === 'date') element.style.setProperty('display', 'block', 'important');

            if (control) {
                control.classList.remove('opacity-50');
                control.classList.add('opacity-100');
            }

            // URGENT UX FIX: Auto-select newly added element so handles appear instantly
            selectElement(element);

            if (type === 'spotify') {
                updateSpotifyDynamics();
            }

            console.log(`Added and selected ${type} on board.`);
        }

        let sideBPreviewTimeout;
        function updateSideBPreview() {
            if (sideBPreviewTimeout) clearTimeout(sideBPreviewTimeout);
            sideBPreviewTimeout = setTimeout(() => {
                const dateVal = document.getElementById('studio-date-b').value;
                const msgVal = document.getElementById('studio-message-b').value;
                
                const dateRender = document.getElementById('canvas-date-b-render');
                const msgRender = document.getElementById('canvas-message-render');
                
                if (dateRender) dateRender.innerText = dateVal || '2024-05-22';
                if (msgRender) msgRender.innerText = msgVal || 'Your secret message appears here...';
                
                console.log("🎨 Studio: Local Preview Updated (Free)");
                
                // Real-time Sync to Master HQ (Task 4)
                if (typeof syncToMasterHQ === 'function') syncToMasterHQ();
            }, 50); 
        }

        function syncToMasterHQ() {
            if (!window.firebaseData) return;
            const vaultId = (typeof SanctuaryEngine !== 'undefined') ? SanctuaryEngine.getActiveUID() : null;
            if (!vaultId) return;

            const headerVal = document.getElementById('studio-header').value;
            const spotifyUrl = document.getElementById('studio-spotify-url').value;
            const msgVal = document.getElementById('studio-message-b').value;
            const avatar = document.getElementById('canvas-img').src;

            const sideNode = activeVersion === 'bf' ? 'sideA' : 'sideB';
            const payload = {};
            
            if (activeVersion === 'bf') {
                payload.design = (designDraft.theme || 'Default').replace('theme-', '');
                payload.message = headerVal || 'No Title';
                payload.image = (avatar && avatar.length > 100) ? 'Custom Upload' : 'Default Asset';
            } else {
                payload.audio = spotifyUrl || 'No Audio Attached';
                payload.lyrics = msgVal || 'No Message';
                payload.waves = spotifyUrl ? 'Visuals Enabled' : 'Static Mode';
            }

            // Real-time update to the pairs node consumed by Master HQ
            window.firebaseData.ref(`users/${vaultId}/pairs/${sideNode}`).update(payload);
        }

        function saveLink(type) {
            const inputId = type === 'qr' ? 'studio-qr-url' : 'studio-spotify-url';
            const inputEl = document.getElementById(inputId);
            const value = inputEl.value.trim();
            if (!value) return;

            designDraft[type + 'Link'] = value;
            console.log(`Saved ${type} link:`, value);
            
            // Local-First UI Update (Task 5)
            if (type === 'spotify' && typeof updateSpotifyDynamics === 'function') updateSpotifyDynamics();
            if (typeof updateSideBPreview === 'function') updateSideBPreview();

            // Visual feedback using the specific button that was clicked
            const btn = document.querySelector(`button[onclick*="saveLink('${type}')"]`);
            if (btn) {
                const originalText = btn.innerText;
                btn.innerText = "✓ SAVED";
                btn.classList.add('bg-green-500');
                setTimeout(() => {
                    btn.innerText = originalText;
                    btn.classList.remove('bg-green-500');
                }, 2000);
            }
        }

        function selectElement(el) {
            if (!el) return;
            document.querySelectorAll('.draggable-item').forEach(item => {
                item.classList.remove('is-selected');
            });
            el.classList.add('is-selected');
            console.log("Selected element:", el.id);

            // AUTO-FILL CONTROLS FOR SPOTIFY IF SELECTED
            if (el.id === 'canvas-spotify-container') {
                const width = parseInt(el.style.width);
                const height = parseInt(el.style.height);
                document.getElementById('spotify-width').value = width;
                document.getElementById('spotify-height').value = height;
                switchTab('media-b');
            }
        }

        function updateSpotifyDynamics() {
            const width = document.getElementById('spotify-width').value;
            const height = document.getElementById('spotify-height').value;
            const color = document.getElementById('spotify-color-picker').value;
            const container = document.getElementById('canvas-spotify-container');

            if (container) {
                container.style.width = width + 'px';
                container.style.height = height + 'px';
                
                // PREVENT BLACK ERROR BOX: Show waves placeholder if empty
                const urlInput = document.getElementById('studio-spotify-url');
                const url = urlInput ? urlInput.value : "";
                
                if (!url) {
                    container.style.opacity = "0.5";
                } else {
                    container.style.opacity = "1";
                }

                const svgBars = document.getElementById('svg-spotify-bars');
                const barScale = 120 / height;
                const internalWidth = (width * barScale) - 100;

                if (svgBars) {
                    svgBars.setAttribute('viewBox', `0 0 ${Math.max(100, internalWidth)} 120`);
                }
            }

            // Update UI Labels locally
            const wLbl = document.getElementById('spotify-w-label');
            const hLbl = document.getElementById('spotify-h-label');
            if (wLbl) wLbl.innerText = width + 'px';
            if (hLbl) hLbl.innerText = height + 'px';

            renderSpotifyWaves(width, height, color);
        }

        function renderSpotifyWaves(width, height, color) {
            const svgBars = document.getElementById('svg-spotify-bars');
            if (!svgBars) return;

            // LAZY CHECK: If container is hidden, skip heavy rendering loop
            const container = document.getElementById('canvas-spotify-container');
            if (container && container.style.display === 'none') return;

            svgBars.innerHTML = '';

            // Bar constants - Adjusted for lower density/higher premium look of gggg.jpeg
            const barWidth = 6;
            const gap = 12;
            const step = barWidth + gap;

            // Calculate bars based on internal coordinate space from viewBox
            const barScale = 120 / height;
            const internalWidth = (width * barScale) - 100;
            const barsCount = Math.floor(internalWidth / step);

            // Pattern derived EXACTLY from the gggg.jpeg reference image
            const heights = [25, 35, 55, 80, 60, 40, 25, 50, 90, 120, 100, 75, 50, 30, 55, 95, 120, 110, 90, 70, 45, 30, 55, 85, 120, 105, 80, 55, 30, 60, 100, 120, 110, 85, 60, 35, 25];

            for (let i = 0; i < barsCount; i++) {
                const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
                const h = heights[i % heights.length];
                const yPos = (120 - h) / 2;

                rect.setAttribute('x', i * step);
                rect.setAttribute('y', yPos);
                rect.setAttribute('width', barWidth);
                rect.setAttribute('height', h);
                rect.setAttribute('rx', barWidth / 2);
                rect.setAttribute('fill', color); // Use attribute for better SVG compatibility

                svgBars.appendChild(rect);
            }

            const svgLogo = document.getElementById('svg-spotify-logo');
            if (svgLogo) svgLogo.style.fill = color;
        }

        function setMediaStyle(type, colorCode) {
            const container = document.getElementById(`canvas-${type}-container`);
            if (!container) return;
            const svgs = container.querySelectorAll('.media-svg');

            svgs.forEach(svg => {
                svg.classList.remove('fill-black', 'fill-white', 'fill-blue-500');
                svg.style.fill = colorCode;
            });

            if (type === 'spotify') {
                document.getElementById('spotify-color-picker').value = colorCode;
                updateSpotifyDynamics();
            }

            // Handle contrast for QR code container
            if (type === 'qr') {
                const isLight = (colorCode === '#ffffff' || colorCode.toLowerCase() === 'white');
                container.style.backgroundColor = isLight ? '#000000' : '#ffffff';
                container.style.borderColor = isLight ? '#ffffff' : '#000000';
            }
        }



        let isCoupleSet = true; // Flagship: Default to Couple Mode

        // GLOBAL SAFE HELPER
        window.gs = function (id, prop, val) {
            const el = document.getElementById(id);
            if (el) {
                if (prop === 'display') el.style.display = val;
                else if (prop === 'opacity') el.style.opacity = val;
                else if (el.style[prop] !== undefined) el.style[prop] = val;
            }
        };

        window.toggleStudio = function (show, theme) {
            const el = document.getElementById('studio-overlay');
            const home = document.getElementById('home-view');
            if (!el || !home) return;

            if (show) {
                home.style.display = 'none';
                el.style.display = 'flex';
                document.body.style.overflow = '';
                window.scrollTo(0, 0);
            } else {
                home.style.display = 'block';
                el.style.display = 'none';
                document.body.style.overflow = '';
                document.body.classList.remove('is-template-mode');
                window.scrollTo(0, 0);
            }

            if (show) {
                resetStudioState(); // ENSURE CLEAN SLATE EVERY TIME

                // Default to soulmate if no specific theme is provided
                const activeTheme = theme || 'soulmate';
                isCoupleSet = true; // Force flagship dual-mode
                document.getElementById('version-toggle-container').style.display = 'flex';

                // Template Mode Detection
                if (theme === 'soulmate_fixed') {
                    isTemplateMode = true;
                    document.body.classList.add('is-template-mode');
                    // Set defaults for Soulmate mode
                    document.getElementById('studio-header-label').value = defaultHeaderLabel(activeVersion);
                    updateTextColor('#ffffff'); // Force white default
                } else {
                    isTemplateMode = false;
                    document.body.classList.remove('is-template-mode');
                }


                if (activeTheme && activeTheme !== 'soulmate_fixed') applyPreset(activeTheme);

                // URGENT: Force White for Custom Design
                if (activeTheme === 'clear-pro') {
                    applyCustomColor('#ffffff');
                    document.querySelectorAll('.zekra-decoration').forEach(el => el.style.display = 'none');
                } else {
                    document.querySelectorAll('.zekra-decoration').forEach(el => el.style.display = 'flex');
                }
                setTimeout(() => {
                    initCanvas();
                    if (typeof interact === 'function') initInteract();
                    // Start on Boyfriend (Blue) if this is a fresh session
                    if (!versionStates.bf && typeof switchVersion === 'function') {
                        switchVersion('bf');
                    }
                    if (isTemplateMode) {
                        // Performance: Pre-load backgrounds
                        const preloads = ['assets/bf_front.png', 'assets/bf_back.png', 'assets/gf_front.png', 'assets/gf_back.png'];
                        preloads.forEach(src => { const i = new Image(); i.src = src; });
                        refreshTemplateUI();
                    }
                    applySavedDraft();
                    switchTab('brush');
                }, 100);
            }
        };

        const templateImageStatus = {};
        function templateImageAvailable(src) {
            if (!templateImageStatus[src]) {
                templateImageStatus[src] = new Promise(resolve => {
                    const probe = new Image();
                    probe.onload = () => resolve(true);
                    probe.onerror = () => resolve(false);
                    probe.src = src;
                });
            }
            return templateImageStatus[src];
        }

        function refreshTemplateUI() {
            if (!isTemplateMode) return;
            const front = document.getElementById('live-canvas');
            const back = document.getElementById('live-canvas-back');

            let frontImg = '';
            let backImg = '';

            if (activeVersion === 'bf') {
                frontImg = 'assets/bf_front.png';
                backImg = 'assets/bf_back.png';
            } else {
                frontImg = 'assets/gf_front.png';
                backImg = 'assets/gf_back.png';
            }

            // Set both backgrounds for a smooth flip. If the template art is
            // missing, switch that face to the CSS fallback card so the preview
            // never renders as an empty white card.
            [[front, frontImg], [back, backImg]].forEach(([face, src]) => {
                if (!face || !src) return;
                templateImageAvailable(src).then(ok => {
                    if (ok) {
                        face.classList.remove('template-fallback');
                        face.style.setProperty('background-image', `url('${src}')`, 'important');
                        face.style.setProperty('background-color', 'transparent', 'important');
                        face.style.backgroundSize = '100% 100%';
                    } else {
                        face.classList.add('template-fallback');
                        face.style.removeProperty('background-image');
                        face.style.removeProperty('background-color');
                    }
                });
            });

            // --- Toggle Elements based on Flip State ---
            const isFront = !isFlipped;

            // Front Elements
            ['canvas-avatar-container', 'canvas-line-name', 'canvas-line-date', 'canvas-line-addr'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = isFront ? 'flex' : 'none';
            });

            // Back Elements
            ['canvas-date-line', 'canvas-message-box', 'canvas-qr-container', 'canvas-spotify-container'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = isFront ? 'none' : 'flex';
            });

            // Re-apply font because template mode overrides some styles
            const currentFont = isTemplateMode ? 'font-vt323' : document.getElementById('font-selector').value;
            updateFont(currentFont);
        }


        function updateTextColor(c) {
            const renders = document.querySelectorAll('.data-render');
            renders.forEach(el => el.style.color = c);
        }

        function updateTextFont(f) {
            const renders = document.querySelectorAll('.data-render');
            renders.forEach(el => {
                el.className = el.className.replace(/font-[a-z-]+/g, '') + ' ' + f;
            });
        }

        function toggleFrame(targetId, btn) {
            const el = document.getElementById(targetId);
            el.classList.toggle('border-none');
            btn.classList.toggle('bg-blue-500');
            btn.classList.toggle('text-white');
        }

        function updatePhotoRotation(v) {
            photoRot = v;
            document.getElementById('canvas-img').style.transform = `translate(calc(-50% + ${photoX}px), calc(-50% + ${photoY}px)) scale(${photoScale / 100}) rotate(${photoRot}deg)`;
            document.getElementById('photo-rot-val').innerText = v + '°';
        }
        window.toggleAuth = function (show) { window.location.href = "login.html"; };

        function serializeProject() {
            const manifest = {
                id: designDraft.id || 'unassigned',
                sideA: {
                    header: document.getElementById('studio-header').value,
                    name: document.getElementById('studio-name').value,
                    date: document.getElementById('studio-date').value,
                    addr: document.getElementById('studio-addr').value,
                    avatar: {
                        src: document.getElementById('canvas-img').src,
                        x: document.getElementById('canvas-avatar-container').getAttribute('data-x'),
                        y: document.getElementById('canvas-avatar-container').getAttribute('data-y'),
                        w: document.getElementById('canvas-avatar-container').style.width,
                        h: document.getElementById('canvas-avatar-container').style.height
                    },
                    drawing: document.getElementById('drawing-layer').toDataURL()
                },
                sideB: {
                    date: document.getElementById('studio-date-b').value,
                    message: document.getElementById('studio-message-b').value,
                    spotify: {
                        link: designDraft.spotifyLink || '',
                        color: document.getElementById('svg-spotify-logo').style.fill,
                        x: document.getElementById('canvas-spotify-container').getAttribute('data-x'),
                        y: document.getElementById('canvas-spotify-container').getAttribute('data-y'),
                        w: document.getElementById('canvas-spotify-container').style.width,
                        h: document.getElementById('canvas-spotify-container').style.height,
                        rot: document.getElementById('canvas-spotify-container').getAttribute('data-angle')
                    },
                    qr: {
                        link: designDraft.qrLink || '',
                        color: document.getElementById('svg-qr-placeholder').style.fill,
                        x: document.getElementById('canvas-qr-container').getAttribute('data-x'),
                        y: document.getElementById('canvas-qr-container').getAttribute('data-y'),
                        w: document.getElementById('canvas-qr-container').style.width,
                        h: document.getElementById('canvas-qr-container').style.height,
                        rot: document.getElementById('canvas-qr-container').getAttribute('data-angle')
                    },
                    drawing: document.getElementById('drawing-layer-back').toDataURL()
                },
                lastSaved: new Date().toISOString()
            };
            return manifest;
        }

        async function submitDesign() {
            const user = SanctuaryEngine.getCurrentUser();
            if (!user) {
                // Keep the work on this device, and say why we are leaving the studio
                triggerAutoSave();
                const hint = document.getElementById('publish-hint');
                if (hint) hint.classList.remove('hidden');
                setTimeout(() => { window.location.href = "login.html"; }, 1800);
                return;
            }

            // 1. Final Save current version
            versionStates[activeVersion] = captureState();
            document.querySelector(`.${activeVersion}-check`).classList.remove('hidden');

            // 2. Validate Couple Set
            if (isCoupleSet) {
                const bfReady = versionStates.bf && versionStates.bf.drawings;
                const gfReady = versionStates.gf && versionStates.gf.drawings;
                if (!bfReady || !gfReady) {
                    alert("👫 Couple Set Requirement: Please finalize BOTH Boyfriend and Girlfriend versions before ordering!");
                    return;
                }
            }

            const loader = document.getElementById('save-loader');
            loader.classList.remove('hidden');

            try {
                // Determine payload: single or dual
                let payload;
                if (isCoupleSet) {
                    payload = {
                        orderType: 'Couple Set (His & Hers)',
                        designs: versionStates,
                        finalizedAt: new Date().toISOString()
                    };
                } else {
                    payload = serializeProject();
                }

                const cardId = designDraft.id || "card_" + Math.random().toString(36).substr(2, 9);

                await saveUserCard(cardId, {
                    productionManifest: payload,
                    lastUpdate: Date.now()
                });

                console.log("Design Saved Successfully!", payload);

                // Visual Success state
                loader.innerHTML = `
                    <div class="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center mb-8">
                        <i class="ri-loader-4-line animate-spin text-6xl text-green-500"></i>
                    </div>
                    <h3 class="text-5xl font-black mb-4">Securing Order...</h3>
                    <p class="text-2xl text-gray-400 mb-8">Redirecting to checkout</p>
                `;

                setTimeout(() => {
                    window.location.href = "checkout.html?draft_id=" + cardId;
                }, 800);

            } catch (error) {
                console.error("Save failed:", error);
                alert("Magic leak! We couldn't save your design. Please try again.");
                loader.classList.add('hidden');
            }
        }
        async function submitOrder() {
            const loader = document.getElementById('save-loader');
            loader.classList.remove('hidden');

            try {
                // 1. Prepare Metadata
                /* the summary is a picture the customer sends on WhatsApp: it
                   speaks the language the site is in, like every other line */
                const isAr = (document.documentElement.getAttribute('data-lang') || 'ar') === 'ar';
                const userName = document.getElementById('studio-name')?.value || (isAr ? 'من غير اسم' : 'Anonymous Lover');
                const activeTheme = isTemplateMode
                    ? (isAr ? 'إصدار الأزواج من أثر' : 'Athr Pairs Edition')
                    : (isAr ? 'تصميم خاص' : 'Custom Design');
                const activeVersionLabel = activeVersion === 'bf' ? 'Boyfriend' : 'Girlfriend';
                const dateStr = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-GB');
                // the price lives in shop-config.js; a price that is not set shows a dash
                const shopCfg = (window.ZEKRA_SHOP || {});
                const shopItems = (shopCfg.items || {});
                const priceVal = isTemplateMode ? (shopItems.pairs || {}).price : (shopItems.custom || {}).price;
                // he asked for the number off every customer screen; the value stays
                // in shop-config.js and the summary says what happens instead
                const price = isAr ? 'السعر بنتفق عليه على واتساب' : 'The price is agreed on WhatsApp';

                // 2. Prepare Summary Render
                document.getElementById('sum-name').innerText = userName;
                document.getElementById('sum-desc').innerText = activeTheme;
                document.getElementById('sum-date').innerText = dateStr;
                document.getElementById('sum-price').innerText = price;

                // 3. Capture Screenshots (Card Design + Order Summary)
                const cardContainer = document.getElementById('card-container');
                const summaryContainer = document.getElementById('checkout-summary-render');

                const cardCanvas = await html2canvas(cardContainer, { scale: 2, useCORS: true, backgroundColor: null });
                const summaryCanvas = await html2canvas(summaryContainer, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });

                const cardImg = cardCanvas.toDataURL('image/png');
                const summaryImg = summaryCanvas.toDataURL('image/png');

                // 4. Log to Master HQ (Unified Order Pipeline)
                if (typeof firebase !== 'undefined') {
                    const orderId = "ORD-" + Math.random().toString(36).substr(2, 6).toUpperCase();
                    const state = captureState();
                    try {
                        // The order is placed before the customer has an account, and the
                        // rules accept that create from a visitor with no session: an
                        // anonymous sign-in here only made a user nobody would ever delete.
                        const orderPayload = {
                            id: orderId,
                            customerName: userName,
                            customerPhone: "010XXXXXXXX",
                            customerAddress: "Web Submission",
                            paymentMethod: "Pre-Auth",
                            channel: "أثر Studio",
                            designConfig: state,
                            createdAt: firebase.database.ServerValue.TIMESTAMP,
                            status: 'pending'
                        };
                        // The order carries the signed-in account, so the customer can
                        // find it again on another device. Anonymous orders are unchanged.
                        const zkAccount = (window.ZekraAccount && window.ZekraAccount.current) ? window.ZekraAccount.current() : null;
                        if (zkAccount) {
                            orderPayload.uid = zkAccount.uid;
                            orderPayload.accountEmail = zkAccount.email;
                        }
                        await firebase.database().ref('orders_database').push(orderPayload);
                        if (zkAccount) {
                            // Account copy without the inline drawings: they are large, and
                            // orders_database keeps the full design for the master view.
                            const accountCopy = Object.assign({}, orderPayload);
                            if (accountCopy.designConfig && accountCopy.designConfig.drawings) {
                                accountCopy.designConfig = Object.assign({}, accountCopy.designConfig, { drawings: { sideA: '', sideB: '' } });
                            }
                            window.ZekraAccount.saveOrder(orderId, accountCopy);
                        }
                        console.log("Unified Order Pipeline: Order synced to Master HQ", orderId);
                    } catch (orderErr) {
                        // Never block the customer's download because the log write failed.
                        console.warn("Order log failed:", orderErr && orderErr.message);
                    }
                }

                // 5. Setup Action Buttons
                const btnDownload = document.getElementById('btn-download-order');
                const btnWA = document.getElementById('btn-wa-order');

                btnDownload.onclick = () => {
                    // Download Card
                    const link1 = document.createElement('a');
                    link1.download = `أثر_Card_${userName}.png`;
                    link1.href = cardImg;
                    link1.click();

                    // Download Summary after a small delay
                    setTimeout(() => {
                        const link2 = document.createElement('a');
                        link2.download = `أثر_Order_Summary_${userName}.png`;
                        link2.href = summaryImg;
                        link2.click();
                        alert("✅ Both images downloaded! Now click 'Send to أثر' to finish.");
                    }, 500);
                };

                const message = `*✨ NEW أثر ORDER ✨*\n\nHello أثر! I want to order this card.\n\n*Order Details:*\n- Name: ${userName}\n- Template: ${activeTheme}\n- Total Price: ${price}\n- Date: ${dateStr}\n\n_I have downloaded my design and summary. Attaching them now!_`;
                const waUrl = `https://wa.me/+201090672847?text=${encodeURIComponent(message)}`;
                btnWA.onclick = () => window.open(waUrl, '_blank');

                loader.classList.add('hidden');
                gs('order-success-modal', 'display', 'flex');

            } catch (err) {
                console.error("Order process failed:", err);
                alert("Magic leak! We couldn't package your order. Please try again.");
                loader.classList.add('hidden');
            }
        }
        function openAuth() {
            window.location.href = "login.html";
        }

        document.addEventListener('DOMContentLoaded', async () => {
            // TASK: Immediate Session & Role Validation
            if (typeof SanctuaryEngine !== 'undefined') {
                const session = SanctuaryEngine.checkSession(false);
            }
            
            /* interactjs now arrives with the studio, so the landing has
               nothing to set up here until the studio opens */
            if (typeof interact === 'function') initInteract();
            
            // TASK 3: Action Logic (URL Parameters)
            const urlParams = new URLSearchParams(window.location.search);
            const sideParam = urlParams.get('side'); // bf or gf
            const modeParam = urlParams.get('mode'); // view
            const adminEdit = urlParams.get('admin_edit');
            const targetUID = urlParams.get('v');

            if (targetUID) {
                console.log("Admin Context: Targeting User ID", targetUID);
                if (typeof SanctuaryEngine !== 'undefined') {
                    SanctuaryEngine.setActiveUID(targetUID);
                    if (adminEdit === 'true') SanctuaryEngine.setOverride(true);
                }
            }

            /* The studio is not his yet. A visitor must not open it by typing
               ?mode=view on the landing page, so the preview now needs the vault it
               is previewing. The only caller that ever passes mode=view is the
               master panel (studio.html?v=<user>&side=..&mode=view), and it always
               sends a target uid. Nothing is deleted: the studio and its page are
               untouched, the bare parameter just does nothing. */
            if (modeParam === 'view' && targetUID) {
                document.body.classList.add('mode-read-only');
                const studioOverlay = document.getElementById('studio-overlay');
                if (studioOverlay) studioOverlay.classList.add('read-only-preview');
                // Automatically open studio in view mode
                setTimeout(() => toggleStudio(true, 'soulmate_fixed'), 500);
            } else if (targetUID) {
                // If editing, auto-open studio
                setTimeout(() => toggleStudio(true, 'soulmate_fixed'), 500);
            }

            if (sideParam === 'gf') {
                setTimeout(() => { if (typeof switchVersion === 'function') switchVersion('gf'); }, 1000);
            }

            // Refresh Header Auth State (Smart Redirect & Dynamic Identity)
            if (typeof SanctuaryEngine !== 'undefined') {
                const user = SanctuaryEngine.getCurrentUser();
                const authBtn = document.getElementById('btn-login-redirect');

                if (user) {
                    if (authBtn) {
                        authBtn.href = "vault.html";
                        /* the room is called بيننا in Arabic everywhere else on
                           the page; the header door says the same word */
                        authBtn.innerHTML = `<i class="ri-safe-2-line mr-2 text-[var(--color-accent)]"></i> ` +
                            (document.documentElement.getAttribute('data-lang') === 'en' ? 'MY VAULT' : 'بيننا');
                    }

                    // Load Identity Data
                    if (typeof SanctuaryEngine.getVaultPath === 'function') {
                        const idPath = SanctuaryEngine.getVaultPath('identity');
                        if (idPath) {
                            SanctuaryEngine.getRef(idPath).on('value', snap => {
                                const idData = snap.val();
                                if (idData) {
                                    // Update Names
                                    if (idData.globalName) {
                                        const heroTitle = document.querySelector('h1');
                                        if (heroTitle) heroTitle.innerText = idData.globalName;
                                    }
                                    // Update Social Links
                                    const waBtn = document.querySelector('.social-link.wa');
                                    const igBtn = document.querySelector('.social-link.ig');
                                    const tkBtn = document.querySelector('.social-link.snap');

                                    if (idData.ig && igBtn) igBtn.href = idData.ig;
                                    if (idData.tk && tkBtn) tkBtn.href = idData.tk;
                                }
                            });
                        }
                    }

                    // Load Dual-Auth Labels for Card Identity
                    const vaultId = SanctuaryEngine.getActiveUID();
                    if (vaultId) {
                        firebase.database().ref(`users/${vaultId}/settings/dualAuth`).on('value', snap => {
                            const auth = snap.val();
                            if (auth) {
                                const labelA = (auth.a_u || "Boyfriend").toUpperCase() + " ID";
                                const labelB = (auth.b_u || "Girlfriend").toUpperCase() + "'S LICENCE";

                                const inpA = document.getElementById('studio-header-label');
                                if (inpA) inpA.value = labelA;

                                const headB = document.getElementById('canvas-header-back-label-render');
                                if (headB) headB.innerText = labelB;

                                if (typeof updateLivePreview === 'function') updateLivePreview();
                                console.log("Studio Labels Synced:", labelA, "&", labelB);
                            }
                        });
                    }
                }
            }
        });
