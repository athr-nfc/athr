/**
 * ZEKRA SANCTUARY ENGINE v4.4.0 (MASTER BYPASS + AUTO-PROVISION) 🛡️
 */

(function() {
    if (window.SanctuaryEngine) return; // Prevent double execution memory leak

    class Engine {
        // ★ No credentials live in this file any more. The master identity comes from
        //   admin_config/master ({ u: username, e: email }). The password is only ever
        //   the one the master types, and it stays in memory for this tab.
        //
        //   The two constants below are the fallback for when that node is empty. They
        //   are the same literal the database rules carry (database.rules.json, the
        //   admin_config master expression), so the app and the rules cannot disagree.
        //   If the master's Firebase Auth email ever changes, change it in two places:
        //   here and in database.rules.json.
        static MASTER_EMAIL_FALLBACK = "admin_zekra_9454@zekra.com";

        /* ------------------------------------------------------------------
           The master password that was published in this repository's own
           history. Only its SHA-256 is written here: the string itself must
           never appear in this file, in the UI, or in a log again. A master
           who signs in with it is let in, but the console stays shut until it
           is changed, and the panel says why in plain words.
           ------------------------------------------------------------------ */
        static LEAKED_MASTER_SHA256 = "6fef8645bb7b32b4110f2150a004d39b491c7f168709b1170c290ac4ed458480";
        static ROTATE_KEY = "zekra_master_rotate";

        static async sha256Hex(text) {
            const bytes = new TextEncoder().encode(String(text));
            const digest = await crypto.subtle.digest("SHA-256", bytes);
            return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
        }

        static async isLeakedMasterPassword(pw) {
            try {
                if (!pw) return false;
                if (typeof crypto === "undefined" || !crypto.subtle) return false;
                const hex = await Engine.sha256Hex(String(pw).trim());
                return hex === Engine.LEAKED_MASTER_SHA256;
            } catch (e) { return false; }
        }

        /* Called with the password a master actually typed. Remembers, for this
           tab only, that the console has to ask for a new one. */
        static async noteMasterPassword(pw) {
            try {
                const leaked = await Engine.isLeakedMasterPassword(pw);
                if (leaked) sessionStorage.setItem(Engine.ROTATE_KEY, "1");
                else sessionStorage.removeItem(Engine.ROTATE_KEY);
                return leaked;
            } catch (e) { return false; }
        }

        static masterRotationRequired() {
            try { return sessionStorage.getItem(Engine.ROTATE_KEY) === "1"; } catch (e) { return false; }
        }

        static clearMasterRotation() {
            try { sessionStorage.removeItem(Engine.ROTATE_KEY); } catch (e) { }
        }
        static MASTER_USERNAME_FALLBACK = "admin_zekra_9454";
        static MASTER_EMAIL = Engine.MASTER_EMAIL_FALLBACK;
        static MASTER_USERNAME = Engine.MASTER_USERNAME_FALLBACK;
        static MASTER_PASSWORD = "";        // legacy field of admin_config/master, if still present
        static RECOVERY_MASTER_USER = "";
        static RECOVERY_MASTER_PASS = "";
        static _sessionMasterPass = null;   // memory only, never persisted
        
        /**
         * سحب بيانات الماستر من قاعدة البيانات بدلاً من القيم الثابتة
         * عشان لو غيرت الباسورد من إعدادات الماستر يضبط
         */
        /**
         * Never let an optional read hold the sign-in. A denied or slow read on a
         * phone network used to sit in front of the password check, and the page
         * sat with it; a read that misses its deadline counts as no answer and the
         * sign-in carries on to the check that actually decides.
         */
        static withDeadline(promise, ms, label) {
            return Promise.race([
                promise,
                new Promise(function (_, reject) {
                    setTimeout(function () { reject(new Error('deadline: ' + label)); }, ms);
                })
            ]);
        }

        static async loadMasterConfig() {
            // Start from the constant every time, so an empty admin_config/master
            // leaves the username form and the email form both working.
            Engine.MASTER_EMAIL = Engine.MASTER_EMAIL_FALLBACK;
            Engine.MASTER_USERNAME = Engine.MASTER_USERNAME_FALLBACK;
            // No password is read from the database, and none is stored there: the
            // only two fields anyone can read are the username and the email.
            Engine.MASTER_PASSWORD = "";
            Engine.RECOVERY_MASTER_USER = "";
            Engine.RECOVERY_MASTER_PASS = "";
            try {
                const [uSnap, eSnap] = await Engine.withDeadline(Promise.all([
                    firebase.database().ref('admin_config/master/u').once('value'),
                    firebase.database().ref('admin_config/master/e').once('value')
                ]), 1500, 'master config');
                const u = uSnap.val();
                const e = eSnap.val();
                if (u) Engine.MASTER_USERNAME = u;
                if (e) Engine.MASTER_EMAIL = e;
                if (window.ZK_DEBUG && (u || e)) console.log("🛡️ Master config loaded from DB:", u || "(no username)");
            } catch (e) {
                console.debug("🛡️ Master config not readable (DB unavailable or rules deny it)");
            }
        }
        static SESSION_KEY = "zekra_session_id";
        static version = "4.5.0-v2";

        /**
         * The signed-in Firebase Auth account decides, and nothing else does.
         *
         * A local session can say "master" as often as it likes; it is a note the
         * page left for itself in localStorage, and anybody with the console can
         * write that note by hand. The only thing that makes someone the master is
         * a Firebase Auth session whose email is the master email, which the
         * database rules check for themselves on every admin path.
         */
        /**
         * Where the sign-in session lives.
         *
         * The console is closed with a div, not a sign-out (master-hq.html, the
         * X button), and the gate is the Firebase Auth session itself. With the
         * SDK default (local) that session outlived the tab: whoever picked the
         * device up next could reopen the console without a password, and it
         * survived a browser restart too.
         *
         * So the instance defaults to a session that ends with the tab, and the
         * partner path opts back into the device before it signs in. Partners
         * stay signed in; the master does not outlive the tab he signed in on.
         */
        static async useTabOnlySession() {
            try { await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.SESSION); } catch (e) { }
        }

        static async useDeviceSession() {
            try { await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) { }
        }

        static isMaster() {
            try {
                const user = firebase.auth().currentUser;
                return !!(user && user.email && Engine.MASTER_EMAIL && user.email === Engine.MASTER_EMAIL);
            } catch (e) { return false; }
        }

        static getActiveUID() {
            if (typeof window !== 'undefined' && window.superAdminTarget) return window.superAdminTarget;
            /* A browser that refuses storage (privacy settings, an embed, a
               sandboxed frame) throws on this read, and the throw took the whole
               room down before it could draw. No override is the same answer as
               an empty store, so a refusal is answered with "none". */
            let override = null;
            try { override = sessionStorage.getItem('zekra_master_view_uid'); } catch (e) { override = null; }
            if (override && Engine.isOverride()) return override;

            const local = Engine.getCurrentUser();
            if (local) {
                // ★ Master keeps its reserved UID (master_root / configured)
                if (local.role === 'master') return local.uid || local.id;
                // ★ Regular users: the canonical data path is the FOLDER/GROUP name
                //   (shared by both partners of a couple), NOT the per-partner Firebase
                //   Auth UID. Returning the auth UID previously made every partner read &
                //   write a different (empty) node instead of their shared couple vault.
                return local.id;
            }

            const user = firebase.auth().currentUser;
            return user ? user.uid : null;
        }

        /**
         * Check whether a folder name or a partner username is already taken.
         * Returns "folder" | "username" | false. Used to prevent the
         * "create several users with the same name and everything gets mixed up" bug.
         */
        /**
         * Converts any username/folder string (Arabic, English, special characters)
         * to a safe Firebase Realtime Database path key.
         */
        static toLookupKey(str) {
            if (!str) return '';
            let s = str.toString().trim();
            /* A name can arrive already percent-encoded: from a link, from an
               older build, or from a second pass through this function. Decode
               it first so a name and its encoded form key the same row instead
               of two rows, one of them unreachable. */
            if (/%[0-9A-Fa-f]{2}/.test(s)) {
                try { const dec = decodeURIComponent(s); if (dec) s = dec; } catch (e) { /* not an encoding */ }
            }
            /* The same Arabic name typed on two phones can arrive as different
               code point sequences; NFC makes them one key. */
            try { s = s.normalize('NFC'); } catch (e) { /* no normalize: leave it */ }
            return Engine.toRawLookupKey(s);
        }

        /** The key without the repair above, which is how older rows were filed. */
        static toRawLookupKey(str) {
            if (!str) return '';
            return encodeURIComponent(str.toString().trim().toLowerCase())
                .replace(/\./g, '%2E')
                .replace(/\$/g, '%24')
                .replace(/\[/g, '%5B')
                .replace(/\]/g, '%5D')
                .replace(/#/g, '%23')
                .replace(/\//g, '%2F');
        }

        /**
         * The name as it should have arrived: decoded if it came percent-encoded,
         * repaired if it came through a Latin-1 round trip, and NFC-normalised so
         * the same Arabic name typed on two phones is one name. Returns the input
         * unchanged when none of that applies.
         */
        static repairedName(str) {
            let s = String(str == null ? '' : str).trim();
            if (/%[0-9A-Fa-f]{2}/.test(s)) {
                try { const dec = decodeURIComponent(s); if (dec) s = dec; } catch (e) { /* not an encoding */ }
            }
            const fixed = Engine.repairMojibake(s);
            if (fixed) s = fixed;
            try { s = s.normalize('NFC'); } catch (e) { /* no normalize: leave it */ }
            return s;
        }
        /**
         * Undo the classic mojibake: text that was UTF-8 and got read as
         * Latin-1 ("ط¬" for "طج"). Returns '' when the bytes do not decode,
         * which is the honest answer for a name whose bytes were lost.
         */
        static repairMojibake(str) {
            const s = String(str == null ? '' : str);
            if (!/[\u0080-\u00FF]/.test(s)) return '';
            const bytes = [];
            for (const ch of s) {
                const cp = ch.codePointAt(0);
                if (cp < 0x100) { bytes.push(cp); continue; }
                const enc = new TextEncoder().encode(ch);
                for (let i = 0; i < enc.length; i++) bytes.push(enc[i]);
            }
            try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)); }
            catch (e) { return ''; }
        }

        /**
         * The older invite page filed its lookup row under this key: lowercased,
         * with every run of characters outside letters, digits and Arabic turned
         * into an underscore. Rows written that way are still the only record
         * some partners have, so a sign-in that misses the primary key tries this
         * one before falling back to a full scan.
         */
        static toLegacyLookupKey(str) {
            if (!str) return '';
            return str.toString().trim().toLowerCase()
                .replace(/[^a-z0-9\u0600-\u06FF]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .slice(0, 40);
        }

        /**
         * Password verifiers for admin_recovery/partner_lookup.
         * The record keeps a PBKDF2-SHA256 verifier instead of the password, so a
         * leaked lookup entry cannot be used to sign in anywhere.
         */
        static _b64(bytes) {
            let s = '';
            for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
            return btoa(s);
        }

        static _unb64(str) {
            const s = atob(str);
            const out = new Uint8Array(s.length);
            for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
            return out;
        }

        static _subtle() {
            return (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
        }

        static async hashSecret(plain) {
            const subtle = Engine._subtle();
            if (!subtle) return null;
            try {
                const salt = crypto.getRandomValues(new Uint8Array(16));
                const key = await subtle.importKey('raw', new TextEncoder().encode(String(plain == null ? '' : plain)), 'PBKDF2', false, ['deriveBits']);
                const bits = await subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
                return 'pbkdf2$120000$' + Engine._b64(salt) + '$' + Engine._b64(new Uint8Array(bits));
            } catch (e) {
                console.warn("hashSecret unavailable:", e && e.message);
                return null;
            }
        }

        static async verifySecret(plain, stored) {
            if (!stored || typeof stored !== 'string' || stored.indexOf('pbkdf2$') !== 0) return false;
            const subtle = Engine._subtle();
            if (!subtle) return false;
            try {
                const parts = stored.split('$');
                if (parts.length !== 4) return false;
                const iterations = parseInt(parts[1], 10);
                if (!iterations) return false;
                const salt = Engine._unb64(parts[2]);
                const expected = Engine._unb64(parts[3]);
                const key = await subtle.importKey('raw', new TextEncoder().encode(String(plain == null ? '' : plain)), 'PBKDF2', false, ['deriveBits']);
                const bits = await subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iterations, hash: 'SHA-256' }, key, expected.length * 8);
                const got = new Uint8Array(bits);
                if (got.length !== expected.length) return false;
                let diff = 0;
                for (let i = 0; i < got.length; i++) diff |= got[i] ^ expected[i];
                return diff === 0;
            } catch (e) {
                return false;
            }
        }

        /**
         * Generates an RFC-compliant ASCII email guaranteed to be accepted by Firebase Auth
         * even if folderName or username has spaces, &, @, Arabic characters, emojis, etc.
         */
        /* ONE rule for a person's sign-in address. The invite page, the
           sign-in page and this engine all use this, so the address an account
           is made with is the address the vault expects. Spaces, dots,
           underscores and Arabic letters all land somewhere valid and the same
           every time. Do not write a second copy of this rule anywhere.

           The name is cleaned before the address is derived, through the same
           rule name-guard.js holds: NFC, Arabic diacritics and tatweel out,
           single spaces. Without that, "نور" and "نُور" were two addresses,
           so one person could make two accounts and two vaults and never see
           why. Every name already in the database has no diacritics, so every
           address already in the database is unchanged by this. */
        static cleanName(value) {
            const s0 = String(value == null ? '' : value);
            if (window.AthrNames && typeof window.AthrNames.clean === 'function') return window.AthrNames.clean(s0);
            /* the same rule, for a page that has not loaded name-guard.js */
            let s = s0;
            try { s = s.normalize('NFC'); } catch (e) { /* no normalize: leave it */ }
            s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
                 .replace(/[\u200B-\u200D\uFEFF]/g, '');
            return s.replace(/\s+/g, ' ').trim();
        }

        static authEmailFor(name) {
            const raw = Engine.cleanName(name);
            let slug = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!slug) {
                let hex = '';
                for (let i = 0; i < raw.length && hex.length < 16; i++) hex += raw.charCodeAt(i).toString(16);
                slug = 'u_' + (hex || 'user');
            }
            return slug.slice(0, 32) + '@zekra.app';
        }

        /* the shapes an older build may have used, so an account made before
           the rule above can still sign in */
        static authEmailCandidates(name) {
            const out = [];
            const add = function (v) { if (v && out.indexOf(v) === -1) out.push(v); };
            add(Engine.authEmailFor(name));
            /* the address the same name produced before names were cleaned:
               an account made with a diacritic in its name still signs in */
            const rawName = String(name == null ? '' : name);
            if (rawName !== Engine.cleanName(rawName)) {
                let legacySlug = rawName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
                if (!legacySlug) {
                    let hex = '';
                    for (let i = 0; i < rawName.length && hex.length < 16; i++) hex += rawName.charCodeAt(i).toString(16);
                    legacySlug = 'u_' + (hex || 'user');
                }
                add(legacySlug.slice(0, 32) + '@zekra.app');
            }
            const raw = String(name == null ? '' : name).trim().toLowerCase();
            let clean = raw.replace(/[^a-z0-9]/g, '_');
            if (clean.replace(/_/g, '')) add('zekra_' + clean.slice(0, 32) + '@zekra.app');
            if (/^[a-z0-9]+$/.test(raw)) add(raw + '@zekra.app');
            return out;
        }

        static toSafeAuthEmail(name) {
            return Engine.authEmailFor(name);
        }

        /**
         * What a partner lookup row is allowed to carry.
         *
         * Sign-in needs three things from this node and nothing else: which vault,
         * which side of it, and the name to greet. It used to carry the sign-in
         * address and a PBKDF2 verifier of the password as well, on a node any
         * visitor can read without an account, and the verifier was a copy of the
         * password Firebase Auth takes. A row now carries routing only.
         */
        static lookupRecord(fields) {
            const rec = {
                folder: fields.folder,
                side: fields.side || 'A',
                name: fields.name
            };
            /* The name the Firebase Auth account was made under, when it is not
               the name this row is found by. A couple who both sign in with the
               vault account, or a partner whose account predates the name she
               uses now, still lands in the same vault: the address is derived
               from this name by authEmailFor, exactly as it is derived anywhere
               else. A name is not a secret; the address was. */
            if (fields.aname && fields.aname !== fields.name) rec.aname = fields.aname;
            if (fields.owner) rec.owner = fields.owner;
            return rec;
        }

        static _waitForInitialAuth(timeoutMs = 1500) {
            return new Promise((resolve) => {
                try {
                    const cur = firebase.auth().currentUser;
                    if (cur) return resolve(cur);
                    let done = false;
                    let unsub = null;
                    const timer = setTimeout(() => {
                        if (!done) {
                            done = true;
                            if (typeof unsub === 'function') unsub();
                            resolve(firebase.auth().currentUser || null);
                        }
                    }, timeoutMs);
                    unsub = firebase.auth().onAuthStateChanged((u) => {
                        if (!done) {
                            done = true;
                            clearTimeout(timer);
                            if (typeof unsub === 'function') unsub();
                            resolve(u || null);
                        }
                    });
                } catch (e) {
                    resolve(null);
                }
            });
        }

        /**
         * Guarantees that firebase.auth().currentUser is not null before reading RTDB.
         * Satisfies Firebase Realtime Database rules where .read: auth != null.
         */
        static async ensureAuth(vaultId) {
            if (firebase.auth().currentUser) {
                return firebase.auth().currentUser;
            }
            if (Engine._ensureAuthPromise) {
                return Engine._ensureAuthPromise;
            }
            Engine._ensureAuthPromise = (async () => {
                try {
                    const persisted = await Engine._waitForInitialAuth(1500);
                    if (persisted) return persisted;

                    const session = Engine.getCurrentUser();
                    // 1. There is no step one any more. This used to sign the tab back in
                    //    with the password the session was carrying, which is the reason
                    //    that password was sitting in localStorage. Firebase Auth keeps
                    //    its own session; if it has none, this tab has none, and the page
                    //    sends the user back to sign-in rather than guessing.
                    // 2. A visitor with no session of their own - an NFC link, a token
                    //    link - can read with an anonymous sign-in. A tab that carries a
                    //    session is not anonymous: an anonymous user has no email, every
                    //    rule on the vault tree requires one, and the result is a page
                    //    that looks signed in while every write is refused.
                    if (!session || !session.role) {
                        try {
                            const anon = await firebase.auth().signInAnonymously();
                            if (anon && anon.user) return anon.user;
                        } catch (e) {}
                    }
                    // 4. A master session signs in only with a password this tab already
                    //    holds (typed at login). Nothing is read from the page.
                    if (session && session.role === 'master') {
                        try {
                            if (firebase.auth().currentUser) return firebase.auth().currentUser;
                            const pw = Engine._sessionMasterPass;
                            if (Engine.MASTER_EMAIL && pw) {
                                const masterCred = await firebase.auth().signInWithEmailAndPassword(Engine.MASTER_EMAIL, pw);
                                await Engine.noteMasterPassword(pw);
                                if (masterCred && masterCred.user) return masterCred.user;
                            }
                        } catch (e) {}
                    }
                } catch (err) {
                    console.warn("ensureAuth note:", err);
                } finally {
                    Engine._ensureAuthPromise = null;
                }
                return firebase.auth().currentUser;
            })();
            return Engine._ensureAuthPromise;
        }

        /* Master-only writes need the master's own Firebase Auth session, not just a
           local session: the rules check the token's email. A tab that was reloaded
           still has the local session and no longer has the password it signed in
           with, so every such write used to fail with PERMISSION_DENIED and a shrug.
           This gets the session back, asking for the password once per tab. */
        static async ensureMasterAuth() {
            const isMasterUser = function (u) {
                return !!(u && u.email && Engine.MASTER_EMAIL && u.email === Engine.MASTER_EMAIL);
            };
            try { if (isMasterUser(firebase.auth().currentUser)) return true; } catch (e) { }
            try {
                const u = await Engine.ensureAuth();
                if (isMasterUser(u)) return true;
            } catch (e) { }
            let pw = Engine._sessionMasterPass;
            if (!pw && typeof window !== 'undefined' && typeof window.prompt === 'function') {
                pw = window.prompt('Master password (asked once for this tab, never stored):');
            }
            if (!pw) return false;
            try {
                const cred = await firebase.auth().signInWithEmailAndPassword(Engine.MASTER_EMAIL, pw);
                if (cred && cred.user && isMasterUser(cred.user)) {
                    Engine._sessionMasterPass = pw;
                    try { await Engine.noteMasterPassword(pw); } catch (e) { }
                    return true;
                }
            } catch (e) {
                console.warn('master sign-in for this action failed:', e && (e.code || e.message));
            }
            return false;
        }

        static async isIdentityTaken(folderName, userA, userB, ownerUid) {
            if (!Engine.isMaster()) throw new Error("Unauthorized");
            const lowerFolder = (folderName || "").toLowerCase();
            const snap = await firebase.database().ref('users').once('value');
            const users = snap.val() || {};
            /* The comparison the console makes before it writes a vault. It used
               to compare lowercased strings only, which let two vaults exist for
               one person spelled a little differently ("Jana" / "Jana W"), and
               never looked at the sign-in address at all, so a vault could be
               written onto an address another vault already owns.

               The name comparison is AthrNames.key: one name, however it is
               spelled that day - a doubled letter, a damma, an alef form, ta
               marbuta against ha, ya against alef maqsura - is one person. And
               the account that would own the room is asked as well: an owner
               who already has a room does not get a second one under a new
               spelling of their own name. That is the rule he asked for when he
               said "وما تكررش تاني". */
            const N = (window.AthrNames && typeof window.AthrNames.key === 'function') ? window.AthrNames : null;
            const k = function (v) { return N ? N.key(v) : String(v || '').trim().toLowerCase(); };
            const near = function (a, b) { return N ? N.near(a, b) : false; };
            const addressesOf = function (name) {
                return Engine.authEmailCandidates(name).map(function (v) { return String(v).toLowerCase(); });
            };
            const typed = [userA, userB].filter(Boolean);
            const typedAddresses = [];
            typed.forEach(function (n) {
                addressesOf(n).forEach(function (a) { if (typedAddresses.indexOf(a) === -1) typedAddresses.push(a); });
            });
            let nearMatch = null;
            for (const [f, data] of Object.entries(users)) {
                if (f.toLowerCase() === lowerFolder) return "folder";
                const st = (data && data.settings) || {};
                /* the same account, a second room: the spelling does not matter,
                   the owner does */
                if (ownerUid && st.ownerUid && String(st.ownerUid) === String(ownerUid)) {
                    Engine._lastOwnerConflict = { folder: f };
                    return "owner";
                }
                const auth = st.dualAuth || {};
                const existing = [auth.a_u, auth.b_u, st.partnerA, st.partnerB, st.partnerAFull, st.partnerBFull].filter(Boolean);
                for (const typedName of typed) {
                    const tk = k(typedName);
                    for (const name of existing) {
                        if (tk && k(name) === tk) return "username";
                        if (!nearMatch && near(typedName, name)) nearMatch = { typed: typedName, existing: name, folder: f };
                    }
                }
                /* the address this vault already signs in with */
                const mails = Object.values(st.authEmails || {}).map(function (v) { return String(v || '').toLowerCase(); });
                for (const addr of typedAddresses) {
                    if (addr && mails.indexOf(addr) !== -1) return "address";
                }
            }
            if (nearMatch) {
                const err = new Error('near');
                err.near = nearMatch;
                Engine._lastIdentityConflict = nearMatch;
                return "near";
            }
            return false;
        }

        /* One place for what the console says when it refuses to write a second
           vault for a name it can already see. */
        static identityTakenMessage(taken, typedName) {
            const who = String(typedName || '').trim();
            if (taken === 'folder') return 'A vault with that id already exists. Choose another id.';
            if (taken === 'owner') {
                const c = Engine._lastOwnerConflict || {};
                return 'This account already has a room' + (c.folder ? ' ("' + c.folder + '")' : '') + '. A room is chosen by the couple, not by how a name was spelled on the day: sign in to that room instead of making a second one. If it really is a different couple, they need an account of their own.';
            }
            if (taken === 'username') return 'There is already a vault with the name "' + who + '". If that is the same person, they should sign in with it instead of making a second vault. If it is someone else, give them a name of their own.';
            if (taken === 'address') return 'That name already belongs to a vault: its sign-in address is in use. Sign in with it instead of writing a second vault onto it.';
            if (taken === 'near') {
                const c = Engine._lastIdentityConflict || {};
                const existing = String(c.existing || '').trim();
                const typedNow = String(c.typed || who).trim();
                return 'There is already a vault with a partner called "' + existing + '". "' + typedNow + '" is too close to it to be a different person: if it is the same person, sign in as them instead; if it is someone else, add a second name so the two can be told apart.';
            }
            return '';
        }

        /**
         * MASTER BYPASS: Directly signs in with the master account credentials
         * to retrieve the real Firebase Auth UID, then stores the session
         * in localStorage so vault.html recognizes the user as the true master.
         * 
         * This bypasses the normal login flow and hardcodes the master session.
         */
        static async bypassMasterLogin(typedPassword) {
            // ★ No credentials live in this file any more. The master is either already
            //   signed in to Firebase Auth, or signs in here with the password they just
            //   typed (kept in memory for this tab only, never written anywhere).
            await Engine.loadMasterConfig();
            const masterEmail = Engine.MASTER_EMAIL;
            const masterPassword = typedPassword || Engine._sessionMasterPass || null;

            const storeSession = async (uid, pwForPin) => {
                // The pad on the vault compares four digits against this verifier, and
                // it is derived the same way a partner's is: a hash of the first four
                // characters of the password, never a constant.
                let pinPv = null;
                try { if (pwForPin) pinPv = await Engine.hashSecret(String(pwForPin).slice(0, 4)); } catch (e) {}
                const sessionData = {
                    id: Engine.MASTER_USERNAME || 'master',
                    uid: uid,
                    role: 'master',
                    email: masterEmail || null,
                    pinPv: pinPv,
                    lastLogin: Date.now()
                };
                localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(sessionData));
                sessionStorage.setItem('zekra_admin_override', 'true');
            };

            try {
                // Step 1: reuse an existing Firebase Auth session when there is one.
                let user = firebase.auth().currentUser;
                let usedPassword = null;

                // Step 2: otherwise sign in with the password typed at the login screen,
                // or ask for it once for this tab.
                if (!user && masterEmail) {
                    let pw = masterPassword;
                    if (!pw && typeof window !== 'undefined' && typeof window.prompt === 'function') {
                        pw = window.prompt('Master account password (asked once per session, never stored):');
                    }
                    if (pw) {
                        try {
                            const cred = await firebase.auth().signInWithEmailAndPassword(masterEmail, pw);
                            await Engine.noteMasterPassword(pw);
                            user = cred.user;
                            usedPassword = pw;
                        } catch (authError) {
                            console.warn("🛡️ MASTER BYPASS: sign-in failed -", authError && authError.message);
                            // The master account is never created from here. If it is missing,
                            // the console stays shut; the master is made once, in the Firebase
                            // Console, not by whoever types a password first.
                        }
                    }
                }

                if (usedPassword) Engine._sessionMasterPass = usedPassword;

                if (user) {
                    await storeSession(user.uid, usedPassword || masterPassword);
                    console.log("🛡️ MASTER BYPASS: authenticated, UID:", user.uid);
                    // Once the master signs in with their real Firebase Auth account the
                    // legacy plaintext password in admin_config/master is not needed, and
                    // nobody can read it any more either. Remove it without reading it.
                    try {
                        await firebase.database().ref('admin_config/master/p').remove();
                        Engine.MASTER_PASSWORD = "";
                        console.log("🛡️ MASTER BYPASS: cleared the legacy password field in admin_config/master");
                    } catch (cleanupError) { /* non-critical */ }
                    return {
                        success: true,
                        user: Engine.MASTER_USERNAME || 'master',
                        role: 'master',
                        uid: user.uid,
                        email: masterEmail || null
                    };
                }
            } catch (authError) {
                console.error("🛡️ MASTER BYPASS: Auth failed -", authError && authError.message);
            }

            // No Auth session, no master session.
            //
            // This used to write a master session anyway with a placeholder UID, which
            // meant a failed sign-in still opened every admin door this page knows
            // about. It does not any more: without a Firebase Auth account there is
            // nobody to be the master, and the caller is told so.
            console.warn("🛡️ MASTER BYPASS: no Firebase Auth session, refusing a master session");
            return {
                success: false,
                reason: 'no-auth',
                message: "The master account needs a Firebase Auth sign-in. Sign in with the master email and password."
            };
        }

        /**
         * A sign-in may only open a vault that exists and that this account
         * belongs to.
         *
         * There was a fall-through in login() that opened a room named after
         * whatever was typed. An empty room looks exactly like a vault whose
         * memories are gone, so a mistyped or moved name read as data loss.
         * Nothing in this file opens a vault it has not confirmed: this is it.
         */
        /**
         * The address that just signed in is proof that an account exists at it,
         * and the only kind of proof the browser can get: Firebase Auth will not
         * tell a client which addresses have accounts. So it is recorded here,
         * which is what lets the reindex keep a working address that the name
         * alone would never derive (yossifjojoo@zekra.app is one).
         *
         * Only a slot that repeats another slot's address is reused, so a
         * distinct address is never evicted to make room.
         */
        /**
         * Where a proven address may be written: the first slot that is empty, or
         * the first slot that merely repeats another slot's address. A slot that
         * holds an address nobody else holds is never reused, so recording one
         * address can never evict another.
         */
        static _ownerSlotFor(list, email) {
            const values = Object.keys(list).map((k) => String(list[k] || ''));
            if (values.indexOf(String(email)) !== -1) return null;
            const counts = {};
            values.forEach((v) => { if (v) counts[v] = (counts[v] || 0) + 1; });
            return Object.keys(list).filter((k) => {
                const v = String(list[k] || '');
                return !v || counts[v] > 1;
            })[0] || null;
        }

        /* The language a room is born in. The site's own rule: nothing stored,
           or "ar", means Arabic. An invitation carries the language each person
           chose on their own phone, and that wins when it is there. */
        static bornInArabic(claimLangs) {
            try {
                const list = claimLangs || [];
                for (let i = 0; i < list.length; i++) {
                    const v = String(list[i] || '').toLowerCase();
                    if (v === 'ar' || v === 'en') return v === 'ar';
                }
                const stored = localStorage.getItem('zk_lang');
                if (stored) return String(stored).toLowerCase() !== 'en';
            } catch (e) { }
            return true;
        }

        /* The keys that must never sit where a card link can read them -
           the sign-in addresses, the owner, the invite, the card tokens and the
           side addresses - live in vault_keys/<vault>. The room reads them from
           there when they are there, and from users/<vault>/settings when they
           are not, so a room that has not migrated keeps working exactly as it
           does today. Nothing is written by this; it is a read-through. */
        static async secretValue(vault, key) {
            const v = String(vault || '').trim();
            const k = String(key || '').trim();
            if (!v || !k) return { value: null, from: null };
            try {
                const s = await firebase.database().ref(`vault_keys/${v}/${k}`).once('value');
                if (s.exists()) return { value: s.val(), from: 'keys' };
            } catch (e) { /* not migrated yet, or not allowed: fall through */ }
            try {
                const s2 = await firebase.database().ref(`users/${v}/settings/${k}`).once('value');
                if (s2.exists()) return { value: s2.val(), from: 'settings' };
            } catch (e2) { }
            return { value: null, from: null };
        }

        /* Writing one of those keys. The new node first; if the rules do not
           open it yet, the old place, so nothing depends on the new node
           existing. Returns where it landed, or null when neither worked. */
        static async secretWrite(vault, key, value) {
            const v = String(vault || '').trim();
            const k = String(key || '').trim();
            if (!v || !k) return null;
            try {
                await firebase.database().ref(`vault_keys/${v}/${k}`).set(value);
                return 'keys';
            } catch (e) { /* the node is not open yet: the old place still works */ }
            try {
                await firebase.database().ref(`users/${v}/settings/${k}`).set(value);
                return 'settings';
            } catch (e2) { return null; }
        }

        /* Carry a room's secret keys out of settings and into vault_keys/<vault>.
           Runs on an owner's sign-in, once: it does nothing when the room has
           no such keys, nothing when the new node already holds something, and
           nothing at all when the rules do not open the new node yet - in that
           last case the room keeps working from the old place, untouched. Only
           after the new node has the keys are they cleared from settings. */
        static async migrateSecretKeys(vault) {
            const v = String(vault || '').trim();
            if (!v) return 'skipped';
            const KEYS = ['authEmails', 'ownerUid', 'invite', 'cardEmails', 'sideEmails'];
            const have = {};
            try {
                const snap = await firebase.database().ref(`users/${v}/settings`).once('value');
                const st = snap.val() || {};
                KEYS.forEach(function (k) { if (st[k] !== undefined && st[k] !== null) have[k] = st[k]; });
            } catch (e) { return 'unreadable'; }
            if (!Object.keys(have).length) return 'nothing-to-move';
            let existing = null;
            try { existing = (await firebase.database().ref(`vault_keys/${v}`).once('value')).val(); } catch (e) { existing = null; }
            if (existing && Object.keys(existing).length) return 'already';
            try {
                await firebase.database().ref(`vault_keys/${v}`).set(have);
            } catch (e) { return 'not-open'; }
            const patch = {};
            Object.keys(have).forEach(function (k) { patch[`settings/${k}`] = null; });
            try { await firebase.database().ref(`users/${v}`).update(patch); } catch (e) { }
            return 'moved';
        }

        static async secretEmails(vault) {
            const hit = await Engine.secretValue(vault, 'authEmails');
            return hit.value || {};
        }

        static async _rememberSignInAddress(folder, email) {
            const name = String(folder || '').trim();
            const addr = String(email || '').trim();
            if (!name || !addr) return;
            try {
                const list = await Engine.secretEmails(name);
                const free = Engine._ownerSlotFor(list, addr);
                if (!free) return;
                /* written at the folder, because the rules read the owner list from there */
                const patch = {};
                patch[`settings/authEmails/${free}`] = addr;
                await firebase.database().ref(`users/${name}`).update(patch);
            } catch (e) { /* never blocks a sign-in that already worked */ }
        }

        /* The addresses the lookup rows already carry. Each row records, in
           `owner`, the address its room's account was made with - the one
           address that cannot have drifted. Pure, so it can be tested without
           a database: see tools/owner-address.test.mjs. */
        static ownerAddresses(rows) {
            const out = [];
            (rows || []).forEach(function (r) {
                const v = r && r.owner ? String(r.owner).trim() : '';
                if (v && out.indexOf(v) === -1) out.push(v);
            });
            return out;
        }

        /* Which row's account this address belongs to. The row that answers is
           the row whose room the password opens. */
        static rowForEmail(rows, email) {
            const want = String(email || '').trim().toLowerCase();
            if (!want) return null;
            const list = rows || [];
            for (let i = 0; i < list.length; i++) {
                const r = list[i];
                if (r && r.owner && String(r.owner).trim().toLowerCase() === want) return r;
            }
            return null;
        }

        static async _requireVault(folder) {
            const name = String(folder == null ? '' : folder).trim();
            const missing = new Error('No vault with that name yet.');
            missing.noVault = true;
            missing.noAccount = true;
            /* The folder itself is not there. That is a routing fault, not a fact
               about the couple: the room may exist under another spelling, and it
               may be full of their memories. Callers use this flag to look for the
               real room instead of telling a customer their partner has not
               joined. */
            missing.noRoom = true;
            if (!name) throw missing;
            const notMine = new Error('That account is not on this vault.');
            notMine.wrongVault = true;
            let exists = false;
            try {
                const snap = await firebase.database().ref(`users/${name}/settings`).once('value');
                exists = snap.exists();
                if (!exists) {
                    /* every real vault has settings; a bare folder is not one */
                    const markSnap = await firebase.database().ref(`users/${name}/u`).once('value');
                    exists = markSnap.exists();
                }
            } catch (readErr) {
                /* denied rather than empty: this account is not on that vault */
                throw notMine;
            }
            if (!exists) throw missing;
            return name;
        }

        static async login(username, password) {
            /* Both names of a preview vault, typed together, are the owner
               arriving: sign in as one of them and remember that editing is
               allowed. The two-name string is not an address, so it is swapped
               for the partner name before anything else looks at it. */
            let unlockedPreview = false;
            try {
                const unlock = Engine.previewUnlock(username);
                if (unlock) { unlockedPreview = unlock.folder; username = unlock.asName; }
            } catch (e) { /* not a two-name sign-in */ }
            const lowerUser = username.toLowerCase();
            const safePass = password.padEnd(6, '0');

            // ★ MASTER LOGIN: no credentials live in this file any more.
            //   1) Firebase Auth with the master email + the password just typed.
            //   2) Legacy fallback: the password still stored in admin_config/master.
            await Engine.loadMasterConfig();
            const typedEmail = lowerUser.includes('@') ? lowerUser : '';
            const masterEmail = Engine.MASTER_EMAIL || typedEmail;
            const isMasterIdentity = !!((Engine.MASTER_USERNAME && lowerUser === Engine.MASTER_USERNAME.toLowerCase()) ||
                                        (masterEmail && lowerUser === masterEmail.toLowerCase()));

            if (isMasterIdentity && masterEmail) {
                try {
                    const masterCred = await firebase.auth().signInWithEmailAndPassword(masterEmail, password);
                    try { await Engine.noteMasterPassword(password); } catch (e) { }
                    if (masterCred && masterCred.user) {
                        Engine._sessionMasterPass = password;
                        const sessionData = {
                            id: Engine.MASTER_USERNAME || 'master',
                            uid: masterCred.user.uid,
                            role: 'master',
                            email: masterEmail,
                            // the pad needs the same verifier a partner session carries
                            pinPv: await Engine.hashSecret(String(password).slice(0, 4)),
                            lastLogin: Date.now()
                        };
                        localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(sessionData));
                        sessionStorage.setItem('zekra_admin_override', 'true');
                        localStorage.setItem('userRole', 'master');
                        console.log("🛡️ MASTER LOGIN: signed in through Firebase Auth");
                        return { success: true, user: Engine.MASTER_USERNAME || 'master', role: 'master', uid: masterCred.user.uid };
                    }
                } catch (masterAuthErr) {
                    console.warn("🛡️ MASTER LOGIN: Firebase Auth sign-in failed -", masterAuthErr && masterAuthErr.message);
                    // No Auth account yet, or the typed password is not the Auth password.
                    // The bypass creates the master account when it is missing, and with no
                    // password stored anywhere it is the only route left for a fresh install.
                    const created = await Engine.bypassMasterLogin(password);
                    if (created && created.success && created.uid && created.uid !== 'master_root') {
                        return { success: true, user: Engine.MASTER_USERNAME || 'master', role: 'master', uid: created.uid };
                    }
                    // The typed name is the master's name. Do not fall through to the
                    // partner lookup below: that path creates an ordinary account when
                    // the sign-in fails, which would make a partner out of a mistyped
                    // master password.
                    const masterFailed = new Error("That is the master name, but Firebase Auth did not accept the password.");
                    masterFailed.masterAuthFailed = true;
                    throw masterFailed;
                }
            }

            // There used to be two more master branches here, both comparing the typed
            // password with a password stored in admin_config. Neither can work any more,
            // and neither should: admin_config is no longer readable and no password is
            // stored there. The master signs in through Firebase Auth above.

            /* SIGN IN FIRST, LOOK THE VAULT UP SECOND.
               admin_recovery/partner_lookup is the list of our customers' names.
               It used to be readable by anyone - no account needed - so a visitor
               could walk it and learn who has a vault and which folder is theirs.
               The rules now let a signed-in person read only the row of the vault
               their own account belongs to, so the vault cannot be found before
               the password is accepted. That is the right order anyway: the
               account proves who you are, and only then does the database say
               which vault is yours. */
            const lookupKey = Engine.toLookupKey(username);
            let preAuth = null;
            const preTried = Object.create(null);
            let preLastErr = null;
            try {
                await Engine.useDeviceSession();
                const prePass = String(password || '').trim().padEnd(6, '0');
                const preCandidates = Engine.authEmailCandidates(username);
                /* A name that arrived mangled - Arabic put through a bad encoding -
                   has to reach the account it was made under. The repaired spelling
                   is tried AFTER the name as typed, so every name that signs in
                   today still maps to exactly the account it maps to today. */
                const repairedTyped = Engine.repairedName(username);
                if (repairedTyped && repairedTyped !== String(username == null ? '' : username).trim()) {
                    Engine.authEmailCandidates(repairedTyped).forEach(function (v) {
                        if (preCandidates.indexOf(v) === -1) preCandidates.push(v);
                    });
                }
                for (let pi = 0; pi < preCandidates.length && !preAuth; pi++) {
                    preTried[preCandidates[pi]] = true;
                    try {
                        const pc = await firebase.auth().signInWithEmailAndPassword(preCandidates[pi], prePass);
                        if (pc && pc.user) preAuth = { user: pc.user, email: preCandidates[pi] };
                    } catch (preErr) { preLastErr = preErr; /* try the next shape of the address */ }
                }
            } catch (preOuter) { /* the lookup below still has its own fallbacks */ }
            let targetFolder = null;
            /* Declared here, not inside the lookup's try block: the address
               step below the catch reads it, and a name whose lookup throws -
               a vault that is not this account's, a refused read - used to
               reach that line with no recRows at all and die on
               "recRows is not defined" instead of trying the next address. */
            const recRows = [];
            let side = 'A';
            let matchedPassword = null;
            let folderAuthEmail = null;
            let folderAuthPass = null;
            let partnerDisplayName = username;

            try {
                /* A refused read means "not this key", not "stop looking": the
                   rules only let an account read the row of its own vault, and a
                   name that arrived in another shape lands on a key this account
                   has no row under. The fallbacks below are the whole point. */
                let rec = null;
                /* Every row this name resolved to. A name can carry more than
                   one row (a second room, a mirror spelling, an older build),
                   and the row whose owner authenticates is the one that says
                   which room the password belongs to. */
                recRows.length = 0;
                try {
                    const lookupSnap = await Engine.withDeadline(firebase.database().ref('admin_recovery/partner_lookup/' + lookupKey).once('value'), 2000, 'partner lookup');
                    rec = lookupSnap.val();
                    if (rec) recRows.push(rec);
                } catch (directErr) { /* try the shapes below */ }
                
                // If direct key not found, search the lookup table. Reading the whole
                // node is master-only now, so a denial here must not stop the login:
                // the exact-key read above is the path every normal sign-in takes.
                if (!rec) {
                    /* a partner who joined through the older invite page has their
                       row under the legacy key; read that one directly, because the
                       full scan below needs the master's credentials. */
                    try {
                        const legacyKey = Engine.toLegacyLookupKey(username);
                        if (legacyKey && legacyKey !== lookupKey) {
                            const legacySnap = await Engine.withDeadline(firebase.database().ref('admin_recovery/partner_lookup/' + legacyKey).once('value'), 2000, 'legacy lookup');
                            rec = legacySnap.val();
                            if (rec) recRows.push(rec);
                        }
                    } catch (legacyErr) {
                        console.debug('Legacy lookup skipped:', legacyErr && legacyErr.message);
                    }
                    /* Rows filed by an older build under a key this one no longer
                       builds: the raw pass (name taken as it was typed, even if it
                       already looked encoded) and, for a name that came through a
                       Latin-1 round trip, the repaired spelling. */
                    if (!rec) {
                        const altKeys = [Engine.toRawLookupKey(username)];
                        const repaired = Engine.repairMojibake(username);
                        if (repaired) altKeys.push(Engine.toLookupKey(repaired));
                        for (const k of altKeys) {
                            if (!k || k === lookupKey) continue;
                            try {
                                const altSnap = await firebase.database().ref('admin_recovery/partner_lookup/' + k).once('value');
                                if (altSnap.val()) { rec = altSnap.val(); recRows.push(rec); break; }
                            } catch (altErr) { /* try the next shape */ }
                        }
                    }
                }

                if (!rec) {
                    try {
                        const allLookupSnap = await Engine.withDeadline(firebase.database().ref('admin_recovery/partner_lookup').once('value'), 2000, 'lookup scan');
                        const allRecs = allLookupSnap.val() || {};
                        const cleanU = username.trim().toLowerCase();
                        for (const [k, v] of Object.entries(allRecs)) {
                            if (!v || typeof v !== 'object') continue;
                            if (k.toLowerCase() === cleanU || (v.name && v.name.toLowerCase() === cleanU) || (v.aname && v.aname.toLowerCase() === cleanU) || (v.folder && v.folder.toLowerCase() === cleanU)) {
                                /* collect all of them: one name, more than one row,
                                   is exactly the case where the wrong row locks a
                                   correct password out */
                                if (recRows.indexOf(v) === -1) recRows.push(v);
                                if (!rec) rec = v;
                            }
                        }
                    } catch (scanErr) {
                        console.debug("Lookup scan skipped:", scanErr && scanErr.message);
                    }
                }

                // If still not found in partner_lookup, search /users directly (using master auth if needed)
                if (!rec) {
                    try {
                        if (!firebase.auth().currentUser) {
                            try {
                                const masterPw = Engine._sessionMasterPass;
                                if (Engine.MASTER_EMAIL && masterPw) {
                                    await firebase.auth().signInWithEmailAndPassword(Engine.MASTER_EMAIL, masterPw);
                                    await Engine.noteMasterPassword(masterPw);
                                }
                                /* No anonymous fallback: /users is master-only, so an
                                   anonymous session could not read it, and it left a
                                   user behind on every miss. */
                            } catch (e) {
                                console.debug('Registry scan needs the master session.');
                            }
                        }
                        const usersSnap = await Engine.withDeadline(firebase.database().ref('users').once('value'), 2500, 'users scan');
                        const allUsers = usersSnap.val() || {};
                        const cleanU = username.trim().toLowerCase();
                        
                        for (const [fName, fData] of Object.entries(allUsers)) {
                            if (fName === 'master' || !fData) continue;
                            const auth = fData?.settings?.dualAuth || {};
                            const pA = (auth.a_u || fData?.settings?.partnerA || '').trim();
                            const pB = (auth.b_u || fData?.settings?.partnerB || '').trim();
                            const fKey = fName.toLowerCase();
                            
                            if (fKey === cleanU || (pA && pA.toLowerCase() === cleanU) || (pB && pB.toLowerCase() === cleanU)) {
                                const isSideA = (pA && pA.toLowerCase() === cleanU) || (fKey === cleanU);
                                const isSideB = (pB && pB.toLowerCase() === cleanU);
                                const passA = auth.a_p || '';
                                const passB = auth.b_p || passA;
                                /* the address this vault's account was made with:
                                   the canonical rule first, then the older shapes */
                                const fAuthEmail = Engine.authEmailFor(fName);
                                const fAuthEmailFallbacks = Engine.authEmailCandidates(fName).filter(function (v) { return v !== fAuthEmail; });
                                // Verifiers, never the passwords themselves. A vault that has
                                // already been migrated carries the verifier and no password, so
                                // the verifier is reused rather than dropped.
                                const pvA = passA ? await Engine.hashSecret(String(passA)) : (auth.a_pv || null);
                                const pvB = passB ? await Engine.hashSecret(String(passB)) : (auth.b_pv || auth.a_pv || null);
                                const sidePass = isSideB ? passB : passA;
                                const otherPass = isSideB ? passA : passB;
                                const sidePv = isSideB ? pvB : pvA;
                                const otherPv = isSideB ? pvA : pvB;

                                rec = Engine.lookupRecord({
                                    folder: fName,
                                    side: isSideB ? 'B' : 'A',
                                    name: isSideB ? pB : (isSideA && pA ? pA : username)
                                });

                                // Auto-index to partner_lookup so future logins are instant.
                                // Routing only, never a credential: see lookupRecord.
                                try {
                                    const lKey = Engine.toLookupKey(username);
                                    await firebase.database().ref(`admin_recovery/partner_lookup/${lKey}`).set(rec);
                                    if (pA) {
                                        await firebase.database().ref(`admin_recovery/partner_lookup/${Engine.toLookupKey(pA)}`).set(Engine.lookupRecord({ folder: fName, side: 'A', name: pA }));
                                    }
                                    if (pB) {
                                        await firebase.database().ref(`admin_recovery/partner_lookup/${Engine.toLookupKey(pB)}`).set(Engine.lookupRecord({ folder: fName, side: 'B', name: pB }));
                                    }
                                } catch (idxErr) {}
                                break;
                            }
                        }
                    } catch (mSearchErr) {
                        console.warn("Direct users search note:", mSearchErr.message);
                    }
                }

                if (rec) {
                    targetFolder = rec.folder;
                    side = rec.side || 'A';
                    partnerDisplayName = rec.name || username;
                    folderAuthEmail = rec.authEmail || Engine.toSafeAuthEmail(rec.folder);

                    /* The password is judged by Firebase Auth and nothing else.
                       An older row still carries a PBKDF2 verifier; it is read as a
                       hint about whether the typed password is worth trying, never
                       as the gate, so a stale or missing verifier cannot lock a
                       correct password out of its own vault. */
                    const inputPass = password.trim();
                    const safeInputPass = inputPass.padEnd(6, '0');
                    let verifierSays = null;
                    if (rec.pv) verifierSays = await Engine.verifySecret(inputPass, rec.pv);
                    if (verifierSays !== true && rec.altPv) verifierSays = await Engine.verifySecret(inputPass, rec.altPv);

                    /* Every address this build can derive: the name, the name scoped
                       to the folder, the folder itself, plus whatever an older row
                       recorded. The address is a rule, not a stored secret. */
                    const candidates = [];
                    const addEmail = function (v) { if (v && candidates.indexOf(v) === -1) candidates.push(v); };
                    /* The row already carries the address the account was made
                       with, in `owner`. It is the only address that cannot have
                       drifted, so it is tried before every derived shape. */
                    const ownerRowFor = function (em) { return Engine.rowForEmail(recRows, em); };
                    Engine.ownerAddresses(recRows).forEach(addEmail);
                    Engine.authEmailCandidates(partnerDisplayName || username).forEach(addEmail);
                    Engine.authEmailCandidates((partnerDisplayName || username) + '_' + targetFolder).forEach(addEmail);
                    Engine.authEmailCandidates(targetFolder).forEach(addEmail);
                    if (rec.aname) Engine.authEmailCandidates(rec.aname).forEach(addEmail);
                    if (rec.authEmail) addEmail(rec.authEmail);

                    const personalEmail = candidates[0] || Engine.toSafeAuthEmail(partnerDisplayName || username);
                    const scopedEmail = Engine.toSafeAuthEmail((partnerDisplayName || username) + '_' + targetFolder);
                    let authUid = 'partner_' + targetFolder;
                    let usedAuthEmail = folderAuthEmail;
                    let usedAuthPass = null;
                    let signedInUser = null;
                    let authErrorCode = '';

                    const trySignIn = async (em, pw) => {
                        if (!em || !pw) return null;
                        try {
                            const c = await firebase.auth().signInWithEmailAndPassword(em, pw);
                            if (c && c.user) return { user: c.user, email: em, pass: pw };
                        } catch (e) { authErrorCode = String((e && e.code) || authErrorCode || ''); }
                        return null;
                    };
                    const tryCreate = async (em, pw) => {
                        if (!em || !pw) return null;
                        try {
                            const c = await firebase.auth().createUserWithEmailAndPassword(em, pw);
                            if (c && c.user) return { user: c.user, email: em, pass: pw };
                        } catch (e) {}
                        return null;
                    };

                    // A partner stays signed in on their own device; only the
                    // master's session is tied to the tab. See useTabOnlySession.
                    await Engine.useDeviceSession();
                    let attempt = preAuth ? { user: preAuth.user, email: preAuth.email, pass: safeInputPass } : null;
                    for (let ci = 0; ci < candidates.length && !attempt; ci++) {
                        attempt = await trySignIn(candidates[ci], safeInputPass);
                    }
                    if (!attempt) {
                        /* Make an account only when Firebase says there is none, or
                           when the row's own verifier confirms the password is right
                           and the account is filed under an address this build cannot
                           derive. A wrong password never mints one. */
                        const noAccount = /user-not-found/i.test(authErrorCode);
                        if (noAccount || verifierSays === true) {
                            attempt = await tryCreate(personalEmail, safeInputPass)
                                || await tryCreate(scopedEmail, safeInputPass)
                                || await tryCreate(folderAuthEmail, safeInputPass);
                        }
                    }
                    if (!attempt) {
                        throw new Error("\u274c Invalid Password for " + username + " \ud83d\udd12 / \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d\u0629");
                    }

                    if (attempt && attempt.user) {
                        signedInUser = attempt.user;
                        authUid = attempt.user.uid;
                        usedAuthEmail = attempt.email;
                        usedAuthPass = attempt.pass;
                        /* The password decides the room. If the address that
                           authenticated belongs to another row this name
                           resolved to, that row's folder is the room - not the
                           one this build happened to read first. */
                        const ownerRow = ownerRowFor(attempt.email);
                        if (ownerRow && ownerRow.folder && ownerRow.folder !== targetFolder) {
                            targetFolder = ownerRow.folder;
                            side = ownerRow.side || side;
                            partnerDisplayName = ownerRow.name || partnerDisplayName;
                        }
                    } else {
                        try {
                            const anon = await firebase.auth().signInAnonymously();
                            if (anon && anon.user) {
                                signedInUser = anon.user;
                                authUid = anon.user.uid;
                            }
                        } catch (anonErr) {
                            console.warn("Partner anon fallback note:", anonErr && anonErr.message);
                        }
                    }

                    // Resolve canonical RTDB folder key (handles legacy mixed-case vs lowercase folder nodes)
                    if (signedInUser && targetFolder && targetFolder !== targetFolder.toLowerCase()) {
                        try {
                            const exactSnap = await firebase.database().ref(`users/${targetFolder}/settings`).once('value');
                            if (!exactSnap.exists()) {
                                const lowerSnap = await firebase.database().ref(`users/${targetFolder.toLowerCase()}/settings`).once('value');
                                if (lowerSnap.exists()) {
                                    targetFolder = targetFolder.toLowerCase();
                                }
                            }
                        } catch (e) {}
                    }

                    /* Nothing opens until the vault is confirmed to exist and
                       to be this account's. See _requireVault. */
                    /* The lookup row can name a folder that does not exist - a
                       spelling that was typed once against a room made with
                       another. A missing folder is not the customer's answer, so
                       before refusing them, find the room that actually holds
                       this name: first by the vault's own name on the row, then
                       by this name's own row. */
                    try {
                        targetFolder = await Engine._requireVault(targetFolder);
                    } catch (roomErr) {
                        if (!roomErr || !roomErr.noRoom) throw roomErr;
                        const seen = [String(targetFolder)];
                        const rooms = [];
                        const consider = function (v) {
                            const n = String(v == null ? '' : v).trim();
                            if (n && seen.indexOf(n) === -1) { seen.push(n); rooms.push(n); }
                        };
                        const rowFolderFor = async function (name) {
                            try {
                                const k = Engine.toLookupKey(name);
                                if (!k) return;
                                const snap = await firebase.database().ref(`admin_recovery/partner_lookup/${k}`).once('value');
                                const r = snap.val();
                                if (r && r.folder) consider(r.folder);
                            } catch (e) { /* the row is a hint, never a blocker */ }
                        };
                        if (rec && rec.aname) await rowFolderFor(rec.aname);
                        await rowFolderFor(username);
                        if (rec && rec.name) await rowFolderFor(rec.name);
                        for (let ri = 0; ri < rooms.length; ri++) {
                            try { targetFolder = await Engine._requireVault(rooms[ri]); break; }
                            catch (nextErr) { if (!nextErr || !nextErr.noRoom) throw nextErr; }
                        }
                        if (!rooms.length) throw roomErr;
                        try { await Engine._requireVault(targetFolder); } catch (finalErr) { throw roomErr; }
                    }

                    /* Two different people live in one vault, and this session used
                       to keep only one name, under the field called partnerName:
                       the name of the person who had just signed in. The partner's
                       name is read from the vault itself, so partnerName is the
                       partner and displayName is the person at the keyboard. */
                    let partnerNameForSession = '';
                    try {
                        const vaultSnap = await firebase.database().ref(`users/${targetFolder}`).once('value');
                        const vaultNames = Engine.extractPartnerNames(vaultSnap.val() || {}, targetFolder);
                        partnerNameForSession = (side === 'B' ? vaultNames.p1 : vaultNames.p2) || '';
                        if (partnerNameForSession === partnerDisplayName) partnerNameForSession = '';
                    } catch (nameErr) {
                        console.debug('Partner name for the session skipped:', nameErr && nameErr.message);
                    }

                    /* A preview vault opens for anyone who signs in with one of
                       the couple's names: everything is there to look at and
                       click through, nothing can be changed. Both names typed
                       together is the couple themselves, and that opens it with
                       editing. */
                    const previewMode = Engine.isPreviewVault(targetFolder) && !unlockedPreview;

                    const sessionData = {
                        id: targetFolder,
                        uid: authUid,
                        role: previewMode ? 'guest' : 'user',
                        preview: previewMode,
                        side: side,
                        displayName: partnerDisplayName,
                        partnerName: partnerNameForSession,
                        authEmail: usedAuthEmail,
                        // The four-dot pad on the vault compares against a verifier of the
                        // first four characters, so the password itself is not kept.
                        pinPv: await Engine.hashSecret(String(safeInputPass || inputPass || '').slice(0, 4)),
                        lastLogin: Date.now()
                    };

                    localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(sessionData));
                    localStorage.setItem('userRole', previewMode ? 'guest' : 'user');
                    localStorage.setItem('zekra_partner_side', side);
                    localStorage.setItem('zekra_partner_name', partnerDisplayName);
                    localStorage.setItem('zekra_user_gender', side === 'B' ? 'female' : 'male');
                    await Engine._rememberSignInAddress(targetFolder, usedAuthEmail);

                    // A row written by an older build still carries the sign-in
                    // address and a verifier of the password, on a node anyone can
                    // read without an account. This build needs neither, so the row
                    // drops them the first time its owner signs in.
                    try {
                        const stale = ['pv', 'altPv', 'pass', 'altPass', 'authPass', 'authEmail'];
                        const patch = {};
                        let cleaning = false;
                        stale.forEach(function (k) { if (rec[k] != null) { patch[k] = null; cleaning = true; } });
                        if (cleaning) {
                            await firebase.database().ref(`admin_recovery/partner_lookup/${Engine.toLookupKey(username)}`).update(patch);
                            console.log("🔐 Lookup row cleaned: no address or verifier left on a public node");
                        }
                    } catch (cleanErr) { /* non-critical */ }

                    // One-time migration of the couple's own dual-auth record: the first
                    // time this vault signs in, any plaintext password in dualAuth becomes
                    // a verifier and the plaintext is dropped. Only ever the vault that is
                    // signing in right now, and only when a verifier could be made.
                    try {
                        const dualRef = firebase.database().ref(`users/${targetFolder}/settings/dualAuth`);
                        const dualSnap = await dualRef.once('value');
                        const dual = dualSnap.val() || {};
                        const dualPatch = {};
                        if (dual.a_p != null) {
                            const vA = await Engine.hashSecret(String(dual.a_p));
                            if (vA) { dualPatch.a_pv = vA; dualPatch.a_p = null; }
                        }
                        if (dual.b_p != null) {
                            const vB = await Engine.hashSecret(String(dual.b_p));
                            if (vB) { dualPatch.b_pv = vB; dualPatch.b_p = null; }
                        }
                        if (Object.keys(dualPatch).length) {
                            await dualRef.update(dualPatch);
                            console.log("🔐 Dual-auth record migrated to a password verifier");
                        }
                    } catch (dualMigrateErr) { /* non-critical */ }

                    return { success: true, user: targetFolder, role: previewMode ? 'guest' : 'user', preview: previewMode, side: side, partnerName: partnerDisplayName };
                }
            } catch (lookupErr) {
                /* A vault that is missing, or not this account's, is the answer.
                   Falling through would open a room named after the typed name. */
                if (lookupErr && (lookupErr.noVault || lookupErr.wrongVault)) throw lookupErr;
                if (lookupErr.message && lookupErr.message.includes("Invalid Password")) {
                    throw lookupErr;
                }
                console.warn("Public partner lookup fallback:", lookupErr);
            }

            

            /* The address is either known (the partner lookup carries the one
               the account was made with) or derived. Try the known one first,
               then the canonical rule, then the older shapes, so an account
               made by any earlier build still signs in. */
            const emailCandidates = [];
            const pushEmail = function (v) { if (v && emailCandidates.indexOf(v) === -1) emailCandidates.push(v); };
            /* any row this name resolved to carries the address it was made
               with; that address goes first, before every derived shape */
            Engine.ownerAddresses(recRows).forEach(pushEmail);
            if (typeof folderAuthEmail === 'string' && folderAuthEmail) pushEmail(folderAuthEmail);
            if (lowerUser.includes('@')) pushEmail(lowerUser);
            Engine.authEmailCandidates(lowerUser).forEach(pushEmail);
            /* The name may have arrived mangled. The repaired spelling is where
               the account really is, and the pre-auth step has already proved it
               with this password, so its address goes to the front. */
            const repairedUser = Engine.repairedName(lowerUser);
            if (repairedUser && repairedUser !== lowerUser) Engine.authEmailCandidates(repairedUser).forEach(pushEmail);
            if (preAuth && preAuth.email) { const _i = emailCandidates.indexOf(preAuth.email); if (_i > 0) { emailCandidates.splice(_i, 1); } emailCandidates.unshift(preAuth.email); }
            const email = emailCandidates[0] || (lowerUser + "@zekra.app");
            
            try {
                let cred = null, lastAuthErr = null;
                for (let ci = 0; ci < emailCandidates.length; ci++) {
                    const em = emailCandidates[ci];
                    /* The pre-auth loop has already asked Firebase about every shape
                       of this name's address with this same password. Asking again
                       with the same wrong password turned one auth round-trip into
                       five, and on a phone network five round-trips into the
                       fifteen-second sign-in. Skip what was already asked: the
                       answer cannot change. */
                    if (!preAuth && preTried[em]) { if (preLastErr) lastAuthErr = preLastErr; continue; }
                    try { cred = await firebase.auth().signInWithEmailAndPassword(em, safePass); break; }
                    catch (oneErr) { lastAuthErr = oneErr; }
                }
                if (!cred && !lastAuthErr && preLastErr) lastAuthErr = preLastErr;
                if (!cred) throw (lastAuthErr || new Error('Sign-in failed.'));
                const user = cred.user;
                const role = 'user';

                /* The vault the lookup named, or the name itself when this is a
                   vault whose folder is its name. Never the typed name as a
                   stand-in: that is the empty room. _requireVault confirms it. */
                const sessionId = await Engine._requireVault(targetFolder || username);

                const sessionData = {
                    id: sessionId, uid: user.uid, role: role, lastLogin: Date.now()
                };
                if (side) sessionData.side = side;

                localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(sessionData));
                localStorage.setItem('userRole', 'user');
                await Engine._rememberSignInAddress(sessionId, user.email);
                return { success: true, user: sessionId, role: role, side: side };
            } catch (authError) {
                /* With email-enumeration protection on, a missing account and a wrong
                   password come back as the same answer, so this cannot tell them
                   apart. Inventing an account here is how a mistyped password becomes
                   a new vault, so it does not happen: the person is pointed at the
                   create-account door instead. */
                const code = String(authError && authError.code || '');
                const msg = String(authError && authError.message || '');
                if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || /INVALID_LOGIN_CREDENTIALS/i.test(msg)) {
                    /* Enumeration protection makes a wrong password and an account
                       that does not exist the same answer, so this cannot say which
                       one happened. It used to say the vault did not exist, which
                       sent people whose vault was fine off to create another one.
                       The flag stays noAccount because the caller uses it to keep a
                       customer's typo out of the error center; wrongCredentials is
                       what the screen is allowed to say out loud. */
                    const noAccount = new Error('That name and password did not work.');
                    noAccount.noAccount = true;
                    noAccount.wrongCredentials = true;
                    noAccount.code = 'auth/invalid-credential';
                    throw noAccount;
                }
                throw authError;
            }
        }

        static async logout() {
            try {
                await Promise.race([
                    firebase.auth().signOut(),
                    new Promise(resolve => setTimeout(resolve, 1200))
                ]);
            } catch (e) { /* session may already be cleared */ }
            localStorage.removeItem(Engine.SESSION_KEY);
            sessionStorage.clear();
            try {
                if (window.ZK_OFFLINE && typeof window.ZK_OFFLINE.forget === 'function') {
                    await Promise.race([
                        window.ZK_OFFLINE.forget(),
                        new Promise(resolve => setTimeout(resolve, 1500))
                    ]);
                }
            } catch (e) { /* the copy is best effort; the sign-out is not */ }
            window.location.replace("login.html");
        }

        static getCurrentUser() {
            const raw = localStorage.getItem(Engine.SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        }

        /* One row per device, under the vault's own folder: who signed in, from
           what, and when they were last here. The signed-in vault writes it, so
           the existing rules already allow it; the console reads it as master. */
        static deviceId() {
            try {
                const k = 'zekra_device_id';
                let v = localStorage.getItem(k);
                if (!v) {
                    v = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
                    localStorage.setItem(k, v);
                }
                return v;
            } catch (e) { return 'unknown'; }
        }

        /* Which address belongs to which side, written once.

           A vault approves several addresses per person - the name they signed
           in with, an older one, a Google one - and the first two entries are
           not always the two people. This records, for each side, the address
           that side actually signs in with, so the room can tell who is who
           without guessing from the order of the list.

           It writes only into an empty slot. A slot that already holds an
           address is left alone, even if it differs: overwriting it would let
           one partner claim the other's side and read what was sealed. */
        static recordSideEmail(folder, side, email) {
            try {
                if (!folder || !email || !window.firebase || !firebase.database) return Promise.resolve(false);
                const key = (String(side).toUpperCase() === 'B') ? 'B' : 'A';
                return Engine.secretValue(folder, 'sideEmails').then(function (hit) {
                    const node = (hit && hit.from === 'keys') ? 'vault_keys/' + folder : 'users/' + folder + '/settings';
                    const ref = firebase.database().ref(node + '/sideEmails/' + key);
                    const cur = (hit && hit.value) ? hit.value[key] : null;
                    if (cur && String(cur).toLowerCase() === String(email).toLowerCase()) return true;
                    if (cur) return false;
                    return ref.set(email).then(function () { return true; });
                }).catch(function () { return false; });
            } catch (e) { return Promise.resolve(false); }
        }

        /* Which room this account belongs to, written by the account itself.

           `accounts/<uid>/vaultId` is the one node an account can read back
           about itself without being the master, and the rules only accept a
           folder that already names this account's address. That makes it the
           only signal a join page has for "this account is already in a room",
           and it is what stops the same person from opening a second room under
           a new spelling of their own name. Best effort: a refusal here costs
           nothing, because the join itself is already done. */
        static recordRoomPointer(folder) {
            try {
                if (!folder || !window.firebase || !firebase.database) return Promise.resolve(false);
                const u = firebase.auth().currentUser;
                if (!u || !u.uid) return Promise.resolve(false);
                return firebase.database().ref('accounts/' + u.uid + '/vaultId').set(String(folder))
                    .then(function () { return true; }, function () { return false; });
            } catch (e) { return Promise.resolve(false); }
        }

        static recordSession(folder, side) {
            try {
                if (!folder || !window.firebase || !firebase.database) return Promise.resolve(false);
                const u = firebase.auth().currentUser;
                if (!u) return Promise.resolve(false);

                /* One row per device, written by whoever is signed in. */
                const write = function () {
                    const ua = navigator.userAgent || '';
                    const device = /iPhone|iPad|iPod/.test(ua) ? 'iPhone'
                        : (/Android/.test(ua) ? 'Android'
                        : (/Macintosh/.test(ua) ? 'Mac'
                        : (/Windows/.test(ua) ? 'Windows' : 'Browser')));
                    const platform = /iPhone|iPad|iPod/.test(ua) ? 'iOS'
                        : (/Android/.test(ua) ? 'Android'
                        : (/Macintosh|Mac OS X/.test(ua) ? 'macOS'
                        : (/Windows/.test(ua) ? 'Windows'
                        : (/Linux/.test(ua) ? 'Linux' : 'unknown'))));
                    const now = Date.now();
                    const sideKey = String(side || 'A').toUpperCase() === 'B' ? 'B' : 'A';
                    return firebase.database().ref('users/' + folder + '/sessions/' + Engine.deviceId()).update({
                        at: now,
                        lastSeen: now,
                        side: sideKey,
                        device: device,
                        platform: platform,
                        ua: ua.slice(0, 120),
                        email: u.email || ''
                    }).then(function () { return Engine.recordSideEmail(folder, sideKey, u.email); })
                      .then(function () { return Engine.recordRoomPointer(folder); })
                      .then(function () { return true; }).catch(function () { return false; });
                };

                /* A master session belongs in a room only if that room lists the
                   master's address. Reading a customer's room as the master is
                   not one of the couple's devices, and it left
                   admin_zekra_9454@zekra.com in their device list, where they
                   read it on their own Account page - device, side and address.
                   But the master is also a partner in his own room, and that
                   room lists his address, so his own phone keeps being recorded
                   there: a man looking at his own devices must see his own
                   phone. An unreadable list means no row, because the only way
                   to be sure it is his room is to read it. The fallback address
                   is checked too, since MASTER_EMAIL is read from the database
                   and may not have arrived yet when this runs. */
                if (u.email && (u.email === Engine.MASTER_EMAIL || u.email === Engine.MASTER_EMAIL_FALLBACK)) {
                    return Engine.secretEmails(folder)
                        .then(function (em0) {
                            const em = em0 || {};
                            const me = String(u.email).toLowerCase();
                            const listed = Object.keys(em).some(function (k) {
                                return String(em[k] || '').toLowerCase() === me;
                            });
                            return listed ? write() : false;
                        })
                        .catch(function () { return false; });
                }
                return write();
            } catch (e) { return Promise.resolve(false); }
        }

        static setActiveUID(uid) {
            sessionStorage.setItem('zekra_master_view_uid', uid);
        }

        static setOverride(bool) {
            sessionStorage.setItem('zekra_admin_override', bool ? 'true' : 'false');
        }

        static isOverride() {
            // The override flag lets the master look through another vault's door.
            // A flag on its own is not permission, so it only counts for the master.
            if (!Engine.isMaster()) return false;
            return sessionStorage.getItem('zekra_admin_override') === 'true';
        }

        static getCurrentRole() {
            if (Engine.isMaster()) return 'master';
            const user = Engine.getCurrentUser();
            return user ? user.role : 'user';
        }

        static checkSession(redirectIfFail = true) {
            const urlParams = new URLSearchParams(window.location.search);
            const directUID = urlParams.get('v');
            const adminEdit = urlParams.get('admin_edit');

            if (directUID) {
                const targetSide = urlParams.get('side');
                const targetName = urlParams.get('n');

                // A vault id in a link is not a credential. If this browser is already
                // signed in to that vault the link just refreshes the side and the name.
                // Otherwise the vault has to be earned first, in _claimLinkedVault.
                const already = Engine.getCurrentUser();
                const sameVault = !!(already && String(already.id) === String(directUID));
                if (!sameVault) {
                    /* The query string stays on the URL until the vault is either
                       claimed or refused. It used to be stripped right here, and
                       a card tap that had to go through sign-in arrived at
                       login.html with nothing on it: no vault, no name, no side.
                       _claimLinkedVault now hands all of that to the sign-in
                       page, so it has to still be there to hand over. */
                    Engine._claimLinkedVault(directUID, { adminEdit: adminEdit, targetSide: targetSide, targetName: targetName }, redirectIfFail);
                    return true;
                }

                // If the URL has a side parameter, it is an NFC link intended for a user.
                const role = (adminEdit === 'true' || (!targetSide && Engine.isMaster())) ? 'master' : 'user';
                
                const sessionData = {
                    id: directUID, 
                    uid: directUID, 
                    role: role, 
                    lastLogin: Date.now()
                };
                
                if (targetSide) {
                    sessionData.side = targetSide.toUpperCase();
                    localStorage.setItem('zekra_partner_side', sessionData.side);
                    localStorage.setItem('zekra_user_gender', sessionData.side === 'B' ? 'female' : 'male');
                }
                if (targetName) {
                    /* the name on the link is the person arriving, so it is the
                       display name; the partner's name is read from the vault
                       when the room opens, not guessed from a link */
                    sessionData.displayName = targetName;
                    localStorage.setItem('zekra_partner_name', targetName);
                }
                
                localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(sessionData));
                
                if (adminEdit === 'true') sessionStorage.setItem('zekra_admin_override', 'true');
                /* the master arriving by a vault link wants that vault, not the
                   console drawn over it, so remember which one the link named */
                if (Engine.isMaster()) {
                    try { sessionStorage.setItem('zekra_master_view_uid', String(directUID)); } catch (e) { }
                }
                
                // Strip the param for a clean experience
                window.history.replaceState({}, document.title, window.location.pathname);
                return true;
            }
            const session = localStorage.getItem(Engine.SESSION_KEY);
            if (!session) {
                if (redirectIfFail) {
                    /* a card tap that lands here still knows which card it is,
                       and the sign-in page is told */
                    const card = Engine.cardLink();
                    window.location.href = Engine.loginUrlWithCard('login.html', card.folder, card.side, card.name);
                }
                return false;
            }
            // Older sessions still carry the password they were signed in with.
            // Turn it into a four-digit verifier once, then drop it.
            Engine._dropStoredPassword();
            // A local session is a note, not a credential: check that Firebase Auth
            // really has somebody signed in, and go back to sign-in if it does not.
            Engine._verifyAuth(redirectIfFail);
            return true;
        }

        /**
         * A vault link (?v=<vault id>) used to write a session for whatever id the URL
         * carried, so any vault id was a way in. Now the vault has to be one this
         * browser is entitled to: the master, or an account the vault already lists.
         * Nothing is written until that is known.
         */
        static async _claimLinkedVault(vaultId, opts, redirectIfFail) {
            const o = opts || {};
            try {
                const user = await Engine._waitForInitialAuth(4000);
                let allowed = false;
                if (user && user.email) {
                    if (Engine.MASTER_EMAIL && user.email === Engine.MASTER_EMAIL) {
                        allowed = true;
                    } else {
                        try {
                            const emails = await Engine.secretEmails(vaultId);
                            allowed = Object.keys(emails).some(function (k) { return emails[k] === user.email; });
                            /* the owner's own sign-in is when the room's secret keys
                               move to their own node; in the background, once, and a
                               no-op until the rules open that node */
                            if (allowed && String(emails.a || '').toLowerCase() === String(user.email || '').toLowerCase()) {
                                Engine.migrateSecretKeys(vaultId).catch(function () { });
                            }
                        } catch (readErr) { allowed = false; }
                    }
                }
                if (!allowed) {
                    console.warn("🛡️ Vault link refused: this account is not in that vault");
                    /* a vault link is not a credential: say that on the way out
                       instead of showing a password box with no explanation, and
                       keep the card's vault, side and name on the URL so the
                       sign-in page can put the person back on their own vault */
                    if (redirectIfFail) window.location.replace(Engine.loginUrlWithCard('login.html?from=vault', vaultId, o.targetSide, o.targetName));
                    return false;
                }
                const role = (o.adminEdit === 'true' || (!o.targetSide && Engine.isMaster())) ? 'master' : 'user';
                const sessionData = { id: vaultId, uid: (user && user.uid) || vaultId, role: role, lastLogin: Date.now() };
                if (o.targetSide) {
                    sessionData.side = String(o.targetSide).toUpperCase();
                    localStorage.setItem('zekra_partner_side', sessionData.side);
                    localStorage.setItem('zekra_user_gender', sessionData.side === 'B' ? 'female' : 'male');
                }
                if (o.targetName) {
                    sessionData.displayName = o.targetName;
                    localStorage.setItem('zekra_partner_name', o.targetName);
                }
                localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(sessionData));
                if (o.adminEdit === 'true') sessionStorage.setItem('zekra_admin_override', 'true');
                if (Engine.isMaster()) {
                    try { sessionStorage.setItem('zekra_master_view_uid', String(vaultId)); } catch (e) { }
                }
                if (window.location && typeof window.location.reload === 'function') window.location.reload();
                return true;
            } catch (e) {
                if (redirectIfFail) window.location.replace(Engine.loginUrlWithCard('login.html', vaultId, o.targetSide, o.targetName));
                return false;
            }
        }

        /**
         * Sessions written before this change kept the login password so a tab could
         * sign itself back in. Nothing needs it any more: Firebase Auth keeps its own
         * session. Convert what is there into a PIN verifier and delete the password.
         */
        static async _dropStoredPassword() {
            const session = Engine.getCurrentUser();
            if (!session || (session.authPass == null && session.pass == null)) return;
            try {
                if (!session.pinPv) {
                    const pin = String(session.authPass || session.pass || '').slice(0, 4);
                    if (pin) session.pinPv = await Engine.hashSecret(pin);
                }
                delete session.authPass;
                delete session.pass;
                localStorage.setItem(Engine.SESSION_KEY, JSON.stringify(session));
                console.log("🔐 Session no longer carries a password");
            } catch (e) { /* try again on the next load */ }
        }

        /**
         * If Firebase Auth has nobody signed in, this tab cannot read the vault, so
         * it goes back to sign-in instead of sitting behind the loading cover on an
         * empty page. Silent when Auth is fine, which is the normal case.
         */
        static async _verifyAuth(redirectIfFail) {
            try {
                /* A browser that already holds a session is not signed out.
                   WebKit can take well over four seconds to hand back the
                   Firebase user after a card's own sign-in, and bouncing on
                   that guess is what put a customer on the sign-in page. Wait
                   longer when this tab carries a session, and if the user still
                   has not arrived, leave the page alone: the room's own reads
                   retry when Auth catches up. */

                const holdsSession = !!Engine.getCurrentUser();
                const user = await Engine._waitForInitialAuth(holdsSession ? 20000 : 4000);
                if (!user && holdsSession) {
                    /* the session record outlived the sign-in. Leaving the room
                       on its "try again" card would loop: try again reloads,
                       finds the same record, and waits again. A person who
                       needs to sign in gets the card that says so and offers
                       the button. */
                    try {
                        if (window.ZKSafety && ZKSafety.showRetry) ZKSafety.showRetry({ reason: 'signed-out' });
                    } catch (e) { }
                    return false;
                }
                if (user) return true;
                if (!redirectIfFail) return false;
                const path = (window.location && window.location.pathname) || '';
                if (/login\.html$/.test(path)) return false;
                // A master tab may still be mid-flight with a password it holds in memory.
                if (Engine._sessionMasterPass && Engine.MASTER_EMAIL) return false;
                console.warn("🛡️ No Firebase Auth session: returning to sign-in");
                const card = Engine.cardLink();
                window.location.replace(Engine.loginUrlWithCard('login.html', card.folder, card.side, card.name));
                return false;
            } catch (e) { return false; }
        }

        /* a Firebase uid: long, no spaces, letters and digits only */
        static _looksLikeVaultId(v) {
            const t = String(v || '').trim();
            return /^[A-Za-z0-9]{20,}$/.test(t);
        }

        static _cleanPartnerName(val) {
            if (!val) return '';
            const s = String(val).trim();
            if (!s) return '';
            const low = s.toLowerCase();
            if (/^(parent\s*[ab]|partner\s*[ab]?|soulmate|soulmates|vault|guest|user|undefined|null)$/.test(low)) return '';
            return s;
        }

        static extractPartnerNames(vaultNode, fallbackUid = '') {
            const v = vaultNode || {};
            const s = v.settings || {};
            const auth = s.dualAuth || {};
            const idn = v.identity || {};
            const d = v.data || {};
            const cfg = v.config || {};

            /* The room shows one name per person. settings.partnerA/B is that
               name; dualAuth.a_u/b_u is the full name the person typed, which
               is their identity and what signs them in. Vaults made before the
               two were split stored the same string in both, so preferring the
               display field changes nothing for them. */
            let p1 = Engine._cleanPartnerName(idn.parentA)
                || Engine._cleanPartnerName(s.partnerA)
                || Engine._cleanPartnerName(auth.a_u)
                || Engine._cleanPartnerName(d.parentA_name)
                || Engine._cleanPartnerName(d.y_n);

            let p2 = Engine._cleanPartnerName(idn.parentB)
                || Engine._cleanPartnerName(s.partnerB)
                || Engine._cleanPartnerName(auth.b_u)
                || Engine._cleanPartnerName(d.parentB_name)
                || Engine._cleanPartnerName(d.m_n);

            const titleRaw = idn.mainTitle || cfg.mainTitle || d.n || s.partnerName || '';
            if ((!p1 || !p2) && titleRaw) {
                const parts = String(titleRaw).split(/\s*(?:&|♥|♡|\+|\band\b|و)\s*/i).map(Engine._cleanPartnerName).filter(Boolean);
                if (!p1 && parts[0]) p1 = parts[0];
                if (!p2 && parts[1]) p2 = parts[1];
            }

            /* A vault id is not a person's name. It used to be passed in here
               as a last resort and printed on the shared page, which showed a
               Firebase id where a partner's name belongs. */
            if (!p1 && fallbackUid && !Engine._looksLikeVaultId(fallbackUid)) {
                const fbParts = String(fallbackUid).split(/\s*(?:&|\+)\s*/).map(Engine._cleanPartnerName).filter(Boolean);
                if (fbParts[0]) p1 = fbParts[0];
                if (!p2 && fbParts[1]) p2 = fbParts[1];
            }

            return {
                p1: p1 || 'My Love',
                p2: p2 || 'Beloved'
            };
        }

        static async initSystem() {
            const user = Engine.getCurrentUser();
            if (!user || user.role === 'master') return { partnerName: "Master HQ", p1: "Master", p2: "Admin", locked: false };
            try {
                const snap = await firebase.database().ref(`users/${user.id}`).once('value');
                const vaultNode = snap.val() || {};
                const s = vaultNode.settings || {};
                const names = Engine.extractPartnerNames(vaultNode, user.id);
                return { 
                    partnerName: s.partnerName || `${names.p1} & ${names.p2}`, 
                    p1: names.p1, 
                    p2: names.p2, 
                    locked: !!s.locked 
                };
            } catch (e) { 
                console.debug("initSystem: settings read skipped (no permission or offline)"); 
                return { partnerName: "Soulmates", p1: "My Love", p2: "Beloved", locked: false }; 
            }
        }

        static async getPartnerData() {
            const user = Engine.getCurrentUser();
            if (!user) return { me: "Guest", partner: "Beloved" };
            const data = await Engine.initSystem();
            const side = (user.side || '').toUpperCase();
            const isP1 = side ? (side === 'A') : (user.id.toLowerCase() === String(data.p1 || '').toLowerCase());
            return { me: isP1 ? data.p1 : data.p2, partner: isP1 ? data.p2 : data.p1, p1: data.p1, p2: data.p2 };
        }

        static async getCards() {
            const user = Engine.getCurrentUser();
            if (!user) return {};
            const uid = Engine.getActiveUID();
            const snap = await firebase.database().ref(`users/${uid}/cards`).once('value');
            const allCards = snap.val() || {};
            const sessionID = window.ZEKRA_SESSION_ID || 'global';
            const isolated = {};
            for (const [id, data] of Object.entries(allCards)) {
                if (id.includes(sessionID) || data.status === 'ordered') isolated[id] = data;
            }
            return isolated;
        }

        static async saveCard(id, updates) {
            const user = Engine.getCurrentUser();
            if (!user) return;
            const uid = Engine.getActiveUID();
            const sessionID = window.ZEKRA_SESSION_ID || 'global';
            const isolatedId = id.includes(sessionID) ? id : `${sessionID}_${id}`;
            await firebase.database().ref(`users/${uid}/cards/${isolatedId}`).update(updates);
        }

        static async testConnection() {
            return new Promise(r => {
                firebase.database().ref('.info/connected').on('value', s => r(s.val() === true));
                setTimeout(() => r(false), 15000); // Increased timeout to 15 seconds for slower networks
            });
        }

        static async adminGetCouples() {
            if (!Engine.isMaster()) throw new Error("Denied");
            const snap = await firebase.database().ref('users').once('value');
            return snap.val() || {};
        }

        static listenToCouples(callback) {
            if (!Engine.isMaster()) return;
            firebase.database().ref('users').on('value', snap => {
                callback(snap.val() || {});
            });
        }

        static listenToVault(uid, callback) {
            if (!uid) return;
            const attach = () => {
                const ref = firebase.database().ref(`users/${uid}`);
                ref.on('value', snap => {
                    /* an empty snapshot and a failed read are two different
                       things, and the room has to tell them apart: it passes
                       what it saw and whether the read itself went through */
                    callback(snap.val(), { exists: snap.exists(), error: null });
                }, err => {
                    console.warn("listenToVault error:", err && err.message);
                    /* A refused or failed read used to stop at this line, and
                       the page went on to draw a default room over a vault it
                       had never seen. The caller hears about it now and shows
                       a calm retry instead. */
                    callback(null, { exists: false, error: (err && err.code) || 'read-failed' });
                });
            };
            Engine.ensureAuth(uid).then(attach).catch(attach);
        }

        static async markActivated(uid) {
            if (!uid) return;
            try {
                await Engine.ensureAuth(uid);
                const ref = firebase.database().ref(`users/${uid}/settings/isActivated`);
                const snap = await ref.once('value');
                if (!snap.val()) {
                    await ref.set(true);
                    await firebase.database().ref(`users/${uid}/settings/activatedAt`).set(firebase.database.ServerValue.TIMESTAMP);
                    // Log the activation event
                    await firebase.database().ref('master_logs/activations').push({
                        uid: uid,
                        timestamp: firebase.database.ServerValue.TIMESTAMP,
                        event: "First-Time Card Activation"
                    });
                }
            } catch (e) {
                console.warn("markActivated skipped:", e && e.message);
            }
        }

        static async updateMasterConfig(u, e) {
            // Only the public identity is stored. The master password lives in Firebase
            // Authentication and is changed there (or with currentUser.updatePassword).
            if (!Engine.isMaster()) throw new Error("Permission Denied");
            const payload = { u: u, updatedAt: firebase.database.ServerValue.TIMESTAMP };
            if (e && String(e).includes('@')) payload.e = String(e).trim();
            await firebase.database().ref('admin_config/master').update(payload);
            return true;
        }

        static async generateNfcToken(uid) {
            if (!Engine.isMaster()) throw new Error("Denied");
            /* The vault goes into the token, so a card names its own vault with no
               lookup table and no readable customer list: <folder>.<random>. The
               random half is the secret; the folder is already on the card. */
            const bytes = new Uint8Array(16);
            try { crypto.getRandomValues(bytes); }
            catch (e) { for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256); }
            let rand = '';
            for (let i = 0; i < bytes.length; i++) rand += ('0' + bytes[i].toString(16)).slice(-2);
            const token = String(uid).replace(/[.#$/\[\]]/g, '_') + '.' + rand;
            await firebase.database().ref(`users/${uid}/settings/nfcToken`).set(token);
            return token;
        }

        /**
         * What a card link carries, and nothing more.
         *
         * A card used to be a key: loginWithToken() walked the whole /users tree,
         * found the vault whose nfcToken matched, and handed out a session with no
         * password. The rules stopped that read (the customer list is master-only
         * now), and a session from a token was the wrong shape anyway, because a
         * card can be photographed. A card is an identifier: it names the vault
         * and the person on it, the sign-in page fills the name in for them, and
         * the password still opens the vault.
         */
        static cardLink() {
            const out = { folder: '', name: '', side: '', token: '' };
            try {
                const p = new URLSearchParams(window.location.search);
                out.folder = String(p.get('v') || '').trim();
                out.name = String(p.get('n') || '').trim();
                out.side = String(p.get('side') || '').trim().toUpperCase();
                out.token = String(p.get('t') || '').trim();
            } catch (e) { }
            return out;
        }

        /**
         * The card's own parameters, ready to hang on a URL.
         *
         * A card is an identifier, not a key, so a tap on a phone that is not
         * signed in has to pass through sign-in. Whatever the page knows about
         * the card goes with it, so the sign-in page can name the vault, fill in
         * the name, and put the person back on the vault the card named.
         */
        static cardQuery(folder, side, name) {
            const bits = [];
            const f = String(folder || '').trim();
            const s = String(side || '').trim().toUpperCase();
            const n = String(name || '').trim();
            if (f) bits.push('v=' + encodeURIComponent(f));
            if (s === 'A' || s === 'B') bits.push('side=' + s);
            if (n) bits.push('n=' + encodeURIComponent(n));
            return bits.join('&');
        }

        static loginUrlWithCard(base, folder, side, name) {
            const q = Engine.cardQuery(folder, side, name);
            if (!q) return base;
            return base + (base.indexOf('?') > -1 ? '&' : '?') + q;
        }

        /**
         * The vaults that are a shop window rather than a couple's own room.
         *
         * A preview vault is a real vault with real content in it, opened for a
         * customer to look at before buying. One of the couple's names opens it
         * read only - look and click through, change nothing. Typing both names
         * together is the couple themselves arriving, and that opens it with
         * editing. One shared name therefore shows the shop window; the two
         * names together are the key, and only the owner knows to type them.
         */
        static PREVIEW_VAULTS = { 'test': ['Layla', 'Amir'] };

        static previewNames(folder) {
            const key = String(folder == null ? '' : folder).trim().toLowerCase();
            return key && Object.prototype.hasOwnProperty.call(Engine.PREVIEW_VAULTS, key)
                ? Engine.PREVIEW_VAULTS[key] : null;
        }

        static isPreviewVault(folder) {
            return !!Engine.previewNames(folder);
        }

        /* Both names, in either order, whatever is between them. */
        static typedBothPreviewNames(typed, folder) {
            const names = Engine.previewNames(folder);
            if (!names || names.length < 2) return false;
            const hay = ' ' + String(typed == null ? '' : typed).trim().toLowerCase().replace(/\s+/g, ' ') + ' ';
            return names.every(function (n) { return hay.indexOf(String(n).trim().toLowerCase()) > -1; });
        }

        /* Which preview vault a "both names" sign-in belongs to, and the one name
           to sign in with: the two-name string is not an address, the partner's
           name is. */
        static previewUnlock(typed) {
            const keys = Object.keys(Engine.PREVIEW_VAULTS);
            for (let i = 0; i < keys.length; i++) {
                if (Engine.typedBothPreviewNames(typed, keys[i])) {
                    return { folder: keys[i], asName: Engine.PREVIEW_VAULTS[keys[i]][0] };
                }
            }
            return null;
        }

        static resolveCardLink(link) {
            const card = link || Engine.cardLink();
            const out = {
                folder: card.folder || '',
                name: card.name || '',
                side: (card.side === 'A' || card.side === 'B') ? card.side : '',
                token: card.token || '',
                resolved: false
            };
            /* a token minted by this build carries its own vault: <folder>.<random> */
            if (!out.folder && out.token && out.token.indexOf('.') > 0) {
                out.folder = out.token.split('.')[0];
            }
            out.resolved = !!(out.folder || out.name);
            return out;
        }

        /* Kept so an older caller still gets an answer instead of a crash. It
           never writes a session: a card names a vault, the password opens it. */
        static async loginWithToken(token) {
            const card = Engine.resolveCardLink({ folder: '', name: '', side: '', token: String(token || '') });
            return {
                success: false,
                needsSignIn: true,
                folder: card.folder || '',
                name: card.name || '',
                side: card.side || ''
            };
        }

        static async provisionPair(u1, p1, u2, p2, linkAuth, startDate) {
            if (!Engine.isMaster()) throw new Error("Denied");
            const taken = await Engine.isIdentityTaken(u1, u1, u2);
            if (taken) throw new Error(Engine.identityTakenMessage(taken, u1 + ' / ' + u2));
            const secondary = firebase.initializeApp(firebaseConfig, "Secondary");
            try {
                const email = u1.toLowerCase() + "@zekra.app";
                const cred = await secondary.auth().createUserWithEmailAndPassword(email, p1.padEnd(6, '0'));
                
                // Initialize Dual-Auth Identities
                const dualAuth = {
                    a_u: u1,
                    // Verifiers, not passwords. Firebase Auth above already holds p1.
                    a_pv: await Engine.hashSecret(String(p1)),
                    b_u: u2 || "",
                    b_pv: await Engine.hashSecret(String(p2 || p1))
                };

                await firebase.database().ref(`users/${u1.toLowerCase()}`).set({
                    u: u1,
                    uid: cred.user.uid,
                    role: 'user',
                    created: Date.now(),
                    settings: {
                        partnerA: u1,
                        partnerB: u2 || "Partner",
                        locked: false,
                        dualAuth: dualAuth,
                        sd: startDate || ""
                    }
                });
            } catch (e) { console.warn("Provisioning issue", e); }
            await secondary.delete();
        }

        /**
         * Opens the vault an invitation asked for. The invitation carries the two
         * names and the vault name; the couple signs in with their own name and the
         * vault name, so nothing has to be handed over out of band.
         *
         * The invitation is only marked done after the vault is verified to exist,
         * because provisioning reports its own failures quietly: a spent token with
         * no vault behind it would leave the friend with a dead link.
         */

        static async createVaultFromInvite(token) {
            /* The two-link model: each person leaves a claim under the invite token
               (their name and a verifier for their password, never the password),
               and the vault is built once both claims exist. The vault gets an id
               of its own, made from the token, so it never changes when they rename
               it; the name "<A> and <B>" is only the label they see. */
            if (!Engine.isMaster()) throw new Error('Only the master can open an invited vault.');
            if (!(await Engine.ensureMasterAuth())) {
                throw new Error('Sign in again as the master. Opening an invited vault needs your signed-in session, and this tab has lost it.');
            }
            const key = String(token || '').replace(/[^A-Za-z0-9]/g, '');
            if (!key) throw new Error('That invitation link is not valid.');
            const ref = firebase.database().ref('invites/' + key);
            const snap = await ref.once('value');
            const inv = snap.val();
            if (!inv) throw new Error('That invitation was not found.');
            if (inv.state === 'done') throw new Error('That vault is already open.');

            const claims = inv.claims || {};
            let a = claims.A, b = claims.B;
            let legacySingle = false;
            if (!a || !b) {
                /* an older single claim still works: one person, partner named by hand */
                const c = inv.claim || {};
                if (c.him && c.partner && c.pv && c.uid) {
                    a = { him: c.him, pv: c.pv, uid: c.uid };
                    b = { him: c.partner, pv: c.pv, uid: c.uid };
                    legacySingle = true;
                }
            }
            if (!a || !b) throw new Error('Both people have not finished their part yet.');
            /* Two claims carrying one account are one person on both sides, not a
               couple: that is how a vault gets named "Yassen and Yassen". The
               older single-claim shape above shares its uid on purpose, so it is
               left alone. The same name spelled differently is the same person
               too: "Mohammed" and "Mohamed" on one invitation are one person
               standing on both sides, not a couple. */
            if (!legacySingle && a.uid && b.uid && a.uid === b.uid) {
                throw new Error('Both names on this invitation belong to one account. Send the second link to the other person.');
            }
            const nameA = String(a.him || '').trim();
            const nameB = String(b.him || '').trim();
            if (!nameA || !nameB) throw new Error('One of the two names is missing.');
            if (!legacySingle && window.AthrNames && window.AthrNames.same(nameA, nameB)) {
                throw new Error('Both names on this invitation belong to one account. Send the second link to the other person.');
            }
            if (!a.pv || !b.pv) throw new Error('One of the two has not chosen a password yet.');

            const folder = 'v' + key;
            /* The room shows one name per person, the first name; the full name
               stays the identity in dualAuth. Same rule as the invite page, so a
               vault built by the console and a vault built by the two of them
               look the same in the room. */
            const firstA = Engine.cleanName(nameA).split(' ')[0] || nameA;
            const firstB = Engine.cleanName(nameB).split(' ')[0] || nameB;
            const vaultName = firstA + ' and ' + firstB;
            /* the address rule every other page uses; the local copy here used
               to keep Arabic letters, which is not an address Firebase accepts */
            const mailOf = function (n) { return Engine.authEmailFor(n); };

            const taken = await Engine.isIdentityTaken(folder, nameA, nameB, b.uid || a.uid);
            if (taken === 'folder') throw new Error('That vault already exists (' + folder + ').');
            if (taken) throw new Error(Engine.identityTakenMessage(taken, nameA + ' / ' + nameB));

            /* Both people already made their own Firebase Auth account and left
               only a verifier behind, so no password is written here or anywhere
               else: this writes the vault node and nothing more. No role field:
               the rules refuse a write that carries one. */
            await firebase.database().ref('users/' + folder).set({
                u: vaultName,
                uid: b.uid || a.uid,
                created: Date.now(),
                data: {
                    n: vaultName,
                    w: Engine.bornInArabic([a && a.lang, b && b.lang]) ? '\u062d\u0643\u0627\u064a\u062a\u0646\u0627 \u062a\u0628\u062f\u0623 \u0645\u0646 \u0647\u0646\u0627.' : 'Our story starts here.',
                    bg: '#FCE4EC',
                    coins: 0
                },
                settings: {
                    ownerUid: b.uid || a.uid,
                    vaultName: vaultName,
                    partnerA: firstA,
                    partnerB: firstB,
                    partnerAFull: nameA,
                    partnerBFull: nameB,
                    locked: false,
                    sd: '',
                    dualAuth: { a_u: nameA, b_u: nameB },
                    authEmails: {
                        a: mailOf(nameA),
                        b: mailOf(nameB),
                        google: mailOf(nameB),
                        googleB: mailOf(nameA)
                    }
                }
            });

            const check = await firebase.database().ref('users/' + folder).once('value');
            if (!check.val()) throw new Error('The vault was not written. The invitation is still open; try again.');
            await ref.child('state').set('done');
            await ref.child('doneAt').set(Date.now());
            return { folder: folder, vaultName: vaultName, nameA: nameA, nameB: nameB };
        }

        static async createNewUser(username, password) {
            if (!Engine.isMaster()) throw new Error("Unauthorized");
            const taken = await Engine.isIdentityTaken(username, username, "");
            if (taken) throw new Error(Engine.identityTakenMessage(taken, username));
            const lowerUser = username.toLowerCase();
            const email = lowerUser.includes('@') ? lowerUser : `${lowerUser}@zekra.app`;
            const secondary = firebase.initializeApp(firebaseConfig, "Secondary_" + Date.now());
            try {
                const cred = await secondary.auth().createUserWithEmailAndPassword(email, password);
                await firebase.database().ref(`users/${username.toLowerCase()}`).set({
                    u: username,
                    uid: cred.user.uid,
                    role: 'user',
                    created: Date.now(),
                    data: {
                        n: username,
                        w: Engine.bornInArabic() ? '\u0647\u0646\u0627 \u0628\u062f\u0623\u062a \u062d\u0643\u0627\u064a\u062a\u0646\u0627.' : "Welcome to your new Sanctuary.",
                        bg: "#FCE4EC",
                        coins: 100
                    },
                    settings: {
                        locked: false,
                        // Which Firebase Auth accounts own this folder (used by the
                        // database rules to keep every vault private).
                        authEmails: {
                            a: Engine.toSafeAuthEmail(username),
                            c: Engine.toSafeAuthEmail(username + '_' + lowerUser),
                            f: email
                        },
                        dualAuth: {
                            a_u: username,
                            a_pv: await Engine.hashSecret(String(password)),
                            b_u: "Partner",
                            b_pv: await Engine.hashSecret(String(password))
                        }
                    }
                });
                // 6. Register in Public Partner Lookup (admin_recovery/partner_lookup)
                try {
                    const keyUser = Engine.toLookupKey(username);
                    if (keyUser) {
                        const ownerEmail = (firebase.auth().currentUser && firebase.auth().currentUser.email) || null;
                        const rec = Engine.lookupRecord({ folder: lowerUser, side: 'A', name: username, aname: username, owner: ownerEmail });
                        await firebase.database().ref(`admin_recovery/partner_lookup/${keyUser}`).set(rec);
                    }
                } catch(e) {
                    console.warn("Could not index partner lookup:", e.message);
                }
                return true;
            } catch (e) {
                console.error("User creation failed", e);
                throw e;
            } finally {
                await secondary.delete();
            }
        }

        static async createNewFolderAccount(folderName, userA, passA, userB, passB) {
            if (!Engine.isMaster()) throw new Error("Unauthorized");
            const taken = await Engine.isIdentityTaken(folderName, userA, userB);
            if (taken) throw new Error(Engine.identityTakenMessage(taken, userA + ' / ' + userB));
            const lowerFolder = folderName.toLowerCase();
            const email = Engine.toSafeAuthEmail(folderName);
            const secondary = firebase.initializeApp(firebaseConfig, "Secondary_" + Date.now());
            try {
                // 1. Pad passwords to at least 6 characters (Firebase requirement)
                const safePassA = passA.padEnd(6, '0');
                const safePassB = passB.padEnd(6, '0');

                // 2. Create the Auth account for the folder
                let folderUid = 'folder_' + Date.now();
                try {
                    const cred = await secondary.auth().createUserWithEmailAndPassword(email, safePassA);
                    if (cred && cred.user) folderUid = cred.user.uid;
                    await secondary.auth().signOut();
                } catch (e) {
                    console.warn("Folder Auth creation note:", e.message);
                }
                
                // 3. Create the Auth account for Partner A
                try {
                    await secondary.auth().createUserWithEmailAndPassword(Engine.toSafeAuthEmail(userA), safePassA);
                    await secondary.auth().signOut();
                } catch (e) { console.warn("Partner A Auth creation skipped:", e.message); }
                
                // 4. Create the Auth account for Partner B
                try {
                    await secondary.auth().createUserWithEmailAndPassword(Engine.toSafeAuthEmail(userB), safePassB);
                    await secondary.auth().signOut();
                } catch (e) { console.warn("Partner B Auth creation skipped:", e.message); }

                // 5. Save to Database
                await firebase.database().ref(`users/${lowerFolder}`).set({
                    u: folderName,
                    uid: folderUid,
                    role: 'user',
                    created: Date.now(),
                    groupId: lowerFolder,
                    data: {
                        n: (userA && userB) ? `${userA} & ${userB}` : folderName,
                        w: Engine.bornInArabic() ? '\u0647\u0646\u0627 \u0628\u062f\u0623\u062a \u062d\u0643\u0627\u064a\u062a\u0646\u0627.' : "Welcome to your new Sanctuary.",
                        bg: "#FCE4EC",
                        coins: 100
                    },
                    settings: {
                        locked: false,
                        partnerA: userA,
                        partnerB: userB,
                        // Which Firebase Auth accounts own this folder. The database rules
                        // use this list to give each couple access to their own folder only.
                        authEmails: {
                            a: Engine.toSafeAuthEmail(userA || folderName),
                            b: userB ? Engine.toSafeAuthEmail(userB) : null,
                            c: Engine.toSafeAuthEmail((userA || folderName) + '_' + lowerFolder),
                            d: userB ? Engine.toSafeAuthEmail(userB + '_' + lowerFolder) : null,
                            f: email
                        },
                        dualAuth: {
                            a_u: userA,
                            a_pv: passA ? await Engine.hashSecret(String(passA)) : null,
                            b_u: userB,
                            b_pv: passB ? await Engine.hashSecret(String(passB)) : null
                        }
                    }
                });
                // 6. Register in Public Partner Lookup (admin_recovery/partner_lookup)
                try {
                    const lookupUpdates = {};
                    const folderAuthMail = email;
                    const keyA = Engine.toLookupKey(userA);
                    const keyB = Engine.toLookupKey(userB);
                    const keyFolder = Engine.toLookupKey(folderName);

                    const ownerEmail = (firebase.auth().currentUser && firebase.auth().currentUser.email) || null;

                    if (keyA) {
                        lookupUpdates[keyA] = Engine.lookupRecord({ folder: lowerFolder, side: 'A', name: userA, aname: userA || folderName, owner: ownerEmail });
                    }
                    if (keyB) {
                        lookupUpdates[keyB] = Engine.lookupRecord({ folder: lowerFolder, side: 'B', name: userB, aname: userB, owner: ownerEmail });
                    }
                    if (keyFolder) {
                        lookupUpdates[keyFolder] = Engine.lookupRecord({ folder: lowerFolder, side: 'A', name: folderName, aname: userA || folderName, owner: ownerEmail });
                    }
                    await firebase.database().ref('admin_recovery/partner_lookup').update(lookupUpdates);
                    console.log("✅ Partner lookup indexed for:", userA, "&", userB);
                } catch(e) {
                    console.warn("Could not index partner lookup:", e.message);
                }
                return true;
            } catch (e) {
                console.error("Folder creation failed", e);
                throw e;
            } finally {
                await secondary.delete();
            }
        }


        /**
         * Re-indexes all existing vaults and their partners into admin_recovery/partner_lookup
         */
        static async syncAllVaultsToLookup() {
            try {
                const snap = await firebase.database().ref('users').once('value');
                const users = snap.val() || {};

                // Read the current index first so an entry that already carries a verifier
                // is left alone instead of being re-hashed on every master login.
                let existingLookup = {};
                try {
                    const lookupSnap = await firebase.database().ref('admin_recovery/partner_lookup').once('value');
                    existingLookup = lookupSnap.val() || {};
                } catch (lookupErr) { /* index not readable: build fresh */ }

                /* Who owns a name. This used to be decided by the walk order:
                   every room wrote its own names unconditionally, so with two
                   rooms claiming one name the last one won, and Firebase hands
                   keys back sorted. A real couple's name opened an empty second
                   signup because of the alphabet. lookup-sync.js is the rule
                   now - it writes only names nobody else holds, and reports a
                   clash instead of settling it. Without that file the walk
                   behaves exactly as it did before, so a missing script cannot
                   stop a master's console from loading. */
                const lookupGuard = (typeof window !== 'undefined' && window.ZKLookupSync && window.ZKLookupSync.plan)
                    ? window.ZKLookupSync.plan(users, existingLookup)
                    : null;

                const updates = {};
                const emailUpdates = {};
                const ownerEmail = (firebase.auth().currentUser && firebase.auth().currentUser.email) || null;

                const buildRecord = async (key, fields) => {
                    const prev = existingLookup[key] || {};
                    const owner = ownerEmail || prev.owner || null;
                    return Engine.lookupRecord({ folder: fields.folder, side: fields.side, name: fields.name, aname: fields.aname, owner: owner });
                };

                for (const [folderName, data] of Object.entries(users)) {
                    if (folderName === 'master' || !data) continue;
                    const auth = data?.settings?.dualAuth || {};
                    const identity = data?.identity || {};
                    const userA = identity.parentA || auth.a_u || data?.data?.parentA_name || '';
                    const userB = identity.parentB || auth.b_u || data?.data?.parentB_name || '';
                    const passA = auth.a_p || '';
                    const passB = auth.b_p || passA;
                    const email = Engine.toSafeAuthEmail(folderName);

                    const keyA = userA ? Engine.toLookupKey(userA) : '';
                    const keyB = userB ? Engine.toLookupKey(userB) : '';
                    const keyFolder = Engine.toLookupKey(folderName);

                    /* the name each side's Firebase Auth account was made under:
                       dualAuth carries it even when the room shows another one */
                    /* The guard names the room that owns each key, not just the
                       key: asking "may this key be written?" let the second room
                       that claims a name overwrite the first one's record inside
                       the same update. A room writes a key only when the guard
                       says that key is this room's. */
                    const ownsKey = function (key) {
                        if (!lookupGuard) return true;
                        const owner = lookupGuard.write[key];
                        return !!(owner && owner.folder === folderName);
                    };
                    if (keyA && ownsKey(keyA)) {
                        updates[keyA] = await buildRecord(keyA, { folder: folderName, side: 'A', name: userA, aname: auth.a_u || userA });
                    }
                    if (keyB && ownsKey(keyB)) {
                        updates[keyB] = await buildRecord(keyB, { folder: folderName, side: 'B', name: userB, aname: auth.b_u || userB });
                    }
                    if (keyFolder && ownsKey(keyFolder)) {
                        updates[keyFolder] = await buildRecord(keyFolder, { folder: folderName, side: 'A', name: folderName, aname: auth.a_u || userA });
                    }

                    // Backfill which Firebase Auth accounts may read this folder, so the
                    // database rules can hand each couple their own vault only. Every
                    // address the login screen may sign in with is listed, so nobody
                    // gets locked out when the rules go live.
                    /* AN ADDRESS IS EVIDENCE, NEVER AN INVENTION.
                       This list is what the database rules use to decide who may
                       open a vault, so an address on it is a door. The build that
                       filled it with every address the sign-in page could derive
                       put doors on vaults before any account existed behind them:
                       whoever signed up with that name walked into somebody
                       else's photos, journal and messages. That is how
                       yossif@zekra.app, jody@zekra.app and jojoo@zekra.app came to
                       be able to read a vault that was not theirs.
                       What may go on the list now: an address the vault already
                       lists, and an address that has actually signed in (each
                       device records the address it used under settings/sessions).
                       Nothing is derived here, and nothing is ever removed here. */
                    const slots = ['a', 'b', 'c', 'd', 'f', 'g', 'h', 'i'];
                    const existingAuthEmails = (data.settings && data.settings.authEmails) || {};
                    const approvedRaw = (data.settings && data.settings.authEmailsApproved) || null;
                    const approved = {};
                    Object.keys(approvedRaw || {}).forEach((k) => { if (approvedRaw[k]) approved[k] = approvedRaw[k]; });
                    const hasApproved = Object.keys(approved).length > 0;
                    /* No approved copy means nothing to restore to, so this does
                       nothing at all. It never empties a list, and it never adds
                       to one either: without a record of what was approved there
                       is no way to tell a correction from another invention. */
                    if (!hasApproved) continue;

                    /* THE APPROVED COPY IS THE ONE THAT COUNTS.
                       A stale tab running an old build can still write invented
                       addresses onto a list, and no database rule can tell an
                       invented address from a real one. So each vault keeps a
                       copy of the list as it was approved, and the live list is
                       brought back to it here, plus every address a session
                       proves. Without an approved copy there is nothing to
                       restore to, so this does nothing at all rather than
                       emptying somebody's list. */
                    const base = {};
                    Object.keys(hasApproved ? approved : existingAuthEmails).forEach((k) => {
                        const v = hasApproved ? approved[k] : existingAuthEmails[k];
                        if (v) base[k] = v;
                    });
                    /* An approved copy can be shorter than the list that is live,
                       because it lists addresses rather than the slots they sat in.
                       A slot the live list already has is still a slot: keeping it
                       as empty lets a proven address land there instead of being
                       refused a place, which would leave the invented address on
                       the list. Empty slots are pruned again before anything is
                       written. */
                    if (hasApproved) {
                        Object.keys(existingAuthEmails).forEach((k) => { if (!(k in base)) base[k] = ''; });
                    }

                    const listed = new Set(Object.keys(base).map((k) => String(base[k])));
                    const proven = new Set();
                    /* Sessions live at users/<folder>/sessions. The older shape put
                       them under settings, so both are read; reading only the one
                       that is empty is how a harvest quietly finds nothing. */
                    const knownSessions = Object.assign({},
                        (data.sessions || {}),
                        (data.settings && data.settings.sessions) || {});
                    Object.keys(knownSessions).forEach((k) => {
                        const s = knownSessions[k];
                        if (s && s.email) proven.add(String(s.email));
                    });
                    /* the master is on every vault through the rules already; his
                       address is not a couple's address and does not belong here */
                    const meEmail = (firebase.auth().currentUser && firebase.auth().currentUser.email) || null;
                    if (meEmail && meEmail !== Engine.MASTER_EMAIL) proven.add(String(meEmail));

                    proven.forEach((email) => {
                        if (!email || listed.has(email)) return;
                        const free = Engine._ownerSlotFor(base, email);
                        if (!free) return;
                        base[free] = email;
                        listed.add(email);
                    });

                    /* A partner who has signed in is never dropped. If a proven
                       address could not be placed, the list is left exactly as it
                       is rather than rewritten without them. */
                    let dropsProven = false;
                    proven.forEach((email) => { if (email && !listed.has(email)) dropsProven = true; });

                    Object.keys(base).forEach((k) => { if (!base[k]) delete base[k]; });

                    const sameList = (a, b) => JSON.stringify(Object.keys(a).sort().map((k) => [k, a[k]])) ===
                        JSON.stringify(Object.keys(b).sort().map((k) => [k, b[k]]));
                    if (!dropsProven && !sameList(existingAuthEmails, base)) {
                        emailUpdates[`users/${folderName}/settings/authEmails`] = base;
                    }
                }

                // Purge plaintext passwords from every lookup record, including ones the
                // folder walk above does not touch. A record that still carries pass /
                // altPass / authPass is a usable credential for anyone who can read it,
                // so it becomes a verifier and the plaintext fields are deleted.
                let purged = 0;
                for (const [key, rec] of Object.entries(existingLookup)) {
                    if (!rec || typeof rec !== 'object') continue;
                    const hasStale = rec.pv != null || rec.altPv != null || rec.pass != null ||
                        rec.altPass != null || rec.authPass != null || rec.authEmail != null;
                    if (!hasStale) continue;
                    // Delete, do not convert: sign-in no longer reads a verifier, and
                    // this node is readable by anyone.
                    const merged = Object.assign({}, rec, updates[key] || {});
                    merged.pv = null;
                    merged.altPv = null;
                    merged.pass = null;
                    merged.altPass = null;
                    merged.authPass = null;
                    merged.authEmail = null;
                    updates[key] = merged;
                    purged += 1;
                }

                if (Object.keys(updates).length > 0) {
                    await firebase.database().ref('admin_recovery/partner_lookup').update(updates);
                    console.log('🔁 Partner lookup synced:', Object.keys(updates).length, 'keys', purged ? '(' + purged + ' plaintext records purged)' : '');
                }

                /* A clash is a person's decision, not the alphabet's: two rooms
                   claim one name and one of them has to be chosen. It is logged
                   here and written to the repair history, which is master-only
                   and create-only, so it stays reviewable. If that node's rules
                   are not published yet the write is refused and nothing else is
                   affected. */
                if (lookupGuard && lookupGuard.conflicts.length) {
                    Engine.lookupSync = { at: Date.now(), written: Object.keys(updates).length, conflicts: lookupGuard.conflicts };
                    lookupGuard.conflicts.forEach(function (c) {
                        console.warn('lookup clash - left as it is:', window.ZKLookupSync.describe(c));
                        try {
                            firebase.database().ref('repairs').push({
                                at: Date.now(),
                                kind: 'lookup:conflict',
                                target: String(c.key).slice(0, 200),
                                actor: (firebase.auth().currentUser && firebase.auth().currentUser.email) || 'master',
                                plan: JSON.stringify({ kept: c.kept, rooms: c.rooms, devices: c.devices }).slice(0, 4000),
                                result: 'conflict'
                            }).catch(function () { });
                        } catch (e) { /* the log line above is enough */ }
                    });
                }
                if (Object.keys(emailUpdates).length > 0) {
                    try {
                        await firebase.database().ref().update(emailUpdates);
                        console.log('🔁 Folder ownership backfilled:', Object.keys(emailUpdates).length, 'folders');
                    } catch (ownerErr) {
                        console.warn('authEmails backfill skipped:', ownerErr && ownerErr.message);
                    }
                }
            } catch (e) {
                console.warn('syncAllVaultsToLookup skipped:', e.message);
            }
        }

        static async deleteUserAccount(username) {
            if (!Engine.isMaster()) throw new Error("Unauthorized");
            const wanted = String(username == null ? '' : username).trim();
            if (!wanted) throw new Error("No vault named.");

            /* The vault's key is whatever it was created with, and this is called
               with a name typed by hand or copied from a row, so the casing can
               differ. Reading users/<lowercased> missed every vault whose id was
               not already lower case, and the error said "not found in database". */
            let folder = wanted;
            let snap = await firebase.database().ref('users/' + wanted).once('value');
            if (!snap.exists()) {
                const all = await firebase.database().ref('users').once('value');
                let found = '';
                all.forEach(function (c) {
                    const k = String(c.key || '');
                    if (!found && k.toLowerCase() === wanted.toLowerCase()) found = k;
                });
                if (!found) throw new Error('No vault with the id "' + wanted + '".');
                folder = found;
                snap = await firebase.database().ref('users/' + folder).once('value');
            }
            const data = snap.val() || {};
            const st = data.settings || {};
            const auth = st.dualAuth || {};
            const emails = st.authEmails || {};
            const email = String(emails.a || emails.google || '').trim();

            /* A real vault keeps a verifier (a_pv), not a password, so there is
               nothing here to sign in with. The sign-in record is removed only for
               an older vault that still carries the plaintext; the return value
               says which of the two happened, so the console can say it too. */
            const password = auth.a_p || data.p || '';
            let authRemoved = false;
            if (password && email) {
                let secondary = null;
                try {
                    secondary = firebase.initializeApp(firebaseConfig, "Secondary_" + Date.now());
                    await secondary.auth().signInWithEmailAndPassword(email, password);
                    await secondary.auth().currentUser.delete();
                    authRemoved = true;
                } catch (e) {
                    console.warn('Auth account not removed for', folder, e && e.message);
                } finally {
                    try { if (secondary) await secondary.delete(); } catch (e) { }
                }
            }

            await firebase.database().ref('users/' + folder).remove();

            /* The name table is what the sign-in screen answers to. A deleted
               vault that still answers to a name sends a couple to a page that
               cannot open, so its rows go with it. */
            try {
                const lookup = await firebase.database().ref('admin_recovery/partner_lookup').once('value');
                const drops = [];
                lookup.forEach(function (c) {
                    const v = c.val() || {};
                    if (String(v.folder || '') === folder) drops.push(c.key);
                });
                await Promise.all(drops.map(function (k) {
                    return firebase.database().ref('admin_recovery/partner_lookup/' + k).remove();
                }));
            } catch (e) { /* the vault is gone either way */ }

            return { folder: folder, authRemoved: authRemoved, email: email };
        }

        static syncFrame(callback) {
            return (window.requestAnimationFrame || (cb => setTimeout(cb, 16)))(callback);
        }
    }
