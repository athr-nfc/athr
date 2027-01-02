/* ==========================================================================
   ATHAR · the password gate

   A vault can be opened for someone else: the master sets up their side and
   gives them a name and a password to get in with. That first password is not
   theirs - someone else chose it and knows it. So the room asks for a new one
   before it opens, and does not let them past until they have set it.

   The flag lives on the vault: settings/mustChangePassword/a or /b. It is set
   when a side is opened on someone's behalf and cleared here, once they have
   chosen a password of their own. Nothing about the ordinary path changes:
   with no flag, this file does nothing at all.

   Which side someone is on is read from the account that is actually signed
   in, not from the session stored on the device: a session can carry the wrong
   side (a person who finished the other partner's invite link is the usual
   case), and gating the wrong person would change their password by mistake.
   ========================================================================== */
(function () {
    'use strict';

    var ACCENT = '#B4552D';
    var overlay = null;
    var state = null;

    function box() {
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.id = 'zk-password-gate';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;' +
            'padding:24px 16px;background:#FDFCF0;overflow:auto;font-family:"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",sans-serif';
        overlay.innerHTML =
            '<div style="width:100%;max-width:420px;background:#fff;border:1px solid #E9ECF1;border-radius:24px;padding:28px 22px;' +
            'box-shadow:0 18px 50px rgba(16,24,40,.08);color:#2A211C">' +
                '<p style="margin:0 0 18px;font-size:15px;font-weight:700;color:#8F3F1C">Athr</p>' +
                '<h1 style="margin:0 0 8px;font-size:23px;line-height:1.4;font-weight:700">Choose your own password</h1>' +
                '<p style="margin:0 0 20px;color:#4A423D;font-size:13.5px;line-height:1.7">' +
                    'Your side of this vault was opened for you, and the password you were given was chosen by someone else. ' +
                    'Set one only you know before you go in.</p>' +
                '<label style="display:block;margin:0 0 14px"><span style="display:block;font-size:11px;font-weight:700;' +
                    'letter-spacing:.04em;color:#8A8179;margin:0 0 6px">NEW PASSWORD</span>' +
                    '<input id="zk-pg-1" type="password" autocomplete="new-password" maxlength="72" ' +
                    'style="width:100%;box-sizing:border-box;border:1px solid #E9ECF1;background:#FBFAF7;border-radius:14px;' +
                    'padding:13px 14px;font:inherit;font-size:15px;color:#2A211C;outline:none"></label>' +
                '<label style="display:block;margin:0 0 6px"><span style="display:block;font-size:11px;font-weight:700;' +
                    'letter-spacing:.04em;color:#8A8179;margin:0 0 6px">AGAIN</span>' +
                    '<input id="zk-pg-2" type="password" autocomplete="new-password" maxlength="72" ' +
                    'style="width:100%;box-sizing:border-box;border:1px solid #E9ECF1;background:#FBFAF7;border-radius:14px;' +
                    'padding:13px 14px;font:inherit;font-size:15px;color:#2A211C;outline:none"></label>' +
                '<p style="margin:6px 0 18px;font-size:11.5px;color:#8A8179;line-height:1.6">At least 8 characters. ' +
                    'You will sign in with your name and this password from now on.</p>' +
                '<button id="zk-pg-go" type="button" style="width:100%;border:0;border-radius:14px;padding:15px 16px;' +
                    'font:inherit;font-size:14px;font-weight:700;background:' + ACCENT + ';color:#fff;cursor:pointer">' +
                    'Save and open our vault</button>' +
                '<div id="zk-pg-reauth" style="display:none;margin:14px 0 0;padding:14px;border:1px solid #F0E4D8;' +
                    'border-radius:14px;background:#FFFBF5">' +
                    '<p style="margin:0 0 10px;font-size:12.5px;line-height:1.7;color:#4A423D">' +
                        'Your sign-in is more than five minutes old, so this one change needs your current password once.</p>' +
                    '<input id="zk-pg-old" type="password" autocomplete="current-password" maxlength="72" ' +
                    'placeholder="Current password" style="width:100%;box-sizing:border-box;border:1px solid #E9ECF1;' +
                    'background:#fff;border-radius:12px;padding:12px 13px;font:inherit;font-size:14px;color:#2A211C;outline:none">' +
                    '<button id="zk-pg-reauth-go" type="button" style="width:100%;margin-top:10px;border:0;border-radius:12px;' +
                    'padding:13px 14px;font:inherit;font-size:13.5px;font-weight:700;background:' + ACCENT + ';color:#fff;' +
                    'cursor:pointer">Confirm and save</button>' +
                '</div>' +
                '<p style="margin:14px 0 0;text-align:center"><button id="zk-pg-out" type="button" style="border:0;' +
                    'background:none;font:inherit;font-size:12.5px;color:#8A8179;text-decoration:underline;cursor:pointer">' +
                    'Sign out and come back</button></p>' +
                '<p id="zk-pg-msg" style="margin:12px 0 0;font-size:13px;line-height:1.7;color:#4A423D"></p>' +
            '</div>';
        document.body.appendChild(overlay);
        var go = overlay.querySelector('#zk-pg-go');
        var p1 = overlay.querySelector('#zk-pg-1');
        var p2 = overlay.querySelector('#zk-pg-2');
        if (p1) setTimeout(function () { try { p1.focus(); } catch (e) { } }, 120);
        if (go) go.addEventListener('click', submit);
        var reGo = overlay.querySelector('#zk-pg-reauth-go');
        if (reGo) reGo.addEventListener('click', reauthAndSave);
        var out = overlay.querySelector('#zk-pg-out');
        if (out) out.addEventListener('click', signOutAndBack);
        [p1, p2].forEach(function (el) {
            if (!el) return;
            el.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
        });
        return overlay;
    }

    function say(text) {
        var m = overlay && overlay.querySelector('#zk-pg-msg');
        if (m) m.textContent = text || '';
    }

    function submit() {
        if (!state || state.busy) return;
        var p1 = overlay.querySelector('#zk-pg-1');
        var p2 = overlay.querySelector('#zk-pg-2');
        var a = p1 ? p1.value : '';
        var b = p2 ? p2.value : '';
        if (a.length < 8) return say('Use at least 8 characters.');
        if (a !== b) return say('The two do not match.');
        var user = null;
        try { user = firebase.auth().currentUser; } catch (e) { user = null; }
        if (!user) return say('Sign in again, then choose your password.');

        state.busy = true;
        say('Saving...');
        state.pending = a;
        /* A session goes stale under a form: the person pauses to read the
           rules, comes back six minutes later, and Firebase refuses the write
           because the sign-in is no longer recent. Refresh before the write so
           a pause is not a wall - and when the refresh is not enough (Firebase
           measures the age of the sign-in, not of the token), ask for the one
           thing that fixes it instead of telling them to go and find a sign-out
           that is not on the screen. */
        freshen(user).then(function () { return save(a); }).catch(function (err) {
            state.busy = false;
            var code = (err && err.code) || '';
            if (code === 'auth/requires-recent-login') return askForCurrent();
            if (code === 'auth/weak-password') return say('That password is too short for Firebase. Use at least 8 characters.');
            say('That did not save: ' + ((err && (err.message || err.code)) || 'unknown error'));
        });
    }

    /* A token refresh is free and sometimes enough; it cannot make a six-minute
       old sign-in recent, so it is not the whole answer. */
    function freshen(user) {
        var chain = Promise.resolve();
        try { if (user && user.reload) chain = chain.then(function () { return user.reload(); }); } catch (e) { }
        try { if (user && user.getIdToken) chain = chain.then(function () { return user.getIdToken(true); }); } catch (e) { }
        return chain.catch(function () { return null; });
    }

    function save(a) {
        var user = null;
        try { user = firebase.auth().currentUser; } catch (e) { user = null; }
        if (!user) { state.busy = false; return say('You are signed out. Sign in again and choose your password.'); }
        var pv = null;
        return user.updatePassword(a).then(function () {
            return (window.SanctuaryEngine && SanctuaryEngine.hashSecret)
                ? SanctuaryEngine.hashSecret(a).then(function (v) { pv = v; })
                : null;
        }).then(function () {
            var updates = {};
            if (pv) updates['users/' + state.vault + '/settings/dualAuth/' + state.key + '_pv'] = pv;
            updates['users/' + state.vault + '/settings/mustChangePassword/' + state.key] = null;
            return firebase.database().ref().update(updates);
        }).then(function () {
            if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
            overlay = null;
            state = null;
        });
    }

    function askForCurrent() {
        var box = overlay && overlay.querySelector('#zk-pg-reauth');
        if (box) box.style.display = 'block';
        var old = overlay && overlay.querySelector('#zk-pg-old');
        if (old) setTimeout(function () { try { old.focus(); } catch (e) { } }, 60);
        say('One more step: your current password, and this saves.');
    }

    function reauthAndSave() {
        if (!state || state.busy) return;
        var old = overlay && overlay.querySelector('#zk-pg-old');
        var typed = old ? old.value : '';
        var user = null;
        try { user = firebase.auth().currentUser; } catch (e) { user = null; }
        if (!user) return say('You are signed out. Sign in again and choose your password.');
        if (!typed) return say('Type your current password to confirm.');
        state.busy = true;
        say('Confirming...');
        var cred = null;
        try { cred = firebase.auth.EmailAuthProvider.credential(user.email, typed); } catch (e) { cred = null; }
        if (!cred) { state.busy = false; return say('Could not confirm on this device. Sign out and come back.'); }
        user.reauthenticateWithCredential(cred).then(function () {
            return save(state.pending);
        }).catch(function (err) {
            state.busy = false;
            var code = (err && err.code) || '';
            if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return say('That current password is not right.');
            if (code === 'auth/too-many-requests') return say('Too many tries. Wait a moment, then try again.');
            say('That did not save: ' + ((err && (err.message || err.code)) || 'unknown error'));
        });
    }

    function signOutAndBack() {
        var done = function () { try { location.reload(); } catch (e) { } };
        try { firebase.auth().signOut().then(done, done); } catch (e) { done(); }
    }

    function check() {
        var s = null;
        try { s = (window.SanctuaryEngine && SanctuaryEngine.getCurrentUser) ? SanctuaryEngine.getCurrentUser() : null; } catch (e) { s = null; }
        if (!s || !s.id) return false;
        if (s.role === 'master') return false;
        /* A card is a key, not a person: its account is the card's own
           (…@cards.athar.app) and it is not either partner's side. Gating it
           would ask the person holding a printed card to choose a password for
           an account that has no name, and the change would land on the card
           itself. A guest session reads the room and writes nothing. */
        if (s.role === 'guest') return false;
        try {
            var _em = String(((firebase.auth().currentUser || {}).email) || '').toLowerCase();
            if (_em.indexOf('@cards.athar.app') !== -1) return false;
        } catch (e) { }
        if (state || overlay) return true;
        var vault = s.id;
        /* the account can arrive a moment after the scripts: wait for it, so
           the side is read from the address that is really signed in */
        var run = function (user) {
            var me = String((user && user.email) || '').toLowerCase();
            /* the secret keys may have moved out of settings into vault_keys;
               read them from there when they are there and from settings when
               they are not, so this page behaves the same on both kinds of room */
            var keysP = firebase.database().ref('vault_keys/' + vault).once('value').then(function (k) { return (k && k.val()) || null; }, function () { return null; });
            Promise.all([firebase.database().ref('users/' + vault + '/settings').once('value'), keysP]).then(function (both) {
                if (state || overlay) return;
                var snap = both[0], keys = both[1];
                var st = (snap && snap.val()) || {};
                if (keys && typeof keys === 'object') {
                    ['authEmails', 'ownerUid', 'invite', 'cardEmails', 'sideEmails'].forEach(function (k) {
                        if (keys[k] !== undefined && keys[k] !== null) st[k] = keys[k];
                    });
                }
                var mails = st.authEmails || {};
                var sides = st.sideEmails || {};
                var isA = !!me && (String(mails.a || '').toLowerCase() === me || String(sides.A || '').toLowerCase() === me);
                var isB = !!me && (String(mails.b || '').toLowerCase() === me || String(sides.B || '').toLowerCase() === me);
                /* the device's stored side can be stale - the person who finished
                   the other partner's invite link carries that side - and the room
                   reads it. When the account says which side it is, put the stored
                   side right, once, and let the room load again. */
                if (isA !== isB) {
                    var want = isB ? 'B' : 'A';
                    var have = (s.side === 'B') ? 'B' : 'A';
                    if (have !== want) {
                        try {
                            var stored = JSON.parse(localStorage.getItem('zekra_session_id')) || {};
                            stored.side = want;
                            localStorage.setItem('zekra_session_id', JSON.stringify(stored));
                            localStorage.setItem('zekra_partner_side', want);
                            if (!sessionStorage.getItem('zk_side_fixed')) {
                                sessionStorage.setItem('zk_side_fixed', '1');
                                setTimeout(function () { location.reload(); }, 60);
                                return;
                            }
                        } catch (e) { }
                    }
                }
                /* the account decides the side; the stored session only when the
                   address is in neither slot (an older vault with one address) */
                var side = isB ? 'B' : (isA ? 'A' : ((s.side === 'B') ? 'B' : 'A'));
                var key = (side === 'B') ? 'b' : 'a';
                var flags = st.mustChangePassword || {};
                if (!flags[key]) return;
                state = { vault: vault, key: key, side: side, busy: false };
                box();
            }).catch(function () { });
        };
        try {
            if (firebase.auth().currentUser) return run(firebase.auth().currentUser), true;
            firebase.auth().onAuthStateChanged(function (u) { run(u); });
        } catch (e) { }
        return true;
    }

    function start() {
        if (!(window.firebase && firebase.auth && firebase.database && window.SanctuaryEngine)) {
            if (++start.tries < 120) setTimeout(start, 250);
            return;
        }
        if (check()) return;
        var n = 0;
        var again = setInterval(function () {
            if (check() || ++n > 20) clearInterval(again);
        }, 400);
    }
    start.tries = 0;

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
