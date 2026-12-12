/**
 * ZEKRA COMPANION, SHARED SPACE, DAILY RITUALS & MOMENTS LOG
 * Integrates seamlessly with SanctuaryEngine, cardId, and Firebase RTDB.
 */

(function () {
    'use strict';

    if (window.ZekraCompanion) return;

    const PET_OPTIONS = {
        buddy: [
            { id: 'pup', emoji: '🐶', label: 'Puppy' },
            { id: 'dog', emoji: '🐕', label: 'Walking Dog' },
            { id: 'poodle', emoji: '🐩', label: 'Fluffy Poodle' },
            { id: 'paws', emoji: '🐾', label: 'Little Paws' }
        ],
        touch: [
            { id: 'none', emoji: '', label: 'None' },
            { id: 'scarf', emoji: '🧣', label: 'Scarf' },
            { id: 'bow', emoji: '🎀', label: 'Ribbon' },
            { id: 'shades', emoji: '🕶️', label: 'Shades' },
            { id: 'flower', emoji: '🌸', label: 'Flower' },
            { id: 'coffee', emoji: '☕', label: 'Coffee' },
            { id: 'music', emoji: '🎧', label: 'Music' }
        ],
        ring: [
            { id: 'blush', label: 'Blush', color: '#F2C7D4', fill: '#FCE8EF' },
            { id: 'cream', label: 'Cream', color: '#E6D6C2', fill: '#FFFDF7' },
            { id: 'sage', label: 'Sage', color: '#B7CEBA', fill: '#EEF5EF' },
            { id: 'honey', label: 'Honey', color: '#E8C594', fill: '#FDF5E6' },
            { id: 'mist', label: 'Mist', color: '#CBBFE0', fill: '#F3EFFA' }
        ],
        mood: [
            { id: 'cozy', label: 'Cozy', whisper: 'just happy to be near you' },
            { id: 'playful', label: 'Playful', whisper: 'tail wagging softly' },
            { id: 'sleepy', label: 'Sleepy', whisper: 'curled up in the sun' },
            { id: 'missing', label: 'Missing You', whisper: 'keeping your spot warm' }
        ]
    };

    const TIME_MODES = [
        { id: 'morning', label: 'Morning', emoji: '🌤️', className: '' },
        { id: 'evening', label: 'Evening', emoji: '🌇', className: 'mode-evening' },
        { id: 'night', label: 'Cozy Night', emoji: '🌙', className: 'mode-night' }
    ];

    function getTodayKey() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function getCardId() {
        if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getActiveUID) {
            const u = SanctuaryEngine.getActiveUID();
            if (u && u !== 'undefined' && u !== 'null') return u;
        }
        if (window.currentUser && window.currentUser !== 'undefined' && window.currentUser !== 'null') {
            return window.currentUser;
        }
        return 'yoyo&jojo';
    }

    function getActiveSide() {
        if (window.currentSide === 'A' || window.currentSide === 'B') return window.currentSide;
        try {
            const saved = localStorage.getItem('zekra_partner_side');
            if (saved === 'A' || saved === 'B') return saved;
        } catch (e) {}
        if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.getCurrentUser) {
            const u = SanctuaryEngine.getCurrentUser();
            if (u && (u.side === 'A' || u.side === 'B')) return u.side;
        }
        return 'A';
    }

    function getPartnerNames() {
        const zk = window.__zkPartnerNames || {};
        const a = (zk.a && zk.a !== 'A' && zk.a !== 'Partner A') ? zk.a : 'Partner A';
        const b = (zk.b && zk.b !== 'B' && zk.b !== 'Partner B') ? zk.b : 'Partner B';
        return { A: a, B: b };
    }

    function defaultPet(name) {
        return {
            name,
            buddy: 'pup',
            touch: 'none',
            ring: 'blush',
            mood: 'cozy',
            pats: 0,
            lastActiveDate: getTodayKey()
        };
    }

    const localState = {
        companions: {
            A: defaultPet('Mochi'),
            B: { ...defaultPet('Biscuit'), ring: 'sage' },
            timeIndex: 0
        },
        rituals: {
            photo: { A: null, B: null },
            note: { A: null, B: null },
            doodle: { A: null, B: null },
            voice: { A: null, B: null }
        },
        moments: [],
        studioOpen: false,
        modalOpen: false,
        activeTab: 'space',
        momentFilter: 'all',
        momentToneDraft: 'warmth',
        petDocked: false,
        petPos: null
    };

    let listenersAttachedFor = null;
    let activeAudio = null;
    let activeAudioBtn = null;
    let mediaRecorder = null;
    let recordedChunks = [];
    let recordingInterval = null;
    let recordingSeconds = 0;
    let speechTimer = null;
    let modalWhisperTimer = null;
    let hasBoundEvents = false;

    function getCacheKey(cardId) {
        return `zekra_companion_v1_${cardId}`;
    }

    function getDevicePrefsKey() {
        return 'zekra_companion_ui_prefs_v1';
    }

    function loadLocalCaches(cardId) {
        try {
            const raw = localStorage.getItem(getCacheKey(cardId));
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed.companions) {
                    localState.companions.A = { ...defaultPet('Mochi'), ...(parsed.companions.A || {}) };
                    localState.companions.B = { ...defaultPet('Biscuit'), ring: 'sage', ...(parsed.companions.B || {}) };
                    if (typeof parsed.companions.timeIndex === 'number') localState.companions.timeIndex = parsed.companions.timeIndex;
                }
                if (parsed.ritualsDate === getTodayKey() && parsed.rituals) {
                    localState.rituals = parsed.rituals;
                }
                if (Array.isArray(parsed.moments)) {
                    localState.moments = parsed.moments;
                }
            }
            const prefs = JSON.parse(localStorage.getItem(getDevicePrefsKey()) || '{}');
            if (typeof prefs.petDocked === 'boolean') localState.petDocked = prefs.petDocked;
            if (prefs.petPos && typeof prefs.petPos.x === 'number') localState.petPos = prefs.petPos;
        } catch (e) {}
    }

    function saveLocalCaches(cardId) {
        try {
            localStorage.setItem(getCacheKey(cardId), JSON.stringify({
                companions: localState.companions,
                ritualsDate: getTodayKey(),
                rituals: localState.rituals,
                moments: localState.moments.slice(0, 40)
            }));
        } catch (e) {}
    }

    function saveDevicePrefs() {
        try {
            localStorage.setItem(getDevicePrefsKey(), JSON.stringify({
                petDocked: localState.petDocked,
                petPos: localState.petPos
            }));
        } catch (e) {}
    }

    async function writeNode(subPath, payload, method = 'set') {
        const cardId = getCardId();
        saveLocalCaches(cardId);
        if (!window.firebaseData) return null;
        if (method === 'push') {
            const key = (payload && payload.id) || window.firebaseData.ref(`users/${cardId}/${subPath}`).push().key || ('zk_' + Date.now());
            const item = { ...payload, id: key };
            await Promise.allSettled([
                window.firebaseData.ref(`users/${cardId}/${subPath}/${key}`).set(item),
                window.firebaseData.ref(`cards/${cardId}/${subPath}/${key}`).set(item)
            ]);
            return key;
        }
        await Promise.allSettled([
            window.firebaseData.ref(`users/${cardId}/${subPath}`).set(payload),
            window.firebaseData.ref(`cards/${cardId}/${subPath}`).set(payload)
        ]);
        return null;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatNowTime() {
        return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }

    function getVaultCounts() {
        const memories = (window.vaultState && Array.isArray(window.vaultState.g)) ? window.vaultState.g.length : 0;
        const planItems = document.querySelectorAll('#plans-list-container > div').length;
        const hasEmptyPlaceholder = document.querySelector('#plans-list-container')?.textContent?.includes('No plans added yet');
        const plans = hasEmptyPlaceholder ? 0 : planItems;
        return { memories, plans };
    }

    function getCompletedRitualCount() {
        let count = 0;
        if (localState.rituals.photo.A || localState.rituals.photo.B) count++;
        if (localState.rituals.note.A || localState.rituals.note.B) count++;
        if (localState.rituals.doodle.A || localState.rituals.doodle.B) count++;
        if (localState.rituals.voice.A || localState.rituals.voice.B) count++;
        return count;
    }

    function getSharedGrowthPoints() {
        const { memories, plans } = getVaultCounts();
        const pats = (localState.companions.A.pats || 0) + (localState.companions.B.pats || 0);
        return memories + plans + getCompletedRitualCount() * 2 + Math.floor(pats / 2);
    }

    function getPetStageInfo() {
        const pts = getSharedGrowthPoints();
        if (pts >= 14) return { level: 4, title: 'Blooming Bestie', pct: 100, plant: '🌸 In Full Bloom' };
        if (pts >= 9)  return { level: 3, title: 'Cozy Companion', pct: 76, plant: '🌷 Budding' };
        if (pts >= 4)  return { level: 2, title: 'Playful Pup', pct: 50, plant: '🌿 Sprouting' };
        return { level: 1, title: 'Sleepy Pup', pct: 25, plant: '🌱 Seedling' };
    }

    function isQuietRestingDay() {
        const today = getTodayKey();
        const aDate = localState.companions.A.lastActiveDate || today;
        const bDate = localState.companions.B.lastActiveDate || today;
        const anyDoneToday = getCompletedRitualCount() > 0;
        return !anyDoneToday && aDate !== today && bDate !== today;
    }

    function getBuddyEmoji(pet) {
        const found = PET_OPTIONS.buddy.find(b => b.id === (pet && pet.buddy));
        return found ? found.emoji : '🐶';
    }

    function getTouchEmoji(touchId, stageLevel) {
        if (!touchId || touchId === 'none') {
            return stageLevel >= 4 ? '🌸' : '';
        }
        const found = PET_OPTIONS.touch.find(t => t.id === touchId);
        return found ? found.emoji : '';
    }

    function getRingSpec(ringId) {
        return PET_OPTIONS.ring.find(r => r.id === ringId) || PET_OPTIONS.ring[0];
    }

    function getLatestEntry(pairObj) {
        if (!pairObj) return null;
        if (pairObj.A && pairObj.B) {
            return (pairObj.B.updatedAt || 0) >= (pairObj.A.updatedAt || 0) ? pairObj.B : pairObj.A;
        }
        return pairObj.A || pairObj.B || null;
    }

    function showPetSpeech(msg) {
        if (localState.modalOpen) {
            const whisperEl = document.getElementById('zk-modal-whisper');
            if (whisperEl) {
                whisperEl.textContent = msg;
                whisperEl.classList.remove('hidden');
                clearTimeout(modalWhisperTimer);
                modalWhisperTimer = setTimeout(() => whisperEl.classList.add('hidden'), 2400);
                return;
            }
        }
        const bubble = document.getElementById('zk-floating-pet-bubble');
        const textEl = document.getElementById('zk-floating-pet-speech');
        if (!bubble || !textEl) return;
        textEl.textContent = msg;
        bubble.classList.remove('hidden');
        clearTimeout(speechTimer);
        speechTimer = setTimeout(() => bubble.classList.add('hidden'), 2800);
    }

    function setActiveTab(tabName) {
        const nextTab = ['space', 'rituals', 'moments'].includes(tabName) ? tabName : 'space';
        localState.activeTab = nextTab;
        document.querySelectorAll('#zk-corner-modal .zk-tab-btn').forEach(btn => {
            const isMatch = btn.dataset.zkTab === nextTab;
            btn.classList.toggle('is-active', isMatch);
            btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        });
        document.querySelectorAll('#zk-corner-modal .zk-tab-panel').forEach(panel => {
            panel.classList.toggle('is-active', panel.dataset.zkPanel === nextTab);
        });
    }

    function openModal(tabName) {
        const modal = document.getElementById('zk-corner-modal');
        const petEl = document.getElementById('zk-floating-pet');
        if (!modal) return;
        if (tabName) setActiveTab(tabName);
        else setActiveTab(localState.activeTab);
        localState.modalOpen = true;
        modal.hidden = false;
        requestAnimationFrame(() => modal.classList.add('is-open'));
        if (petEl) petEl.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
        renderAll();
    }

    function closeModal() {
        const modal = document.getElementById('zk-corner-modal');
        const petEl = document.getElementById('zk-floating-pet');
        if (!modal) return;
        localState.modalOpen = false;
        modal.classList.remove('is-open');
        if (petEl) petEl.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        setTimeout(() => {
            if (!localState.modalOpen) modal.hidden = true;
        }, 230);
    }

    function renderFloatingPet() {
        const side = getActiveSide();
        const otherSide = side === 'A' ? 'B' : 'A';
        const pet = localState.companions[side] || defaultPet('Mochi');
        const stage = getPetStageInfo();
        const ring = getRingSpec(pet.ring);
        const touchEmoji = getTouchEmoji(pet.touch, stage.level);
        const buddyEmoji = getBuddyEmoji(pet);
        const resting = isQuietRestingDay();

        const petWrap = document.getElementById('zk-floating-pet');
        const orb = document.getElementById('zk-floating-pet-orb');
        const emojiEl = document.getElementById('zk-floating-pet-emoji');
        const touchEl = document.getElementById('zk-floating-pet-touch');
        const sleepEl = document.getElementById('zk-floating-pet-sleep');
        const dotEl = document.getElementById('zk-pet-activity-dot');
        const tagEl = document.getElementById('zk-floating-pet-tag');
        const headOrb = document.getElementById('zk-modal-head-orb');
        const headEmoji = document.getElementById('zk-modal-head-emoji');
        const headTitle = document.getElementById('zk-modal-title');
        const tabPetIcon = document.getElementById('zk-tab-pet-icon');
        if (!petWrap || !orb) return;

        petWrap.classList.toggle('is-docked', Boolean(localState.petDocked));
        const dockLabel = document.getElementById('zk-pet-dock-label');
        if (dockLabel) dockLabel.textContent = localState.petDocked ? 'Float' : 'Tuck';

        if (localState.petPos && typeof localState.petPos.x === 'number' && typeof localState.petPos.y === 'number') {
            petWrap.style.left = `${localState.petPos.x}px`;
            petWrap.style.top = `${localState.petPos.y}px`;
            petWrap.style.right = 'auto';
            petWrap.style.bottom = 'auto';
        } else {
            petWrap.style.left = '';
            petWrap.style.top = '';
            petWrap.style.right = '';
            petWrap.style.bottom = '';
        }

        orb.style.borderColor = ring.color;
        orb.style.backgroundColor = ring.fill;
        if (headOrb) {
            headOrb.style.borderColor = ring.color;
            headOrb.style.backgroundColor = ring.fill;
        }
        if (emojiEl) emojiEl.textContent = buddyEmoji;
        if (headEmoji) headEmoji.textContent = buddyEmoji;
        if (tabPetIcon) tabPetIcon.textContent = buddyEmoji;
        if (headTitle) headTitle.textContent = `${pet.name || 'Our Little'} Corner`;
        if (touchEl) {
            if (touchEmoji) {
                touchEl.textContent = touchEmoji;
                touchEl.classList.remove('hidden');
            } else {
                touchEl.classList.add('hidden');
            }
        }
        if (sleepEl) sleepEl.classList.toggle('hidden', !resting);
        if (dotEl) {
            const hasUnreadMoment = localState.moments.some(m => m.toSide === side && !m.ackText);
            const partnerDidRitual = ['photo', 'note', 'doodle', 'voice'].some(k => localState.rituals[k][otherSide] && !localState.rituals[k][side]);
            dotEl.classList.toggle('hidden', !(hasUnreadMoment || partnerDidRitual));
        }
        if (tagEl) tagEl.textContent = `${pet.name || 'Pup'} · Lv.${stage.level}`;
    }

    function renderSpaceBoard() {
        const names = getPartnerNames();
        const side = getActiveSide();
        const stage = getPetStageInfo();
        const pts = getSharedGrowthPoints();
        const { memories, plans } = getVaultCounts();
        const resting = isQuietRestingDay();
        const timeMode = TIME_MODES[(localState.companions.timeIndex || 0) % TIME_MODES.length];

        const board = document.getElementById('zk-space-board');
        if (board) board.className = `zk-space-board ${timeMode.className}`.trim();
        const timeEmoji = document.getElementById('zk-space-time-emoji');
        const timeLabel = document.getElementById('zk-time-label');
        if (timeEmoji) timeEmoji.textContent = timeMode.emoji;
        if (timeLabel) timeLabel.textContent = timeMode.label;

        ['A', 'B'].forEach(s => {
            const pet = localState.companions[s] || defaultPet(s === 'A' ? 'Mochi' : 'Biscuit');
            const ring = getRingSpec(pet.ring);
            const touchEmoji = getTouchEmoji(pet.touch, stage.level);
            const buddyEmoji = getBuddyEmoji(pet);
            const moodLabel = resting
                ? 'napping 💤'
                : (PET_OPTIONS.mood.find(m => m.id === pet.mood)?.label.toLowerCase() || 'cozy');

            const slot = document.getElementById(s === 'A' ? 'zk-space-pet-a' : 'zk-space-pet-b');
            if (slot) {
                slot.innerHTML = `
                    <div class="zk-mini-orb" style="border-color:${ring.color};background:${ring.fill}">
                        <span>${buddyEmoji}</span>
                        ${touchEmoji ? `<span class="zk-mini-touch">${touchEmoji}</span>` : ''}
                    </div>
                    <div class="zk-mini-info">
                        <strong>${escapeHtml(pet.name || names[s] + "'s Pup")}</strong>
                        <span>${escapeHtml(names[s])} · ${moodLabel}</span>
                    </div>
                `;
            }
        });

        const activePet = localState.companions[side];
        const stageEl = document.getElementById('zk-pet-stage-label');
        const ptsEl = document.getElementById('zk-pet-points-label');
        const fillEl = document.getElementById('zk-pet-growth-fill');
        const hintEl = document.getElementById('zk-pet-stage-hint');
        if (stageEl) stageEl.textContent = `Stage ${stage.level} · ${stage.title} ${getBuddyEmoji(activePet)}`;
        if (ptsEl) ptsEl.textContent = `${pts} ${pts === 1 ? 'moment' : 'moments'}`;
        if (fillEl) fillEl.style.width = `${stage.pct}%`;
        if (hintEl) {
            hintEl.textContent = resting
                ? 'Resting quietly until you are back.'
                : 'Grows quietly as you two check in.';
        }

        const latestPhoto = getLatestEntry(localState.rituals.photo);
        const photoSlot = document.getElementById('zk-space-photo-slot');
        if (photoSlot) {
            photoSlot.innerHTML = (latestPhoto && latestPhoto.dataUrl)
                ? `<img src="${latestPhoto.dataUrl}" alt="Today's snapshot">`
                : `<span class="zk-empty-txt">No snap yet</span>`;
        }

        const latestNote = getLatestEntry(localState.rituals.note);
        const noteSlot = document.getElementById('zk-space-note-slot');
        if (noteSlot) noteSlot.textContent = latestNote ? `"${latestNote.text}"` : 'Blank page today.';

        const latestDoodle = getLatestEntry(localState.rituals.doodle);
        const doodleSlot = document.getElementById('zk-space-doodle-slot');
        if (doodleSlot) {
            doodleSlot.innerHTML = (latestDoodle && latestDoodle.dataUrl)
                ? `<img src="${latestDoodle.dataUrl}" alt="Desk doodle">`
                : `<span class="zk-empty-txt">Fresh paper</span>`;
        }

        const plantLine = document.getElementById('zk-space-plant-line');
        const plansLine = document.getElementById('zk-space-plans-line');
        if (plantLine) plantLine.textContent = `${stage.plant} · ${memories} memories`;
        if (plansLine) plansLine.textContent = `📖 ${plans} saved plans`;

        const latestVoice = getLatestEntry(localState.rituals.voice);
        const voiceBtn = document.getElementById('zk-space-voice-pill');
        if (voiceBtn) {
            if (latestVoice) {
                voiceBtn.classList.remove('hidden');
                const vLabel = document.getElementById('zk-space-voice-label');
                if (vLabel) vLabel.textContent = `${names[latestVoice.side]}'s hello`;
                voiceBtn.dataset.voiceSide = latestVoice.side;
            } else {
                voiceBtn.classList.add('hidden');
            }
        }
    }

    function renderPetStudio() {
        const side = getActiveSide();
        const names = getPartnerNames();
        const pet = localState.companions[side];
        const stage = getPetStageInfo();
        const ring = getRingSpec(pet.ring);
        const touchEmoji = getTouchEmoji(pet.touch, stage.level);

        const studioWrap = document.getElementById('zk-companion-studio');
        if (studioWrap) studioWrap.classList.toggle('hidden', !localState.studioOpen);

        const whoLabel = document.getElementById('zk-customize-who');
        const ownerLabel = document.getElementById('zk-studio-owner-name');
        if (whoLabel) whoLabel.textContent = names[side];
        if (ownerLabel) ownerLabel.textContent = names[side];

        const orb = document.getElementById('zk-studio-preview-orb');
        if (orb) {
            orb.style.borderColor = ring.color;
            orb.style.backgroundColor = ring.fill;
        }
        const emojiEl = document.getElementById('zk-studio-preview-emoji');
        if (emojiEl) emojiEl.textContent = getBuddyEmoji(pet);

        const touchBadge = document.getElementById('zk-studio-preview-touch');
        if (touchBadge) {
            if (touchEmoji) {
                touchBadge.textContent = touchEmoji;
                touchBadge.classList.remove('hidden');
            } else {
                touchBadge.classList.add('hidden');
            }
        }

        const nameInput = document.getElementById('zk-input-pet-name');
        if (nameInput && document.activeElement !== nameInput) {
            nameInput.value = pet.name || '';
        }

        const moodObj = PET_OPTIONS.mood.find(m => m.id === pet.mood) || PET_OPTIONS.mood[0];
        const caption = document.getElementById('zk-studio-caption');
        if (caption) {
            caption.textContent = isQuietRestingDay()
                ? 'Taking a quiet nap till you are back'
                : `Feeling ${moodObj.label.toLowerCase()} · ${moodObj.whisper}`;
        }

        document.querySelectorAll('#zk-studio-controls .zk-chips-wrap').forEach(container => {
            const prop = container.dataset.prop;
            const list = PET_OPTIONS[prop] || [];
            container.innerHTML = list.map(item => {
                const active = pet[prop] === item.id ? 'active' : '';
                const swatch = item.color ? `<span class="zk-swatch-dot" style="background:${item.fill};border-color:${item.color}"></span>` : '';
                const icon = item.emoji ? `<span>${item.emoji}</span>` : '';
                return `<button type="button" class="zk-studio-chip ${active}" data-prop="${prop}" data-val="${item.id}">${swatch}${icon}<span>${item.label}</span></button>`;
            }).join('');
        });
    }

    function renderRitualStatuses() {
        const names = getPartnerNames();
        const doneCount = getCompletedRitualCount();
        const badge = document.getElementById('zk-ritual-progress-badge');
        if (badge) badge.textContent = `${doneCount}/4`;

        const statusHints = {
            photo:  { none: 'Open for a photo', one: 'Your turn for a snap', both: 'Both snapped' },
            note:   { none: 'Blank corkboard',  one: 'Add yours too',       both: 'Notes pinned' },
            doodle: { none: 'Fresh paper',      one: 'Room for one more',   both: 'Both drew today' },
            voice:  { none: 'Quiet so far',     one: 'Say hello back',      both: 'Voices shared' }
        };

        ['photo', 'note', 'doodle', 'voice'].forEach(key => {
            const row = document.getElementById(`zk-status-${key}`);
            if (!row) return;
            const aDone = Boolean(localState.rituals[key].A);
            const bDone = Boolean(localState.rituals[key].B);
            const hintMap = statusHints[key];
            const stateHint = (aDone && bDone) ? hintMap.both : ((aDone || bDone) ? hintMap.one : hintMap.none);
            row.innerHTML = `
                <span class="zk-check-pill ${aDone ? 'done' : 'is-pending'}">
                    <i class="${aDone ? 'ri-check-line' : 'ri-heart-3-line'}"></i>
                    ${escapeHtml(names.A)}
                </span>
                <span class="zk-check-pill ${bDone ? 'done' : 'is-pending'}">
                    <i class="${bDone ? 'ri-check-line' : 'ri-heart-3-line'}"></i>
                    ${escapeHtml(names.B)}
                </span>
                <span class="zk-ritual-soft-status">${stateHint}</span>
            `;
        });

        const photoGrid = document.getElementById('zk-photo-preview-grid');
        if (photoGrid) {
            photoGrid.innerHTML = ['A', 'B'].map(s => {
                const item = localState.rituals.photo[s];
                if (!item) return '';
                return `
                    <div class="zk-snap-card">
                        <img src="${item.dataUrl}" alt="${escapeHtml(names[s])}'s snapshot">
                        <div class="zk-snap-cap">
                            <span>${escapeHtml(names[s])}</span>
                            <span>${escapeHtml(item.time)}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }

        const notesBox = document.getElementById('zk-pinned-notes-box');
        if (notesBox) {
            notesBox.innerHTML = ['A', 'B'].map(s => {
                const item = localState.rituals.note[s];
                if (!item) return '';
                return `
                    <div class="zk-pinned-note">
                        <span>${escapeHtml(names[s])} · ${escapeHtml(item.time)}</span>
                        <p>${escapeHtml(item.text)}</p>
                    </div>
                `;
            }).join('');
        }

        const doodleGal = document.getElementById('zk-doodle-saved-gallery');
        if (doodleGal) {
            doodleGal.innerHTML = ['A', 'B'].map(s => {
                const item = localState.rituals.doodle[s];
                if (!item) return '';
                return `
                    <div class="zk-doodle-mini">
                        <img src="${item.dataUrl}" alt="Doodle by ${escapeHtml(names[s])}">
                        <span>${escapeHtml(names[s])} · ${escapeHtml(item.time)}</span>
                    </div>
                `;
            }).join('');
        }

        const voiceList = document.getElementById('zk-voice-clips-list');
        if (voiceList) {
            voiceList.innerHTML = ['A', 'B'].map(s => {
                const item = localState.rituals.voice[s];
                if (!item) return '';
                return `
                    <div class="zk-voice-pill" data-voice-side="${s}">
                        <button type="button" class="zk-voice-play-btn" data-play-side="${s}" aria-label="Play voice postcard">
                            <i class="ri-play-fill"></i>
                        </button>
                        <div class="flex-1 min-w-0">
                            <strong class="block text-xs text-[#3A2D28]">${escapeHtml(names[s])}'s Voice Hello</strong>
                            <span class="text-[10.5px] text-[#7B6962]">${escapeHtml(item.durationLabel)} · Today only</span>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    function renderMomentsLog() {
        const side = getActiveSide();
        const otherSide = side === 'A' ? 'B' : 'A';
        const names = getPartnerNames();

        const dirEl = document.getElementById('zk-composer-direction');
        const filterMe = document.getElementById('zk-filter-forme-name');
        const countEl = document.getElementById('zk-moments-count-badge');
        if (dirEl) dirEl.textContent = `${names[side]} → ${names[otherSide]}`;
        if (filterMe) filterMe.textContent = names[side];
        if (countEl) countEl.textContent = String(localState.moments.length);

        const textarea = document.getElementById('zk-input-moment-text');
        const hint = document.getElementById('zk-moment-tone-hint');
        if (textarea && hint) {
            if (localState.momentToneDraft === 'tender') {
                textarea.placeholder = 'Something gentle you want to share...';
                hint.textContent = 'Handled softly, together.';
            } else {
                textarea.placeholder = 'Something you loved today...';
                hint.textContent = 'Shared with warmth.';
            }
        }

        const filtered = localState.moments.filter(m => {
            if (localState.momentFilter === 'warmth') return m.tone === 'warmth';
            if (localState.momentFilter === 'tender') return m.tone === 'tender';
            if (localState.momentFilter === 'for-me') return m.toSide === side;
            return true;
        });

        const feed = document.getElementById('zk-moments-feed');
        if (!feed) return;
        if (!filtered.length) {
            feed.innerHTML = `<div class="zk-moment-card"><p class="text-xs text-center text-[#9E8C85] f-qs">Nothing here yet — share a little moment above.</p></div>`;
            return;
        }

        feed.innerHTML = filtered.map(m => {
            const senderName = names[m.fromSide] || m.fromSide;
            const receiverName = names[m.toSide] || m.toSide;
            const isRecipient = side === m.toSide;
            const toneLabel = m.tone === 'tender' ? 'Tender Spot' : 'Warm Moment';
            const senderEmoji = getBuddyEmoji(localState.companions[m.fromSide]);

            let responseHtml = '';
            if (m.ackText) {
                responseHtml += `<div class="zk-ack-status mb-1.5"><i class="ri-check-double-line"></i> ${escapeHtml(receiverName)}: "${escapeHtml(m.ackText)}" · ${escapeHtml(m.ackTime || '')}</div>`;
            } else if (!isRecipient) {
                responseHtml += `<div class="text-[11px] italic text-[#9E8C85] f-qs">Sent softly to ${escapeHtml(receiverName)}</div>`;
            }
            if (m.replyText) {
                responseHtml += `<div class="zk-reply-bubble"><strong class="text-[#C45173]">${escapeHtml(receiverName)}:</strong> ${escapeHtml(m.replyText)}</div>`;
            }
            if (isRecipient && (!m.ackText || !m.replyText)) {
                const ackButtons = !m.ackText
                    ? `<div class="flex flex-wrap gap-1.5 mb-2">
                           <button type="button" class="zk-ack-btn" data-ack-id="${m.id}" data-ack-msg="I hear you">I hear you</button>
                           <button type="button" class="zk-ack-btn" data-ack-id="${m.id}" data-ack-msg="Held with love">Held with love</button>
                           <button type="button" class="zk-ack-btn" data-ack-id="${m.id}" data-ack-msg="Thank you 🤍">Thank you 🤍</button>
                       </div>`
                    : '';
                const replyInput = !m.replyText
                    ? `<form class="zk-reply-form zk-inline-row mt-1.5" data-reply-id="${m.id}">
                           <input type="text" maxlength="180" placeholder="Write back softly...">
                           <button type="submit" class="zk-btn-rose">Reply</button>
                       </form>`
                    : '';
                responseHtml += ackButtons + replyInput;
            }

            return `
                <article class="zk-moment-card tone-${m.tone}">
                    <div class="zk-moment-head">
                        <div class="zk-moment-who">
                            <span class="w-6 h-6 rounded-full bg-[#FAF3E0] border border-[#b68694]/25 inline-flex items-center justify-center text-xs">${senderEmoji}</span>
                            <span>${escapeHtml(senderName)} → ${escapeHtml(receiverName)}</span>
                        </div>
                        <span class="zk-moment-badge ${m.tone}">${toneLabel}</span>
                    </div>
                    <p class="text-[13px] font-semibold text-[#3A2D28] leading-relaxed f-qs">${escapeHtml(m.text)}</p>
                    <span class="block mt-1.5 text-[10.5px] text-[#9E8C85] f-qs">${escapeHtml(m.timestamp || '')}</span>
                    <div class="mt-2.5 pt-2.5 border-t border-dashed border-[#b68694]/25">${responseHtml}</div>
                </article>
            `;
        }).join('');
    }

    function renderAll() {
        renderFloatingPet();
        renderSpaceBoard();
        renderPetStudio();
        renderRitualStatuses();
        renderMomentsLog();
    }

    function resizePhotoToDataUrl(file, callback) {
        const reader = new FileReader();
        reader.onload = function (ev) {
            const img = new Image();
            img.onload = function () {
                const maxSide = 420;
                const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                const cvs = document.createElement('canvas');
                cvs.width = Math.round(img.width * scale);
                cvs.height = Math.round(img.height * scale);
                cvs.getContext('2d').drawImage(img, 0, 0, cvs.width, cvs.height);
                callback(cvs.toDataURL('image/jpeg', 0.72));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function createWarmSampleVoiceWav() {
        const sampleRate = 16000;
        const duration = 2.0;
        const length = Math.floor(sampleRate * duration);
        const buffer = new ArrayBuffer(44 + length * 2);
        const view = new DataView(buffer);
        const writeStr = (offset, str) => {
            for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
        };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + length * 2, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, 'data');
        view.setUint32(40, length * 2, true);
        const notes = [523.25, 659.25, 783.99, 659.25];
        for (let i = 0; i < length; i++) {
            const t = i / sampleRate;
            const idx = Math.min(notes.length - 1, Math.floor(t / 0.48));
            const localT = t - idx * 0.48;
            const env = Math.exp(-localT * 4.5) * Math.min(1, localT * 35);
            const sample = Math.sin(2 * Math.PI * notes[idx] * t) * 0.24 * env;
            view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
        }
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        return 'data:audio/wav;base64,' + btoa(binary);
    }

    function playVoiceSide(side) {
        const clip = localState.rituals.voice[side];
        if (!clip || !clip.dataUrl) return;
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
            if (activeAudioBtn) activeAudioBtn.innerHTML = '<i class="ri-play-fill"></i>';
        }
        const btn = document.querySelector(`.zk-voice-play-btn[data-play-side="${side}"]`);
        const audio = new Audio(clip.dataUrl);
        activeAudio = audio;
        activeAudioBtn = btn;
        if (btn) btn.innerHTML = '<i class="ri-pause-fill"></i>';
        audio.onended = () => {
            if (btn) btn.innerHTML = '<i class="ri-play-fill"></i>';
            activeAudio = null;
        };
        audio.play().catch(() => {});
    }

    async function startMicRecording() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
            showPetSpeech('try "Try Hello" if mic is unavailable');
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recordedChunks = [];
            try {
                mediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
            } catch (e) {
                mediaRecorder = new MediaRecorder(stream);
            }
            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) recordedChunks.push(e.data);
            };
            mediaRecorder.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
                const reader = new FileReader();
                reader.onloadend = async () => {
                    const side = getActiveSide();
                    const sec = Math.max(1, recordingSeconds);
                    const payload = {
                        side,
                        dataUrl: reader.result,
                        durationLabel: `0:${String(sec).padStart(2, '0')}`,
                        updatedAt: Date.now()
                    };
                    localState.rituals.voice[side] = payload;
                    localState.companions[side].lastActiveDate = getTodayKey();
                    renderAll();
                    showPetSpeech('listening to your voice 🐶');
                    await writeNode(`daily_rituals/${getTodayKey()}/voice/${side}`, payload);
                    await writeNode(`companions/${side}`, localState.companions[side]);
                };
                reader.readAsDataURL(blob);
            };
            mediaRecorder.start();
            recordingSeconds = 0;
            const liveEl = document.getElementById('zk-rec-live');
            const timerEl = document.getElementById('zk-rec-timer');
            if (liveEl) liveEl.classList.remove('hidden');
            if (timerEl) timerEl.textContent = 'Recording 0:00';
            clearInterval(recordingInterval);
            recordingInterval = setInterval(() => {
                recordingSeconds++;
                if (timerEl) timerEl.textContent = `Recording 0:${String(recordingSeconds).padStart(2, '0')}`;
                if (recordingSeconds >= 15) stopMicRecording();
            }, 1000);
        } catch (err) {
            showPetSpeech('mic permission needed — or try Sample Hello');
        }
    }

    function stopMicRecording() {
        clearInterval(recordingInterval);
        const liveEl = document.getElementById('zk-rec-live');
        if (liveEl) liveEl.classList.add('hidden');
        if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
    }

    function setupDoodleCanvas() {
        const canvas = document.getElementById('zk-doodle-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.2;

        let drawing = false;
        let currentColor = '#5C4A3D';
        let hasStrokes = false;

        function getPos(e) {
            const rect = canvas.getBoundingClientRect();
            return {
                x: (e.clientX - rect.left) * (canvas.width / rect.width),
                y: (e.clientY - rect.top) * (canvas.height / rect.height)
            };
        }

        canvas.addEventListener('pointerdown', (e) => {
            drawing = true;
            hasStrokes = true;
            canvas.setPointerCapture(e.pointerId);
            const p = getPos(e);
            ctx.strokeStyle = currentColor;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!drawing) return;
            const p = getPos(e);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
        });
        const stop = () => { drawing = false; };
        canvas.addEventListener('pointerup', stop);
        canvas.addEventListener('pointercancel', stop);

        const colorsWrap = document.getElementById('zk-doodle-colors');
        if (colorsWrap) {
            colorsWrap.addEventListener('click', (e) => {
                const dot = e.target.closest('.zk-ink-dot');
                if (!dot) return;
                colorsWrap.querySelectorAll('.zk-ink-dot').forEach(d => d.classList.remove('active'));
                dot.classList.add('active');
                currentColor = dot.dataset.color || '#5C4A3D';
            });
        }

        const clearBtn = document.getElementById('zk-btn-clear-doodle');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                hasStrokes = false;
            });
        }

        const saveBtn = document.getElementById('zk-btn-save-doodle');
        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                if (!hasStrokes) return;
                const side = getActiveSide();
                const payload = {
                    side,
                    dataUrl: canvas.toDataURL('image/png'),
                    time: formatNowTime(),
                    updatedAt: Date.now()
                };
                localState.rituals.doodle[side] = payload;
                localState.companions[side].lastActiveDate = getTodayKey();
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                hasStrokes = false;
                renderAll();
                showPetSpeech('ooh a new doodle! 🐶');
                await writeNode(`daily_rituals/${getTodayKey()}/doodle/${side}`, payload);
                await writeNode(`companions/${side}`, localState.companions[side]);
            });
        }
    }

    function setupFloatingPetBehavior() {
        const petEl = document.getElementById('zk-floating-pet');
        if (!petEl) return;

        let isDragging = false;
        let moved = false;
        let startX = 0;
        let startY = 0;
        let originLeft = 0;
        let originTop = 0;

        petEl.addEventListener('pointerdown', (e) => {
            isDragging = true;
            moved = false;
            startX = e.clientX;
            startY = e.clientY;
            const rect = petEl.getBoundingClientRect();
            originLeft = rect.left;
            originTop = rect.top;
            petEl.classList.add('is-dragging');
            petEl.setPointerCapture(e.pointerId);
        });

        petEl.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
            if (!moved) return;

            const maxLeft = window.innerWidth - petEl.offsetWidth - 8;
            const maxTop = window.innerHeight - petEl.offsetHeight - 8;
            const nextX = Math.max(8, Math.min(maxLeft, originLeft + dx));
            const nextY = Math.max(48, Math.min(maxTop, originTop + dy));

            petEl.style.left = `${nextX}px`;
            petEl.style.top = `${nextY}px`;
            petEl.style.right = 'auto';
            petEl.style.bottom = 'auto';
            localState.petPos = { x: nextX, y: nextY };
        });

        const endDrag = () => {
            if (!isDragging) return;
            isDragging = false;
            petEl.classList.remove('is-dragging');
            if (moved) {
                saveDevicePrefs();
            } else {
                const orb = document.getElementById('zk-floating-pet-orb');
                if (orb) {
                    orb.classList.remove('just-patted');
                    void orb.offsetWidth;
                    orb.classList.add('just-patted');
                }
                if (localState.modalOpen) closeModal();
                else openModal();
            }
        };

        petEl.addEventListener('pointerup', endDrag);
        petEl.addEventListener('pointercancel', endDrag);
        petEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (localState.modalOpen) closeModal();
                else openModal();
            }
        });

        let scrollTimer = null;
        window.addEventListener('scroll', () => {
            petEl.classList.add('is-scrolling');
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => petEl.classList.remove('is-scrolling'), 360);
        }, { passive: true });
    }

    async function patPet(targetOther = false) {
        const side = getActiveSide();
        const names = getPartnerNames();
        const targetSide = targetOther ? (side === 'A' ? 'B' : 'A') : side;
        const orb = document.getElementById('zk-floating-pet-orb');
        if (orb) {
            orb.classList.remove('just-patted');
            void orb.offsetWidth;
            orb.classList.add('just-patted');
        }
        const targetPet = localState.companions[targetSide];
        targetPet.pats = (targetPet.pats || 0) + 1;
        targetPet.lastActiveDate = getTodayKey();
        renderAll();
        showPetSpeech(targetOther
            ? `warm hug sent to ${names[targetSide]}! 🤍`
            : `happy to see you, ${names[side]} 🤍`);
        await writeNode(`companions/${targetSide}`, targetPet);
    }

    function bindEvents() {
        if (hasBoundEvents) return;
        hasBoundEvents = true;

        const timeBtn = document.getElementById('zk-btn-time-cycle');
        if (timeBtn) {
            timeBtn.addEventListener('click', async () => {
                localState.companions.timeIndex = ((localState.companions.timeIndex || 0) + 1) % TIME_MODES.length;
                renderSpaceBoard();
                await writeNode('companions/timeIndex', localState.companions.timeIndex);
            });
        }

        const dockBtn = document.getElementById('zk-btn-pet-dock');
        if (dockBtn) {
            dockBtn.addEventListener('click', () => {
                localState.petDocked = !localState.petDocked;
                if (!localState.petDocked) localState.petPos = null;
                saveDevicePrefs();
                renderFloatingPet();
            });
        }

        const toggleStudioBtn = document.getElementById('zk-btn-toggle-studio');
        const closeStudioBtn = document.getElementById('zk-btn-close-studio');
        if (toggleStudioBtn) {
            toggleStudioBtn.addEventListener('click', () => {
                localState.studioOpen = !localState.studioOpen;
                renderPetStudio();
            });
        }
        if (closeStudioBtn) {
            closeStudioBtn.addEventListener('click', () => {
                localState.studioOpen = false;
                renderPetStudio();
            });
        }

        const hugBtn = document.getElementById('zk-btn-pocket-hug');
        if (hugBtn) {
            hugBtn.addEventListener('click', () => patPet(true));
        }

        const nameInp = document.getElementById('zk-input-pet-name');
        let nameSaveTimer = null;
        if (nameInp) {
            nameInp.addEventListener('input', (e) => {
                const side = getActiveSide();
                localState.companions[side].name = e.target.value;
                localState.companions[side].lastActiveDate = getTodayKey();
                renderFloatingPet();
                renderSpaceBoard();
                clearTimeout(nameSaveTimer);
                nameSaveTimer = setTimeout(() => writeNode(`companions/${side}`, localState.companions[side]), 500);
            });
        }

        const studioControls = document.getElementById('zk-studio-controls');
        if (studioControls) {
            studioControls.addEventListener('click', async (e) => {
                const chip = e.target.closest('.zk-studio-chip');
                if (!chip) return;
                const side = getActiveSide();
                const { prop, val } = chip.dataset;
                localState.companions[side][prop] = val;
                localState.companions[side].lastActiveDate = getTodayKey();
                renderAll();
                if (prop === 'mood') {
                    const m = PET_OPTIONS.mood.find(x => x.id === val);
                    if (m) showPetSpeech(m.whisper);
                }
                await writeNode(`companions/${side}`, localState.companions[side]);
            });
        }

        document.querySelectorAll('#zk-corner-modal .zk-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                setActiveTab(btn.dataset.zkTab);
            });
        });

        const modal = document.getElementById('zk-corner-modal');
        const closeModalBtn = document.getElementById('zk-btn-close-modal');
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeModal();
            });
        }
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && localState.modalOpen) closeModal();
        });

        document.querySelectorAll('[data-zk-scroll]').forEach(tile => {
            tile.addEventListener('click', () => {
                setActiveTab('rituals');
                requestAnimationFrame(() => {
                    const target = document.getElementById(tile.dataset.zkScroll);
                    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                });
            });
        });

        const spaceVoice = document.getElementById('zk-space-voice-pill');
        if (spaceVoice) {
            spaceVoice.addEventListener('click', (e) => {
                const s = e.currentTarget.dataset.voiceSide;
                if (s) playVoiceSide(s);
            });
        }

        const photoInput = document.getElementById('zk-input-ritual-photo');
        if (photoInput) {
            photoInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                resizePhotoToDataUrl(file, async (dataUrl) => {
                    const side = getActiveSide();
                    const payload = { side, dataUrl, time: formatNowTime(), updatedAt: Date.now() };
                    localState.rituals.photo[side] = payload;
                    localState.companions[side].lastActiveDate = getTodayKey();
                    renderAll();
                    showPetSpeech('what a lovely photo! 🐶');
                    await writeNode(`daily_rituals/${getTodayKey()}/photo/${side}`, payload);
                    await writeNode(`companions/${side}`, localState.companions[side]);
                });
                e.target.value = '';
            });
        }

        const noteInp = document.getElementById('zk-input-daily-note');
        const noteBtn = document.getElementById('zk-btn-save-daily-note');
        const submitDailyNote = async () => {
            if (!noteInp) return;
            const text = noteInp.value.trim();
            if (!text) return;
            const side = getActiveSide();
            const payload = { side, text, time: formatNowTime(), updatedAt: Date.now() };
            localState.rituals.note[side] = payload;
            localState.companions[side].lastActiveDate = getTodayKey();
            noteInp.value = '';
            renderAll();
            showPetSpeech('sweet note pinned! 📌');
            await writeNode(`daily_rituals/${getTodayKey()}/note/${side}`, payload);
            await writeNode(`companions/${side}`, localState.companions[side]);
        };
        if (noteBtn) noteBtn.addEventListener('click', submitDailyNote);
        if (noteInp) {
            noteInp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    submitDailyNote();
                }
            });
        }

        const recBtn = document.getElementById('zk-btn-record-voice');
        const stopBtn = document.getElementById('zk-btn-stop-voice');
        const sampleVoiceBtn = document.getElementById('zk-btn-sample-voice');
        const voiceList = document.getElementById('zk-voice-clips-list');
        if (recBtn) recBtn.addEventListener('click', startMicRecording);
        if (stopBtn) stopBtn.addEventListener('click', stopMicRecording);
        if (sampleVoiceBtn) {
            sampleVoiceBtn.addEventListener('click', async () => {
                const side = getActiveSide();
                const payload = {
                    side,
                    dataUrl: createWarmSampleVoiceWav(),
                    durationLabel: '0:02 · Sample',
                    updatedAt: Date.now()
                };
                localState.rituals.voice[side] = payload;
                localState.companions[side].lastActiveDate = getTodayKey();
                renderAll();
                showPetSpeech('morning voice hello saved! 🎧');
                await writeNode(`daily_rituals/${getTodayKey()}/voice/${side}`, payload);
                await writeNode(`companions/${side}`, localState.companions[side]);
            });
        }
        if (voiceList) {
            voiceList.addEventListener('click', (e) => {
                const btn = e.target.closest('.zk-voice-play-btn');
                if (btn) playVoiceSide(btn.dataset.playSide);
            });
        }

        // Moments Log
        document.querySelectorAll('#sec-moments-log .zk-tone-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#sec-moments-log .zk-tone-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                localState.momentToneDraft = btn.dataset.tone;
                renderMomentsLog();
            });
        });

        document.querySelectorAll('#sec-moments-log .zk-filter-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#sec-moments-log .zk-filter-chip').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                localState.momentFilter = btn.dataset.filter;
                renderMomentsLog();
            });
        });

        const momentsForm = document.getElementById('zk-moments-form');
        if (momentsForm) {
            momentsForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const textarea = document.getElementById('zk-input-moment-text');
                const text = textarea ? textarea.value.trim() : '';
                if (!text) return;
                const fromSide = getActiveSide();
                const toSide = fromSide === 'A' ? 'B' : 'A';
                const entry = {
                    id: 'm_' + Date.now(),
                    fromSide,
                    toSide,
                    tone: localState.momentToneDraft,
                    text,
                    timestamp: `Today · ${formatNowTime()}`,
                    createdAt: Date.now(),
                    ackText: '',
                    ackTime: '',
                    replyText: ''
                };
                localState.moments = [entry, ...localState.moments];
                if (textarea) textarea.value = '';
                renderMomentsLog();
                showPetSpeech('shared gently 🤍');
                const key = await writeNode('moments_log', entry, 'push');
                if (key) entry.id = key;
            });
        }

        const momentsFeed = document.getElementById('zk-moments-feed');
        if (momentsFeed) {
            momentsFeed.addEventListener('click', async (e) => {
                const ackBtn = e.target.closest('.zk-ack-btn');
                if (!ackBtn) return;
                const entry = localState.moments.find(m => m.id === ackBtn.dataset.ackId);
                if (!entry) return;
                entry.ackText = ackBtn.dataset.ackMsg;
                entry.ackTime = `Today · ${formatNowTime()}`;
                renderMomentsLog();
                await writeNode(`moments_log/${entry.id}`, entry);
            });

            momentsFeed.addEventListener('submit', async (e) => {
                const form = e.target.closest('.zk-reply-form');
                if (!form) return;
                e.preventDefault();
                const inp = form.querySelector('input');
                const reply = inp ? inp.value.trim() : '';
                if (!reply) return;
                const entry = localState.moments.find(m => m.id === form.dataset.replyId);
                if (!entry) return;
                entry.replyText = reply;
                if (!entry.ackText) {
                    entry.ackText = 'Read & held';
                    entry.ackTime = `Today · ${formatNowTime()}`;
                }
                renderMomentsLog();
                await writeNode(`moments_log/${entry.id}`, entry);
            });
        }

        setupDoodleCanvas();
        setupFloatingPetBehavior();
    }

    function attachFirebaseListeners() {
        const cardId = getCardId();
        if (!window.firebaseData || listenersAttachedFor === cardId) return;
        listenersAttachedFor = cardId;

        const todayKey = getTodayKey();
        const mergeCompanion = (val) => {
            if (!val || typeof val !== 'object') return;
            if (val.A) localState.companions.A = { ...localState.companions.A, ...val.A };
            if (val.B) localState.companions.B = { ...localState.companions.B, ...val.B };
            if (typeof val.timeIndex === 'number') localState.companions.timeIndex = val.timeIndex;
            saveLocalCaches(cardId);
            renderAll();
        };

        window.firebaseData.ref(`users/${cardId}/companions`).on('value', s => mergeCompanion(s.val()), () => {});
        window.firebaseData.ref(`cards/${cardId}/companions`).on('value', s => {
            if (s.val()) mergeCompanion(s.val());
        }, () => {});

        const mergeRituals = (val) => {
            if (!val || typeof val !== 'object') return;
            ['photo', 'note', 'doodle', 'voice'].forEach(k => {
                if (val[k]) {
                    if (val[k].A) localState.rituals[k].A = val[k].A;
                    if (val[k].B) localState.rituals[k].B = val[k].B;
                }
            });
            saveLocalCaches(cardId);
            renderAll();
        };

        window.firebaseData.ref(`users/${cardId}/daily_rituals/${todayKey}`).on('value', s => mergeRituals(s.val()), () => {});
        window.firebaseData.ref(`cards/${cardId}/daily_rituals/${todayKey}`).on('value', s => {
            if (s.val()) mergeRituals(s.val());
        }, () => {});

        const momentSources = { users: {}, cards: {} };
        const mergeMoments = () => {
            const byId = new Map();
            const collect = (obj) => {
                if (!obj || typeof obj !== 'object') return;
                Object.keys(obj).forEach(k => {
                    const item = obj[k];
                    if (item && typeof item === 'object' && item.text) {
                        const id = item.id || k;
                        byId.set(id, { ...item, id });
                    }
                });
            };
            collect(momentSources.users);
            collect(momentSources.cards);
            localState.moments = Array.from(byId.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            saveLocalCaches(cardId);
            renderMomentsLog();
        };

        window.firebaseData.ref(`users/${cardId}/moments_log`).on('value', s => {
            momentSources.users = s.val() || {};
            mergeMoments();
        }, () => {});
        window.firebaseData.ref(`cards/${cardId}/moments_log`).on('value', s => {
            momentSources.cards = s.val() || {};
            mergeMoments();
        }, () => {});
    }

    function init() {
        const cardId = getCardId();
        loadLocalCaches(cardId);
        bindEvents();
        renderAll();

        const tryConnect = () => {
            if (window.firebaseData) {
                if (typeof SanctuaryEngine !== 'undefined' && SanctuaryEngine.ensureAuth) {
                    SanctuaryEngine.ensureAuth(cardId).finally(attachFirebaseListeners);
                } else {
                    attachFirebaseListeners();
                }
                return true;
            }
            return false;
        };

        if (!tryConnect()) {
            let tries = 0;
            const timer = setInterval(() => {
                tries++;
                if (tryConnect() || tries > 30) clearInterval(timer);
            }, 250);
        }
    }

    window.ZekraCompanion = {
        init,
        refresh: renderAll,
        open: openModal,
        close: closeModal
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