// =========================
// v4.4.1 PATCHES (Gallery, Fonts, Auto-Sync)
// =========================

// Debounced auto-sync scheduler
Engine.__sync = Engine.__sync || { timer: null, lastHash: null, inFlight: false };

Engine.__hashPayload = function(obj) {
    try { return JSON.stringify(obj); } catch (e) { return String(Date.now()); }
};

Engine.scheduleAutoCloudSync = function(getPayload, opts) {
    const debounceMs = (opts && typeof opts.debounceMs === 'number') ? opts.debounceMs : 850;
    let payload = getPayload ? getPayload() : null;
    if (!payload) return;

    const hash = Engine.__hashPayload(payload);
    if (Engine.__sync.lastHash === hash) return;
    Engine.__sync.lastHash = hash;

    if (Engine.__sync.timer) clearTimeout(Engine.__sync.timer);

    Engine.__sync.timer = setTimeout(async () => {
        if (Engine.__sync.inFlight) return;
        if (typeof window.pushToCloud !== 'function') return;

        Engine.__sync.inFlight = true;
        try {
            await window.pushToCloud();
        } catch (e) {
            console.error('Auto-sync pushToCloud failed:', e);
        } finally {
            Engine.__sync.inFlight = false;
        }
    }, debounceMs);
};

