/* THE ROOM'S NAME · one name per vault, set by whoever arrives first.

   He decided there is no fixed name for the plant: the first partner to walk in
   is asked, and the room does not open until she has one. The name lives at
   plant_meta/<vault>/name, which both people can read and write, so the second
   one finds her already named and never sees the question. Nothing here
   hard-codes a name.

   It fails open, always. A refused write, a refused read, a dropped network:
   she still gets into her own room, keeps the name on her device for the
   session, and the name is tried again quietly. The card may only stand in the
   way when the read worked and the node is empty - that is the one case where
   we know the room truly has no name yet. */
(function () {
    'use strict';

    var NODE = 'plant_meta';
    var MAX = 24;
    var state = { vault: '', name: '', mode: 'first', busy: false, retry: null, through: false };

    function $(id) { return document.getElementById(id); }

    function db() {
        try {
            if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) return null;
            return firebase.database();
        } catch (e) { return null; }
    }

    function vaultId() {
        try {
            if (window.SanctuaryEngine && typeof SanctuaryEngine.getActiveUID === 'function') {
                var u = SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return String(u);
            }
        } catch (e) { /* nothing yet */ }
        try { if (window.currentUser) return String(window.currentUser); } catch (e) { /* nothing */ }
        return '';
    }

    function isGuest() {
        try {
            var s = JSON.parse(localStorage.getItem('zekra_session_id') || 'null');
            return !!(s && String(s.role || '').toLowerCase() === 'guest');
        } catch (e) { return false; }
    }

    /* --- the device's own copy ---------------------------------------------
       So a partner who named her once is never asked again on this phone, even
       when the database cannot be reached, and so a name that would not save is
       not lost. */

    function localKey() { return 'zk_plant_name_' + (state.vault || 'vault'); }
    function pendingKey() { return 'zk_plant_name_pending_' + (state.vault || 'vault'); }

    function readLocal(key) {
        try { return String(localStorage.getItem(key) || '').trim(); } catch (e) { return ''; }
    }
    function writeLocal(name) {
        try { if (name) localStorage.setItem(localKey(), name); else localStorage.removeItem(localKey()); } catch (e) { /* private mode */ }
    }
    function setPending(name) {
        try {
            if (name) localStorage.setItem(pendingKey(), name);
            else localStorage.removeItem(pendingKey());
        } catch (e) { /* private mode */ }
    }

    function modal() { return $('zk-corner-modal'); }

    /* said once, to whoever is listening: the room's name changed */
    function publish(name) {
        state.name = name;
        window.ZKPlantName = name;
        var room = $('zk-room-plant-name');
        if (room) room.textContent = name;
        try {
            document.dispatchEvent(new CustomEvent('athar:plant-name', { detail: { name: name } }));
        } catch (e) { /* old browser: the room reads window.ZKPlantName */ }
    }

    function setError(text) {
        var el = $('zk-naming-error');
        if (!el) return;
        el.textContent = text || '';
        el.classList.toggle('hidden', !text);
    }

    function paintGate() {
        var input = $('zk-naming-input');
        var save = $('zk-naming-save');
        var title = $('zk-naming-title');
        var note = $('zk-naming-note');
        var m = modal();
        if (!input || !save || !m) return;
        if (state.mode === 'rename') {
            if (title) title.textContent = 'Change her name';
            if (note) note.textContent = 'Both of you see the same name. It changes for both, at once.';
            input.value = state.name || '';
        } else {
            if (title) title.textContent = 'I will stay here with you both. Name me.';
            if (note) note.textContent = 'One name for the room. Whoever arrives first sets it, and you can change it later from the plant settings.';
            input.value = '';
        }
        save.textContent = state.mode === 'rename' ? 'Save the name' : 'Keep this name';
        /* a fresh look at the card is a fresh attempt: the second-tap door is
           only for a write that has just been refused */
        state.through = false;
        save.disabled = !String(input.value || '').trim();
        m.classList.add('is-naming');
        var gate = $('zk-naming-gate');
        if (gate) gate.classList.remove('hidden');
        setTimeout(function () { try { input.focus(); } catch (e) { } }, 60);
    }

    function closeGate() {
        var m = modal();
        if (m) m.classList.remove('is-naming');
        var gate = $('zk-naming-gate');
        if (gate) gate.classList.add('hidden');
        setError('');
    }

    /* A name is decoration; the day's question is not. The gate used to be the
       only way in, so a visitor who did not want to name the rose never reached
       the TODAY card behind it. "Not now" closes it for this visit and leaves
       everything behind it usable. It comes back on the next visit, once, and
       never in the middle of something. */
    var SKIP_KEY = 'zk_plant_name_later';
    function skippedNow() {
        try { return sessionStorage.getItem(SKIP_KEY) === '1'; } catch (e) { return false; }
    }
    function skipForNow() {
        try { sessionStorage.setItem(SKIP_KEY, '1'); } catch (e) { }
        closeGate();
    }
    try {
        var laterBtn = $('zk-naming-later');
        if (laterBtn) laterBtn.addEventListener('click', function (e) { e.preventDefault(); skipForNow(); });
    } catch (e) { }

    /* --- the name that did not land ----------------------------------------
       A write can be refused: a rule that has not caught up with a vault made a
       minute ago, a dropped connection. The name then lived on that phone alone,
       so the second phone asked for a name the couple had already given - and if
       the first phone never came back, the name was gone.

       So a name that did not land is also left under the vault's own node, which
       the room already writes and both of them can read. Any device that opens
       the room finds it there and puts it up. A name already in the database
       always wins, and a pending one is cleared the moment it lands. */
    function pendingNode() { return 'users/' + state.vault + '/plant_name_pending'; }

    /* put a name where both of them keep it; says whether it landed */
    function pushUp(name) {
        var d = db();
        if (!d || !state.vault) return Promise.resolve(false);
        try {
            return d.ref(NODE + '/' + state.vault + '/name').set(name)
                .then(function () { return true; })
                .catch(function () { return false; });
        } catch (e) { return Promise.resolve(false); }
    }

    function leavePending(name) {
        setPending(name);
        var d = db();
        if (!d || !state.vault) return;
        try {
            d.ref(pendingNode()).set(name).catch(function () { /* the phone still has it */ });
        } catch (e) { /* the phone still has it */ }
    }

    /* The pending name is settled, not deleted: the vault's own write rule wants
       something to exist, so a delete is refused and an empty string is ignored.
       Writing the name that won leaves the node holding the truth - never an
       older name - and a phone stops carrying it. */
    function settlePending(name) {
        setPending('');
        var d = db();
        if (!d || !state.vault) return;
        try {
            d.ref(pendingNode()).set(name).catch(function () { /* the next visit settles it */ });
        } catch (e) { /* the next visit settles it */ }
    }

    /* a name that did not land is tried again, quietly, without her seeing it.
       It never overwrites a name the database already holds: a stale phone must
       not rename a couple's plant back to something they changed. */
    function retryPending() {
        var name = readLocal(pendingKey());
        if (!name || !state.vault) return;
        var d = db();
        if (!d) return;
        d.ref(NODE + '/' + state.vault + '/name').once('value').then(function (snap) {
            var there = String((snap && snap.val()) || '').trim();
            if (there) { settlePending(there); publish(there); writeLocal(there); return; }
            pushUp(name).then(function (landed) {
                if (!landed) return;
                writeLocal(name);
                settlePending(name);
            });
        }).catch(function () { /* still not now; the next visit tries again */ });
    }

    function save() {
        var input = $('zk-naming-input');
        var name = String((input && input.value) || '').trim().replace(/\s+/g, ' ').slice(0, MAX);
        if (!name) { setError('She needs a name first.'); return; }
        /* a second tap goes in with the name kept on this phone. A write that
           will not land must not keep them out of their own room - but it is
           never closed as if it had saved. */
        if (state.through) { closeGate(); return; }
        if (state.busy) return;
        state.busy = true;
        var saveBtn = $('zk-naming-save');
        if (saveBtn) saveBtn.disabled = true;

        pushUp(name).then(function (landed) {
            state.busy = false;
            if (saveBtn) saveBtn.disabled = false;
            publish(name);
            writeLocal(name);
            if (landed) {
                settlePending(name);
                closeGate();
                return;
            }
            /* it did not land: say so, keep it here, and let them through on a
               second tap instead of pretending it saved */
            leavePending(name);
            state.through = true;
            setError('Saved on this phone. We will try again.');
            if (saveBtn) saveBtn.textContent = 'Go in';
        });
    }

    /* the name the room should show, read once and kept */
    function load() {
        state.vault = vaultId();
        var local = readLocal(localKey());
        if (local) publish(local);

        var d = db();
        if (!d || !state.vault) { retryPending(); return; }

        d.ref(NODE + '/' + state.vault + '/name').once('value').then(function (snap) {
            var name = String((snap && snap.val()) || '').trim();
            if (name) {
                /* the database has one: it wins, and anything pending is done */
                publish(name);
                writeLocal(name);
                settlePending(name);
                closeGate();
                return;
            }
            return adoptPending(d, local);
        }).catch(function () {
            /* a refused read never asks someone who already named her here, and
               never closes the room on someone who has not */
            if (!local) publish('');
        });
    }

    /* No name in the database. Did this couple give her one on a phone whose
       write did not land? Then that name goes up from here - from any device,
       not only the one that typed it. Only when nothing anywhere holds a name
       does the card stand in the way. */
    function adoptPending(d, local) {
        return d.ref(pendingNode()).once('value').then(function (snap) {
            return String((snap && snap.val()) || '').trim();
        }, function () {
            return ''; /* refused: the phone may still know it */
        }).then(function (waiting) {
            var name = waiting || local || readLocal(pendingKey());
            if (!name) {
                if (isGuest()) return;
                /* he said "not now" in this visit: the day's question comes
                   first, and the gate waits for the next visit */
                if (skippedNow()) return;
                state.mode = 'first';
                paintGate();
                return;
            }
            publish(name);
            writeLocal(name);
            return pushUp(name).then(function (landed) {
                if (landed) settlePending(name);
                closeGate();
            });
        });
    }

    function wire() {
        var input = $('zk-naming-input');
        var saveBtn = $('zk-naming-save');
        if (input) {
            input.addEventListener('input', function () {
                if (saveBtn) saveBtn.disabled = !String(input.value || '').trim();
                setError('');
            });
            input.addEventListener('keydown', function (ev) {
                if (ev.key === 'Enter') { ev.preventDefault(); save(); }
            });
        }
        if (saveBtn) saveBtn.addEventListener('click', save);

        /* the plant's own rename button opens the same card, prefilled */
        var edit = $('zk-btn-edit-plant-name');
        if (edit) {
            edit.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                state.mode = 'rename';
                paintGate();
            }, true);
        }
    }

    function boot() {
        wire();
        load();
        document.addEventListener('athar:open-room', load);
        state.retry = setInterval(retryPending, 45000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.ZKPlantNameCard = {
        /* ask for a name: 'first' is the room with no name yet, 'rename' is the
           plant settings asking again */
        ask: function (mode) { state.mode = mode === 'rename' ? 'rename' : 'first'; paintGate(); },
        reload: load,
        pending: retryPending
    };
})();
