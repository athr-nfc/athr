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
    var state = { vault: '', name: '', mode: 'first', busy: false, retry: null };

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

    /* a name that did not land is tried again, quietly, without her seeing it */
    function retryPending() {
        var name = readLocal(pendingKey());
        if (!name) return;
        var d = db();
        if (!d || !state.vault) return;
        try {
            d.ref(NODE + '/' + state.vault + '/name').set(name)
                .then(function () { setPending(''); writeLocal(name); })
                .catch(function () { /* still not now; the next visit tries again */ });
        } catch (e) { /* still not now */ }
    }

    function save() {
        var input = $('zk-naming-input');
        var name = String((input && input.value) || '').trim().replace(/\s+/g, ' ').slice(0, MAX);
        if (!name) { setError('She needs a name first.'); return; }
        if (state.busy) return;
        state.busy = true;
        var saveBtn = $('zk-naming-save');
        if (saveBtn) saveBtn.disabled = true;

        /* whatever happens next, she goes in: the name is hers from here */
        var enter = function (kept) {
            state.busy = false;
            if (saveBtn) saveBtn.disabled = false;
            publish(name);
            writeLocal(name);
            setPending(kept ? '' : name);
            closeGate();
        };

        var d = db();
        if (!d || !state.vault) { enter(false); return; }
        try {
            d.ref(NODE + '/' + state.vault + '/name').set(name)
                .then(function () { enter(true); })
                .catch(function () { enter(false); });
        } catch (e) { enter(false); }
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
                publish(name);
                writeLocal(name);
                closeGate();
                retryPending();
                return;
            }
            /* the node is empty. If this phone already named her, the name goes
               back up instead of asking her a second time. */
            if (local) { setPending(local); retryPending(); return; }
            if (isGuest()) return;
            state.mode = 'first';
            paintGate();
        }).catch(function () {
            /* a refused read never asks someone who already named her here, and
               never closes the room on someone who has not */
            if (!local) publish('');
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