// Media detection helpers
Engine.isVideoFile = function(fileOrTypeOrName) {
    const type = (typeof fileOrTypeOrName === 'object' && fileOrTypeOrName && fileOrTypeOrName.type) ? fileOrTypeOrName.type : '';
    const name = (typeof fileOrTypeOrName === 'object' && fileOrTypeOrName && fileOrTypeOrName.name) ? fileOrTypeOrName.name : '';
    const t = String(type || '').toLowerCase();
    const n = String(name || '').toLowerCase();
    if (t.startsWith('video/')) return true;
    return /\.(mp4|mov|webm|ogg|m4v|avi|mkv)(\?.*)?$/.test(n);
};

Engine.inferMediaType = function(file) {
    return Engine.isVideoFile(file) ? 'video' : 'image';
};

Engine.readFileAsDataURL = function(file) {
    return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onerror = () => reject(new Error('Failed to read file'));
        fr.onload = () => resolve(fr.result);
        fr.readAsDataURL(file);
    });
};

Engine.prepareGalleryMediaItem = async function(file, caption) {
    const type = Engine.inferMediaType(file);
    const src = await Engine.readFileAsDataURL(file);
    return {
        id: 'gal_' + Date.now() + '_' + Math.random().toString(16).slice(2),
        type,
        src,
        caption: String(caption || '').trim(),
        createdAt: Date.now()
    };
};

