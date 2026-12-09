/**
 * ZEKRA FEATURE LAB · ISOLATED INTERACTIVE PREVIEW
 * Standalone localStorage sandbox — never touches Firebase or core Zekra files.
 */

(function () {
    'use strict';

    const STORAGE_KEY = 'zekra_lab_preview_v2';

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

    function createDefaultState() {
        return {
            activeSide: 'A',
            dayNumber: 184,
            quietDays: 0,
            daysTendedThisWeek: 4,
            memoriesCount: 5,
            plansCount: 4,
            timeIndex: 0,
            studioOpen: false,
            petDocked: false,
            petPos: null,
            momentFilter: 'all',
            momentToneDraft: 'warmth',
            partners: {
                A: {
                    name: 'Maya',
                    pet: {
                        name: 'Mochi',
                        buddy: 'pup',
                        touch: 'none',
                        ring: 'blush',
                        mood: 'cozy',
                        pats: 2
                    }
                },
                B: {
                    name: 'Liam',
                    pet: {
                        name: 'Biscuit',
                        buddy: 'pup',
                        touch: 'scarf',
                        ring: 'sage',
                        mood: 'playful',
                        pats: 1
                    }
                }
            },
            rituals: {
                photo: { A: null, B: null },
                note: {
                    A: { side: 'A', text: 'Left extra cinnamon by the kettle for your morning coffee.', time: '9:10 AM', updatedAt: Date.now() - 3600000 },
                    B: null
                },
                doodle: { A: null, B: null },
                voice: { A: null, B: null }
            },
            moments: [
                {
                    id: 'm_seed_1',
                    fromSide: 'A',
                    toSide: 'B',
                    tone: 'warmth',
                    text: 'You noticed I had an early morning and left my headphones charged right beside my bag without making a big deal out of it.',
                    timestamp: 'Today · 10:25 AM',
                    ackText: 'Thank you for telling me',
                    ackTime: 'Today · 10:42 AM',
                    replyText: 'Always looking out for your mornings.'
                },
                {
                    id: 'm_seed_2',
                    fromSide: 'B',
                    toSide: 'A',
                    tone: 'warmth',
                    text: 'The way you laughed halfway through telling that story made my whole afternoon feel lighter.',
                    timestamp: 'Yesterday · 8:15 PM',
                    ackText: 'Held with love',
                    ackTime: 'Yesterday · 8:30 PM',
                    replyText: ''
                },
                {
                    id: 'm_seed_3',
                    fromSide: 'A',
                    toSide: 'B',
                    tone: 'tender',
                    text: 'When things got rushed on the call earlier, I felt a tiny bit brushed past. Not upset at all — just wanted to say it softly.',
                    timestamp: 'Today · 2:10 PM',
                    ackText: '',
                    ackTime: '',
                    replyText: ''
                }
            ],
            whispers: [
                'Maya pinned a morning note to the corner',
                'Maya shared a gentle moment with Liam',
                'Mochi is floating quietly nearby'
            ]
        };
    }

    let state = loadState();
    let samplePhotoCounter = 0;
    let activeAudio = null;
    let activeAudioBtn = null;
    let mediaRecorder = null;
    let recordedChunks = [];
    let recordingInterval = null;
    let recordingSeconds = 0;
    let speechTimer = null;
    let toastTimer = null;

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return createDefaultState();
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.partners || !parsed.rituals) return createDefaultState();
            return parsed;
        } catch (e) {
            return createDefaultState();
        }
    }

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            showToast('Local preview storage is full — try clearing a photo.');
        }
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

    function addWhisper(text) {
        state.whispers.unshift(text);
        state.whispers = state.whispers.slice(0, 4);
    }

    function showToast(msg) {
        const el = document.getElementById('lab-toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
    }

    /* =========================================================================
       1. PET EVOLUTION & FLOATING PUPPY
       ========================================================================= */
    function getCompletedRitualCount() {
        let count = 0;
        if (state.rituals.photo.A || state.rituals.photo.B) count++;
        if (state.rituals.note.A || state.rituals.note.B) count++;
        if (state.rituals.doodle.A || state.rituals.doodle.B) count++;
        if (state.rituals.voice.A || state.rituals.voice.B) count++;
        return count;
    }

    function getSharedGrowthPoints() {
        const pats = (state.partners.A.pet.pats || 0) + (state.partners.B.pet.pats || 0);
        return state.memoriesCount + state.plansCount + getCompletedRitualCount() * 2 + Math.floor(pats / 2);
    }

    function getPetStageInfo() {
        const pts = getSharedGrowthPoints();
        if (pts >= 16) return { level: 4, title: 'Blooming Bestie', pct: 100, plant: '🌸 In Full Bloom' };
        if (pts >= 12) return { level: 3, title: 'Cozy Companion', pct: 78, plant: '🌷 Budding' };
        if (pts >= 8)  return { level: 2, title: 'Playful Pup', pct: 52, plant: '🌿 Sprouting' };
        return { level: 1, title: 'Sleepy Pup', pct: 26, plant: '🌱 Seedling' };
    }

    function getBuddyEmoji(pet, stageLevel) {
        if (pet.buddy === 'pup') {
            // Starts clean as 🐶; can naturally show 🐶 or evolve softly at Lv.4 if untouched
            return stageLevel >= 4 ? '🐶' : '🐶';
        }
        const found = PET_OPTIONS.buddy.find(b => b.id === pet.buddy);
        return found ? found.emoji : '🐶';
    }

    function getTouchEmoji(touchId, stageLevel) {
        if (touchId === 'none') {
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
        const bubble = document.getElementById('floating-pet-bubble');
        const textEl = document.getElementById('floating-pet-speech');
        if (!bubble || !textEl) return;
        textEl.textContent = msg;
        bubble.classList.remove('hidden');
        clearTimeout(speechTimer);
        speechTimer = setTimeout(() => {
            bubble.classList.add('hidden');
        }, 2800);
    }

    function renderFloatingPet() {
        const partner = state.partners[state.activeSide];
        const pet = partner.pet;
        const stage = getPetStageInfo();
        const ring = getRingSpec(pet.ring);
        const touchEmoji = getTouchEmoji(pet.touch, stage.level);
        const buddyEmoji = getBuddyEmoji(pet, stage.level);

        const petWrap = document.getElementById('floating-pet');
        const orb = document.getElementById('floating-pet-orb');
        const emojiEl = document.getElementById('floating-pet-emoji');
        const touchEl = document.getElementById('floating-pet-touch');
        const sleepEl = document.getElementById('floating-pet-sleep');
        const tagEl = document.getElementById('floating-pet-tag');

        petWrap.classList.toggle('is-docked', Boolean(state.petDocked));
        document.getElementById('pet-dock-label').textContent = state.petDocked ? 'Tucked' : 'Floating';

        if (state.petPos && typeof state.petPos.x === 'number' && typeof state.petPos.y === 'number') {
            petWrap.style.left = `${state.petPos.x}px`;
            petWrap.style.top = `${state.petPos.y}px`;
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
        emojiEl.textContent = buddyEmoji;

        if (touchEmoji) {
            touchEl.textContent = touchEmoji;
            touchEl.classList.remove('hidden');
        } else {
            touchEl.classList.add('hidden');
        }

        sleepEl.classList.toggle('hidden', state.quietDays === 0);
        tagEl.textContent = `${pet.name || 'Pup'} · Lv.${stage.level}`;
    }

    /* =========================================================================
       2. OUR LITTLE SPACE BOARD
       ========================================================================= */
    function renderSpaceBoard() {
        const timeMode = TIME_MODES[state.timeIndex % TIME_MODES.length];
        const board = document.getElementById('space-board');
        board.className = `space-board ${timeMode.className}`.trim();
        document.getElementById('space-time-emoji').textContent = timeMode.emoji;
        document.getElementById('time-label').textContent = timeMode.label;

        const stage = getPetStageInfo();
        const pts = getSharedGrowthPoints();

        ['A', 'B'].forEach(side => {
            const partner = state.partners[side];
            const pet = partner.pet;
            const ring = getRingSpec(pet.ring);
            const touchEmoji = getTouchEmoji(pet.touch, stage.level);
            const buddyEmoji = getBuddyEmoji(pet, stage.level);
            const moodLabel = state.quietDays > 0
                ? 'napping softly 💤'
                : (PET_OPTIONS.mood.find(m => m.id === pet.mood)?.label.toLowerCase() || 'cozy');

            const slot = document.getElementById(side === 'A' ? 'space-pet-a' : 'space-pet-b');
            slot.innerHTML = `
                <div class="companion-mini-orb" style="border-color:${ring.color};background:${ring.fill}">
                    <span>${buddyEmoji}</span>
                    ${touchEmoji ? `<span class="companion-mini-touch">${touchEmoji}</span>` : ''}
                </div>
                <div class="companion-mini-info">
                    <strong>${escapeHtml(pet.name || partner.name + "'s Pup")}</strong>
                    <span>${escapeHtml(partner.name)} · ${moodLabel}</span>
                </div>
            `;
        });

        document.getElementById('pet-stage-label').textContent = `Stage ${stage.level} · ${stage.title} ${getBuddyEmoji(state.partners[state.activeSide].pet, stage.level)}`;
        document.getElementById('pet-points-label').textContent = `${pts} shared moments`;
        document.getElementById('pet-growth-fill').style.width = `${stage.pct}%`;
        document.getElementById('pet-stage-hint').textContent = state.quietDays > 0
            ? 'Resting gently while away — zero lost progress when you return.'
            : 'Grows gently with your daily rituals & memories — never resets if you miss a day.';

        // Photo Frame
        const latestPhoto = getLatestEntry(state.rituals.photo);
        const photoSlot = document.getElementById('space-photo-slot');
        if (latestPhoto && latestPhoto.dataUrl) {
            photoSlot.innerHTML = `<img src="${latestPhoto.dataUrl}" alt="Today's snapshot">`;
        } else {
            photoSlot.innerHTML = `<span class="artifact-empty">No photo yet</span>`;
        }

        // Cork Note
        const latestNote = getLatestEntry(state.rituals.note);
        const noteSlot = document.getElementById('space-note-slot');
        noteSlot.textContent = latestNote ? `"${latestNote.text}"` : 'No note pinned yet today.';

        // Desk Doodle
        const latestDoodle = getLatestEntry(state.rituals.doodle);
        const doodleSlot = document.getElementById('space-doodle-slot');
        if (latestDoodle && latestDoodle.dataUrl) {
            doodleSlot.innerHTML = `<img src="${latestDoodle.dataUrl}" alt="Desk doodle">`;
        } else {
            doodleSlot.innerHTML = `<span class="artifact-empty">Empty page</span>`;
        }

        // Plant, Plans & Voice
        document.getElementById('space-plant-line').textContent = `${stage.plant} · ${state.memoriesCount} memories`;
        document.getElementById('space-plans-line').textContent = `📖 ${state.plansCount} plans waiting`;

        const latestVoice = getLatestEntry(state.rituals.voice);
        const voiceBtn = document.getElementById('space-voice-pill');
        if (latestVoice) {
            voiceBtn.classList.remove('hidden');
            document.getElementById('space-voice-label').textContent = `${state.partners[latestVoice.side].name}'s hello`;
            voiceBtn.dataset.voiceSide = latestVoice.side;
        } else {
            voiceBtn.classList.add('hidden');
        }
    }

    /* =========================================================================
       3. SIMPLE INLINE PET STUDIO
       ========================================================================= */
    function renderPetStudio() {
        const side = state.activeSide;
        const partner = state.partners[side];
        const pet = partner.pet;
        const stage = getPetStageInfo();
        const ring = getRingSpec(pet.ring);
        const touchEmoji = getTouchEmoji(pet.touch, stage.level);

        document.getElementById('customize-who-label').textContent = partner.name;
        document.getElementById('studio-owner-name').textContent = partner.name;

        const orb = document.getElementById('studio-preview-orb');
        orb.style.borderColor = ring.color;
        orb.style.backgroundColor = ring.fill;
        document.getElementById('studio-preview-emoji').textContent = getBuddyEmoji(pet, stage.level);

        const touchBadge = document.getElementById('studio-preview-touch');
        if (touchEmoji) {
            touchBadge.textContent = touchEmoji;
            touchBadge.classList.remove('hidden');
        } else {
            touchBadge.classList.add('hidden');
        }

        const nameInput = document.getElementById('input-pet-name');
        if (document.activeElement !== nameInput) {
            nameInput.value = pet.name || '';
        }

        const moodObj = PET_OPTIONS.mood.find(m => m.id === pet.mood) || PET_OPTIONS.mood[0];
        document.getElementById('studio-companion-caption').textContent =
            state.quietDays > 0 ? 'Taking a quiet nap till you are back' : `Feeling ${moodObj.label.toLowerCase()} · ${moodObj.whisper}`;

        const rows = document.querySelectorAll('#studio-controls .option-chips');
        rows.forEach(container => {
            const prop = container.dataset.prop;
            const list = PET_OPTIONS[prop] || [];
            container.innerHTML = list.map(item => {
                const active = pet[prop] === item.id ? 'active' : '';
                const swatch = item.color ? `<span class="swatch-dot" style="background:${item.fill};border-color:${item.color}"></span>` : '';
                const icon = item.emoji ? `<span>${item.emoji}</span>` : '';
                return `<button type="button" class="studio-chip ${active}" data-prop="${prop}" data-val="${item.id}">${swatch}${icon}<span>${item.label}</span></button>`;
            }).join('');
        });
    }

    /* =========================================================================
       4. DAILY RENEWING RITUALS
       ========================================================================= */
    function renderRitualStatuses() {
        const doneCount = getCompletedRitualCount();
        document.getElementById('ritual-progress-badge').textContent = `${doneCount} of 4`;

        ['photo', 'note', 'doodle', 'voice'].forEach(key => {
            const row = document.getElementById(`status-${key}`);
            if (!row) return;
            const aDone = Boolean(state.rituals[key].A);
            const bDone = Boolean(state.rituals[key].B);
            row.innerHTML = `
                <span class="partner-check-pill ${aDone ? 'done' : ''}">
                    <i class="${aDone ? 'ri-checkbox-circle-fill' : 'ri-time-line'}"></i>
                    ${escapeHtml(state.partners.A.name)} · ${aDone ? 'Done' : 'Waiting'}
                </span>
                <span class="partner-check-pill ${bDone ? 'done' : ''}">
                    <i class="${bDone ? 'ri-checkbox-circle-fill' : 'ri-time-line'}"></i>
                    ${escapeHtml(state.partners.B.name)} · ${bDone ? 'Done' : 'Waiting'}
                </span>
            `;
        });

        document.getElementById('photo-preview-grid').innerHTML = ['A', 'B'].map(s => {
            const item = state.rituals.photo[s];
            if (!item) return '';
            return `
                <div class="snap-thumb-card">
                    <img src="${item.dataUrl}" alt="${escapeHtml(state.partners[s].name)}'s snapshot">
                    <div class="snap-thumb-cap">
                        <span>${escapeHtml(state.partners[s].name)}</span>
                        <span>${escapeHtml(item.time)}</span>
                    </div>
                </div>
            `;
        }).join('');

        document.getElementById('pinned-notes-box').innerHTML = ['A', 'B'].map(s => {
            const item = state.rituals.note[s];
            if (!item) return '';
            return `
                <div class="pinned-note-chip">
                    <span class="pinned-note-author">${escapeHtml(state.partners[s].name)} · ${escapeHtml(item.time)}</span>
                    <p class="pinned-note-text">${escapeHtml(item.text)}</p>
                </div>
            `;
        }).join('');

        document.getElementById('doodle-saved-gallery').innerHTML = ['A', 'B'].map(s => {
            const item = state.rituals.doodle[s];
            if (!item) return '';
            return `
                <div class="doodle-mini-card">
                    <img src="${item.dataUrl}" alt="Doodle by ${escapeHtml(state.partners[s].name)}">
                    <span>${escapeHtml(state.partners[s].name)} · ${escapeHtml(item.time)}</span>
                </div>
            `;
        }).join('');

        document.getElementById('voice-clips-list').innerHTML = ['A', 'B'].map(s => {
            const item = state.rituals.voice[s];
            if (!item) return '';
            return `
                <div class="voice-clip-pill" data-voice-side="${s}">
                    <button type="button" class="voice-play-btn" data-play-side="${s}" aria-label="Play voice postcard">
                        <i class="ri-play-fill"></i>
                    </button>
                    <div class="voice-clip-info">
                        <strong>${escapeHtml(state.partners[s].name)}'s Voice Hello</strong>
                        <span>${escapeHtml(item.durationLabel)} · Renews tomorrow</span>
                    </div>
                    <div class="voice-wave-bars" aria-hidden="true">
                        <i style="height:8px"></i><i style="height:14px"></i><i style="height:10px"></i>
                        <i style="height:16px"></i><i style="height:9px"></i><i style="height:13px"></i>
                    </div>
                </div>
            `;
        }).join('');
    }

    function markRitualProgress(whisperText, petSpeech) {
        if (state.quietDays > 0) {
            state.quietDays = 0;
            state.daysTendedThisWeek = Math.min(7, state.daysTendedThisWeek + 1);
            addWhisper(`${state.partners[state.activeSide].name} woke ${state.partners[state.activeSide].pet.name || 'the pup'} up gently`);
        }
        if (whisperText) addWhisper(whisperText);
        saveState();
        renderAll();
        if (petSpeech) showPetSpeech(petSpeech);
    }

    function createCozySamplePhotoDataUrl(variant) {
        const cvs = document.createElement('canvas');
        cvs.width = 360;
        cvs.height = 280;
        const ctx = cvs.getContext('2d');

        if (variant === 0) {
            const g = ctx.createLinearGradient(0, 0, 0, 280);
            g.addColorStop(0, '#FAD4DE');
            g.addColorStop(1, '#FFF4E4');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 360, 280);
            ctx.fillStyle = '#E8C5B0';
            ctx.fillRect(0, 190, 360, 90);
            ctx.fillStyle = '#FFFDF9';
            ctx.beginPath();
            ctx.roundRect(130, 125, 92, 82, 18);
            ctx.fill();
            ctx.strokeStyle = '#6B564D';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(226, 166, 18, -Math.PI / 2, Math.PI / 2);
            ctx.stroke();
        } else if (variant === 1) {
            const g = ctx.createLinearGradient(0, 0, 0, 280);
            g.addColorStop(0, '#F5B8C8');
            g.addColorStop(0.6, '#FAD9B8');
            g.addColorStop(1, '#FCECD8');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 360, 280);
            ctx.fillStyle = '#FFF6DE';
            ctx.beginPath();
            ctx.arc(250, 92, 34, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = '#F7EAE3';
            ctx.fillRect(0, 0, 360, 280);
            ctx.fillStyle = '#E5B4C2';
            ctx.beginPath();
            ctx.roundRect(70, 138, 220, 44, 10);
            ctx.fill();
            ctx.fillStyle = '#8AA890';
            ctx.beginPath();
            ctx.roundRect(92, 98, 176, 40, 10);
            ctx.fill();
        }

        ctx.fillStyle = 'rgba(58, 45, 40, 0.55)';
        ctx.font = 'bold 16px Quicksand, sans-serif';
        ctx.fillText('Cozy snap · Zekra', 18, 258);
        return cvs.toDataURL('image/png');
    }

    function resizePhotoToDataUrl(file, callback) {
        const reader = new FileReader();
        reader.onload = function (ev) {
            const img = new Image();
            img.onload = function () {
                const maxSide = 480;
                const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
                const cvs = document.createElement('canvas');
                cvs.width = Math.round(img.width * scale);
                cvs.height = Math.round(img.height * scale);
                cvs.getContext('2d').drawImage(img, 0, 0, cvs.width, cvs.height);
                callback(cvs.toDataURL('image/jpeg', 0.82));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    /* =========================================================================
       5. DOODLE CANVAS & VOICE POSTCARD
       ========================================================================= */
    function setupDoodleCanvas() {
        const canvas = document.getElementById('doodle-canvas');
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

        document.getElementById('doodle-colors').addEventListener('click', (e) => {
            const dot = e.target.closest('.ink-dot');
            if (!dot) return;
            document.querySelectorAll('#doodle-colors .ink-dot').forEach(d => d.classList.remove('active'));
            dot.classList.add('active');
            currentColor = dot.dataset.color || '#5C4A3D';
        });

        document.getElementById('btn-clear-doodle').addEventListener('click', () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hasStrokes = false;
        });

        document.getElementById('btn-save-doodle').addEventListener('click', () => {
            if (!hasStrokes) {
                showToast('Draw a little scribble first before saving.');
                return;
            }
            const side = state.activeSide;
            state.rituals.doodle[side] = {
                side,
                dataUrl: canvas.toDataURL('image/png'),
                time: formatNowTime(),
                updatedAt: Date.now()
            };
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hasStrokes = false;
            markRitualProgress(`${state.partners[side].name} left a doodle on the desk`, 'ooh a new doodle! 🐶');
            showToast('Doodle saved to your corner!');
        });
    }

    function createWarmSampleVoiceWav() {
        const sampleRate = 16000;
        const duration = 2.2;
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
            const idx = Math.min(notes.length - 1, Math.floor(t / 0.52));
            const localT = t - idx * 0.52;
            const env = Math.exp(-localT * 4.5) * Math.min(1, localT * 35);
            const sample = Math.sin(2 * Math.PI * notes[idx] * t) * 0.25 * env;
            view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
        }

        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        return 'data:audio/wav;base64,' + btoa(binary);
    }

    function playVoiceSide(side) {
        const clip = state.rituals.voice[side];
        if (!clip || !clip.dataUrl) {
            showToast('No voice postcard recorded yet today.');
            return;
        }
        if (activeAudio) {
            activeAudio.pause();
            activeAudio = null;
            if (activeAudioBtn) activeAudioBtn.innerHTML = '<i class="ri-play-fill"></i>';
            document.querySelectorAll('.voice-clip-pill').forEach(el => el.classList.remove('playing'));
        }
        const btn = document.querySelector(`.voice-play-btn[data-play-side="${side}"]`);
        const pill = document.querySelector(`.voice-clip-pill[data-voice-side="${side}"]`);
        const audio = new Audio(clip.dataUrl);
        activeAudio = audio;
        activeAudioBtn = btn;
        if (btn) btn.innerHTML = '<i class="ri-pause-fill"></i>';
        if (pill) pill.classList.add('playing');
        audio.onended = () => {
            if (btn) btn.innerHTML = '<i class="ri-play-fill"></i>';
            if (pill) pill.classList.remove('playing');
            activeAudio = null;
        };
        audio.play().catch(() => showToast('Tap play again to listen.'));
    }

    async function startMicRecording() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
            showToast('Microphone unavailable here — try "Sample Voice Hello".');
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recordedChunks = [];
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) recordedChunks.push(e.data);
            };
            mediaRecorder.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
                const reader = new FileReader();
                reader.onloadend = () => {
                    const side = state.activeSide;
                    const sec = Math.max(1, recordingSeconds);
                    state.rituals.voice[side] = {
                        side,
                        dataUrl: reader.result,
                        durationLabel: `0:${String(sec).padStart(2, '0')}`,
                        updatedAt: Date.now()
                    };
                    markRitualProgress(`${state.partners[side].name} recorded a morning voice hello`, 'listening to your voice 🐶');
                    showToast('Morning voice postcard saved!');
                };
                reader.readAsDataURL(blob);
            };
            mediaRecorder.start();
            recordingSeconds = 0;
            document.getElementById('recording-live-indicator').classList.remove('hidden');
            document.getElementById('recording-timer').textContent = 'Recording 0:00';
            clearInterval(recordingInterval);
            recordingInterval = setInterval(() => {
                recordingSeconds++;
                document.getElementById('recording-timer').textContent = `Recording 0:${String(recordingSeconds).padStart(2, '0')}`;
                if (recordingSeconds >= 20) stopMicRecording();
            }, 1000);
        } catch (err) {
            showToast('Mic permission declined — try "Sample Voice Hello".');
        }
    }

    function stopMicRecording() {
        clearInterval(recordingInterval);
        document.getElementById('recording-live-indicator').classList.add('hidden');
        if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
    }

    /* =========================================================================
       6. LITTLE MOMENTS LOG
       ========================================================================= */
    function renderMomentsLog() {
        const activeSide = state.activeSide;
        const otherSide = activeSide === 'A' ? 'B' : 'A';
        const activeName = state.partners[activeSide].name;
        const otherName = state.partners[otherSide].name;
        const stage = getPetStageInfo();

        document.getElementById('composer-direction-label').textContent = `From ${activeName} → For ${otherName}`;
        document.getElementById('filter-forme-name').textContent = activeName;
        document.getElementById('moments-count-badge').textContent = `${state.moments.length} ${state.moments.length === 1 ? 'entry' : 'entries'}`;

        const textarea = document.getElementById('input-moment-text');
        const hint = document.getElementById('moment-tone-hint');
        if (state.momentToneDraft === 'tender') {
            textarea.placeholder = 'Share gently what hurt or felt heavy today...';
            hint.textContent = 'Shared softly so you can talk it through with care.';
        } else {
            textarea.placeholder = 'Write something you loved about them today...';
            hint.textContent = 'Shared with warmth and appreciation.';
        }

        const filtered = state.moments.filter(m => {
            if (state.momentFilter === 'warmth') return m.tone === 'warmth';
            if (state.momentFilter === 'tender') return m.tone === 'tender';
            if (state.momentFilter === 'for-me') return m.toSide === activeSide;
            return true;
        });

        const feed = document.getElementById('moments-feed');
        if (!filtered.length) {
            feed.innerHTML = `<div class="moment-card"><p class="moment-body" style="text-align:center;color:var(--ink-soft);">Nothing in this filter yet — leave a gentle note above.</p></div>`;
            return;
        }

        feed.innerHTML = filtered.map(m => {
            const sender = state.partners[m.fromSide];
            const receiver = state.partners[m.toSide];
            const isRecipient = activeSide === m.toSide;
            const toneLabel = m.tone === 'tender' ? 'Tender Spot' : 'Warm Moment';
            const senderEmoji = getBuddyEmoji(sender.pet, stage.level);

            let responseHtml = '';
            if (m.ackText) {
                responseHtml += `<div class="ack-status"><i class="ri-check-double-line"></i> ${escapeHtml(receiver.name)}: "${escapeHtml(m.ackText)}" · ${escapeHtml(m.ackTime)}</div>`;
            } else if (!isRecipient) {
                responseHtml += `<div class="ack-waiting">Waiting softly for ${escapeHtml(receiver.name)} to read &amp; hold this</div>`;
            }
            if (m.replyText) {
                responseHtml += `<div class="reply-bubble"><strong>${escapeHtml(receiver.name)}:</strong> ${escapeHtml(m.replyText)}</div>`;
            }
            if (isRecipient && (!m.ackText || !m.replyText)) {
                const ackButtons = !m.ackText
                    ? `<div class="ack-quick-row">
                           <button type="button" class="ack-btn" data-ack-id="${m.id}" data-ack-msg="I hear you">I hear you</button>
                           <button type="button" class="ack-btn" data-ack-id="${m.id}" data-ack-msg="Held with love">Held with love</button>
                           <button type="button" class="ack-btn" data-ack-id="${m.id}" data-ack-msg="Thank you for telling me">Thank you for telling me</button>
                       </div>`
                    : '';
                const replyInput = !m.replyText
                    ? `<form class="reply-form" data-reply-id="${m.id}">
                           <input type="text" maxlength="180" placeholder="Write a gentle reply as ${escapeHtml(receiver.name)}...">
                           <button type="submit" class="btn-rose-sm">Reply</button>
                       </form>`
                    : '';
                responseHtml += ackButtons + replyInput;
            }

            return `
                <article class="moment-card tone-${m.tone}">
                    <div class="moment-head">
                        <div class="moment-who">
                            <span class="moment-avatar">${senderEmoji}</span>
                            <span>${escapeHtml(sender.name)} → ${escapeHtml(receiver.name)}</span>
                        </div>
                        <span class="moment-badge ${m.tone}">${toneLabel}</span>
                    </div>
                    <p class="moment-body">${escapeHtml(m.text)}</p>
                    <span class="moment-time">${escapeHtml(m.timestamp)}</span>
                    <div class="moment-response-area">${responseHtml}</div>
                </article>
            `;
        }).join('');
    }

    /* =========================================================================
       7. FLOATING PET DRAG & SCROLL NON-OBSTRUCTION
       ========================================================================= */
    function setupFloatingPetBehavior() {
        const petEl = document.getElementById('floating-pet');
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
            const nextY = Math.max(54, Math.min(maxTop, originTop + dy));

            petEl.style.left = `${nextX}px`;
            petEl.style.top = `${nextY}px`;
            petEl.style.right = 'auto';
            petEl.style.bottom = 'auto';
            state.petPos = { x: nextX, y: nextY };
        });

        const endDrag = () => {
            if (!isDragging) return;
            isDragging = false;
            petEl.classList.remove('is-dragging');
            if (moved) {
                saveState();
            } else {
                patFloatingPet();
            }
        };

        petEl.addEventListener('pointerup', endDrag);
        petEl.addEventListener('pointercancel', endDrag);

        // Gently fade opacity while user is actively scrolling so text stays 100% readable
        let scrollFadeTimer = null;
        window.addEventListener('scroll', () => {
            petEl.classList.add('is-scrolling');
            clearTimeout(scrollFadeTimer);
            scrollFadeTimer = setTimeout(() => {
                petEl.classList.remove('is-scrolling');
            }, 380);
        }, { passive: true });
    }

    function patFloatingPet() {
        const orb = document.getElementById('floating-pet-orb');
        if (orb) {
            orb.classList.remove('just-patted');
            void orb.offsetWidth;
            orb.classList.add('just-patted');
        }
        const partner = state.partners[state.activeSide];
        partner.pet.pats = (partner.pet.pats || 0) + 1;
        if (state.quietDays > 0) state.quietDays = 0;

        const lines = [
            `happy to see you, ${partner.name} 🤍`,
            `wagging tail for ${state.partners[state.activeSide === 'A' ? 'B' : 'A'].name} too`,
            `drag me anywhere if I'm in your way!`,
            `${partner.pet.name || 'pup'} loves that pat 🐶`
        ];
        const line = lines[partner.pet.pats % lines.length];
        saveState();
        renderAll();
        showPetSpeech(line);
    }

    /* =========================================================================
       8. RENDER ALL & EVENTS
       ========================================================================= */
    function renderAll() {
        const nameA = state.partners.A.name;
        const nameB = state.partners.B.name;
        const stage = getPetStageInfo();

        document.getElementById('pill-name-a').textContent = nameA;
        document.getElementById('pill-name-b').textContent = nameB;
        document.getElementById('pill-emoji-a').textContent = getBuddyEmoji(state.partners.A.pet, stage.level);
        document.getElementById('pill-emoji-b').textContent = getBuddyEmoji(state.partners.B.pet, stage.level);

        document.getElementById('switch-partner-a').classList.toggle('active', state.activeSide === 'A');
        document.getElementById('switch-partner-b').classList.toggle('active', state.activeSide === 'B');

        document.getElementById('hero-couple-names').textContent = `${nameA} & ${nameB}`;
        document.getElementById('day-counter-label').textContent = `Day ${state.dayNumber} together`;
        document.getElementById('ritual-day-eyebrow').textContent = `Day ${state.dayNumber} · Renews every morning`;

        const rhythmDot = document.getElementById('rhythm-dot');
        const rhythmText = document.getElementById('rhythm-text');
        if (state.quietDays > 0) {
            rhythmDot.classList.add('is-resting');
            rhythmText.textContent = `Quiet for ${state.quietDays} ${state.quietDays === 1 ? 'day' : 'days'} — ${state.partners[state.activeSide].pet.name || 'your pup'} is napping softly`;
        } else {
            rhythmDot.classList.remove('is-resting');
            rhythmText.textContent = `Warm & steady — ${state.daysTendedThisWeek} calm days tended this week`;
        }

        document.getElementById('companion-studio').classList.toggle('hidden', !state.studioOpen);
        document.getElementById('whispers-list').innerHTML = state.whispers.map(w => `<li>· ${escapeHtml(w)}</li>`).join('');

        renderFloatingPet();
        renderSpaceBoard();
        renderPetStudio();
        renderRitualStatuses();
        renderMomentsLog();
    }

    function bindEvents() {
        document.getElementById('switch-partner-a').addEventListener('click', () => {
            state.activeSide = 'A';
            saveState();
            renderAll();
        });
        document.getElementById('switch-partner-b').addEventListener('click', () => {
            state.activeSide = 'B';
            saveState();
            renderAll();
        });

        document.getElementById('btn-edit-names').addEventListener('click', () => {
            document.getElementById('input-name-a').value = state.partners.A.name;
            document.getElementById('input-name-b').value = state.partners.B.name;
            document.getElementById('names-modal').classList.remove('hidden');
        });
        document.getElementById('btn-save-names').addEventListener('click', () => {
            const a = document.getElementById('input-name-a').value.trim();
            const b = document.getElementById('input-name-b').value.trim();
            if (a) state.partners.A.name = a;
            if (b) state.partners.B.name = b;
            document.getElementById('names-modal').classList.add('hidden');
            saveState();
            renderAll();
            showToast('Partner names updated.');
        });

        document.getElementById('btn-open-schema').addEventListener('click', () => {
            document.getElementById('schema-modal').classList.remove('hidden');
        });
        document.querySelectorAll('.close-modal-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = document.getElementById(btn.dataset.close);
                if (target) target.classList.add('hidden');
            });
        });

        document.getElementById('btn-sim-next-day').addEventListener('click', () => {
            state.dayNumber += 1;
            state.quietDays = 0;
            state.daysTendedThisWeek = Math.min(7, state.daysTendedThisWeek + 1);
            state.rituals = {
                photo: { A: null, B: null },
                note: { A: null, B: null },
                doodle: { A: null, B: null },
                voice: { A: null, B: null }
            };
            addWhisper(`Day ${state.dayNumber} began — daily rituals refreshed softly`);
            saveState();
            renderAll();
            showPetSpeech(`good morning! day ${state.dayNumber} 🐶`);
            showToast(`Good morning · Day ${state.dayNumber} rituals refreshed!`);
        });

        document.getElementById('btn-sim-quiet-day').addEventListener('click', () => {
            state.quietDays += 1;
            addWhisper('A quiet day passed — puppy tucked in for a soft nap');
            saveState();
            renderAll();
            showPetSpeech('taking a little nap 💤');
            showToast('Quiet day simulated — zero harsh streak loss.');
        });

        document.getElementById('btn-pet-dock').addEventListener('click', () => {
            state.petDocked = !state.petDocked;
            if (!state.petDocked) state.petPos = null;
            saveState();
            renderFloatingPet();
            showToast(state.petDocked ? 'Pet resting still in corner.' : 'Pet floating gently again.');
        });

        document.getElementById('btn-time-cycle').addEventListener('click', () => {
            state.timeIndex = (state.timeIndex + 1) % TIME_MODES.length;
            saveState();
            renderSpaceBoard();
        });

        document.getElementById('btn-reset-lab').addEventListener('click', () => {
            state = createDefaultState();
            saveState();
            renderAll();
            showToast('Demo sandbox reset to fresh defaults.');
        });

        document.querySelectorAll('[data-scroll]').forEach(tile => {
            tile.addEventListener('click', () => {
                const target = document.getElementById(tile.dataset.scroll);
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });

        document.getElementById('space-voice-pill').addEventListener('click', (e) => {
            const side = e.currentTarget.dataset.voiceSide;
            if (side) playVoiceSide(side);
        });

        document.getElementById('btn-toggle-studio').addEventListener('click', () => {
            state.studioOpen = !state.studioOpen;
            saveState();
            renderAll();
        });
        document.getElementById('btn-close-studio').addEventListener('click', () => {
            state.studioOpen = false;
            saveState();
            renderAll();
        });

        document.getElementById('input-pet-name').addEventListener('input', (e) => {
            state.partners[state.activeSide].pet.name = e.target.value;
            saveState();
            renderFloatingPet();
            renderSpaceBoard();
        });

        document.getElementById('studio-controls').addEventListener('click', (e) => {
            const chip = e.target.closest('.studio-chip');
            if (!chip) return;
            const { prop, val } = chip.dataset;
            state.partners[state.activeSide].pet[prop] = val;
            saveState();
            renderAll();
            if (prop === 'mood') {
                const m = PET_OPTIONS.mood.find(x => x.id === val);
                if (m) showPetSpeech(m.whisper);
            }
        });

        document.getElementById('btn-pocket-hug').addEventListener('click', () => {
            const sender = state.partners[state.activeSide];
            const otherSide = state.activeSide === 'A' ? 'B' : 'A';
            const receiver = state.partners[otherSide];
            receiver.pet.pats = (receiver.pet.pats || 0) + 1;
            if (state.quietDays > 0) state.quietDays = 0;
            addWhisper(`${sender.name} sent a gentle pat to ${receiver.name}'s pup`);
            saveState();
            renderAll();
            showPetSpeech(`warm hug for ${receiver.name}! 🤍`);
            showToast(`Sent a gentle pat & hug to ${receiver.name}!`);
        });

        // Ritual 1: Photo
        document.getElementById('input-ritual-photo').addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            resizePhotoToDataUrl(file, (dataUrl) => {
                const side = state.activeSide;
                state.rituals.photo[side] = { side, dataUrl, time: formatNowTime(), updatedAt: Date.now() };
                state.memoriesCount += 1;
                markRitualProgress(`${state.partners[side].name} framed today's snapshot`, 'what a lovely photo! 🐶');
                showToast('Snapshot added to your corner!');
            });
            e.target.value = '';
        });

        document.getElementById('btn-sample-photo').addEventListener('click', () => {
            const side = state.activeSide;
            const dataUrl = createCozySamplePhotoDataUrl(samplePhotoCounter % 3);
            samplePhotoCounter += 1;
            state.rituals.photo[side] = { side, dataUrl, time: formatNowTime(), updatedAt: Date.now() };
            state.memoriesCount += 1;
            markRitualProgress(`${state.partners[side].name} framed a cozy snapshot`, 'a cozy new memory! 🤍');
            showToast('Cozy sample photo added!');
        });

        // Ritual 2: Fresh Note
        const noteInput = document.getElementById('input-daily-note');
        const saveDailyNote = () => {
            const text = noteInput.value.trim();
            if (!text) {
                showToast('Write a short line before pinning.');
                return;
            }
            const side = state.activeSide;
            state.rituals.note[side] = { side, text, time: formatNowTime(), updatedAt: Date.now() };
            noteInput.value = '';
            markRitualProgress(`${state.partners[side].name} pinned a fresh note`, 'sweet note pinned! 📌');
            showToast('Note pinned to your corner!');
        };
        document.getElementById('btn-save-daily-note').addEventListener('click', saveDailyNote);
        noteInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveDailyNote();
            }
        });

        // Ritual 4: Voice
        document.getElementById('btn-record-voice').addEventListener('click', startMicRecording);
        document.getElementById('btn-stop-voice').addEventListener('click', stopMicRecording);
        document.getElementById('btn-sample-voice').addEventListener('click', () => {
            const side = state.activeSide;
            state.rituals.voice[side] = {
                side,
                dataUrl: createWarmSampleVoiceWav(),
                durationLabel: '0:02 · Sample',
                updatedAt: Date.now()
            };
            markRitualProgress(`${state.partners[side].name} left a morning voice hello`, 'new voice hello saved! 🎧');
            showToast('Sample voice postcard saved!');
        });
        document.getElementById('voice-clips-list').addEventListener('click', (e) => {
            const btn = e.target.closest('.voice-play-btn');
            if (btn) playVoiceSide(btn.dataset.playSide);
        });

        // Moments Log
        document.querySelectorAll('.tone-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tone-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.momentToneDraft = btn.dataset.tone;
                renderMomentsLog();
            });
        });

        document.querySelectorAll('.filter-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.momentFilter = btn.dataset.filter;
                renderMomentsLog();
            });
        });

        document.getElementById('moments-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const textarea = document.getElementById('input-moment-text');
            const text = textarea.value.trim();
            if (!text) {
                showToast('Write a few words first.');
                return;
            }
            const fromSide = state.activeSide;
            const toSide = fromSide === 'A' ? 'B' : 'A';
            state.moments.unshift({
                id: 'm_' + Date.now(),
                fromSide,
                toSide,
                tone: state.momentToneDraft,
                text,
                timestamp: `Today · ${formatNowTime()}`,
                ackText: '',
                ackTime: '',
                replyText: ''
            });
            textarea.value = '';
            addWhisper(`${state.partners[fromSide].name} shared a ${state.momentToneDraft === 'tender' ? 'tender spot' : 'warm moment'} with ${state.partners[toSide].name}`);
            saveState();
            renderAll();
            showToast(`Shared gently with ${state.partners[toSide].name}.`);
        });

        document.getElementById('moments-feed').addEventListener('click', (e) => {
            const ackBtn = e.target.closest('.ack-btn');
            if (!ackBtn) return;
            const entry = state.moments.find(m => m.id === ackBtn.dataset.ackId);
            if (!entry) return;
            entry.ackText = ackBtn.dataset.ackMsg;
            entry.ackTime = `Today · ${formatNowTime()}`;
            addWhisper(`${state.partners[entry.toSide].name} held ${state.partners[entry.fromSide].name}'s moment`);
            saveState();
            renderAll();
            showToast('Acknowledged softly.');
        });

        document.getElementById('moments-feed').addEventListener('submit', (e) => {
            const form = e.target.closest('.reply-form');
            if (!form) return;
            e.preventDefault();
            const input = form.querySelector('input');
            const reply = input.value.trim();
            if (!reply) return;
            const entry = state.moments.find(m => m.id === form.dataset.replyId);
            if (!entry) return;
            entry.replyText = reply;
            if (!entry.ackText) {
                entry.ackText = 'Read & held';
                entry.ackTime = `Today · ${formatNowTime()}`;
            }
            addWhisper(`${state.partners[entry.toSide].name} left a gentle reply`);
            saveState();
            renderAll();
            showToast('Reply added.');
        });
    }

    bindEvents();
    setupDoodleCanvas();
    setupFloatingPetBehavior();
    renderAll();
})();