// Font application for Name + Page Message
Engine.normalizeFontFamily = function(selValue) {
    if (!selValue) return "'Nunito'";
    const v = String(selValue).trim();
    if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) return v;
    return "'" + v.replace(/^'+|'+$/g, '') + "'";
};

Engine.applyFontToNameAndMessages = function(fontNameFamily, fontMsgFamily) {
    const famName = Engine.normalizeFontFamily(fontNameFamily);
    const famMsg = Engine.normalizeFontFamily(fontMsgFamily);

    const nameEl = document.getElementById('ui-n');
    const msgEl = document.getElementById('ui-msg');

    if (nameEl) nameEl.style.fontFamily = famName;
    if (msgEl) msgEl.style.fontFamily = famMsg;
};

window.SanctuaryEngine = Engine;

/* The default for every sign-in on this page is the tab. The partner path and
   the Google account path set LOCAL back before they sign in. */
/* A card names a vault, so a device already signed in to it should stay signed
   in: a card tap is meant to open the vault, not to ask for a password this
   phone has already typed. Everywhere else keeps the tab-only session, so the
   console still ends with the tab. */
try {
    var _cardLink = Engine.resolveCardLink();
    if (!(_cardLink && _cardLink.resolved)) Engine.useTabOnlySession();
} catch (e) { try { Engine.useTabOnlySession(); } catch (e2) { } }

})();
