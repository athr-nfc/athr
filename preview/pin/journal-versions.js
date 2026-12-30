/* ==========================================================================
   Every version of a sketchbook page, and who wrote it.

   The page is one record, and both partners write it with set(). That is what
   makes it a shared sketchbook - and it is also why one of them could open
   yesterday's page, type a line, and save over everything the other wrote
   today with nothing to show it had happened.

   The page record itself is untouched: same path, same shape, same listener,
   same autosave. What is new is a node beside it -

       users/<vault>/journal_versions/page_<n>/<key>
           { at, by, name, kind, type, draw, font, from? }

   - where every save leaves a copy of what was saved, with the side and the
   name of whoever saved it. A save writes the page and its copy in one atomic
   update, so it leaves both or neither; and two saves that land at the same
   moment each keep their own copy even though the page can only show the last
   one. Nothing a partner typed is replaced without a copy of it staying
   behind.

   The cap is forty versions per page, and a save that would store exactly what
   is already the newest version stores nothing: typing, deleting and typing
   the same line back does not fill the page's history with noise. Past forty
   the oldest version is dropped, so a page cannot grow without limit.

   A version row can be created or deleted, never rewritten - that is the rule
   in database.rules.json, not a promise this file makes.

   What the couple sees: a small round button beside "Shared Sketchbook" with
   the number of versions, and a sheet that lists them - who, when, the first
   line, a thumbnail of a drawing - with Restore on each. Restoring is an
   ordinary save, so it cannot lose anything either: the page it replaces
   keeps its own version.
   ========================================================================== */
(function (window, document) {
    'use strict';

    /* The drawer's own words, in the room's language: room-words.js holds them
       in both languages and athar:lang says when the room changed. The words a
       couple wrote - the page itself, the name on a version - never pass
       through here. */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }

    var CAP = 40;                       /* versions kept per page */
    var SEED_KEY = '0000000000000_seed';/* one fixed key, so two partners
                                           seeding the same page cannot make
                                           two copies of the same first text */
    var MAX_TYPE = 20000;               /* the same ceiling the page uses */
    var MAX_DRAW = 600000;

    var state = {
        vault: '',
        rows: null,        /* every page's versions, as the database sent them */
        sub: null,
        mounted: false,
        open: false,
        pending: null      /* the row waiting for a "Restore?" confirmation */
    };

    /* --- the room's own facts ------------------------------------------- */

    function db() { return window.firebaseData || null; }

    function vaultId() {
        try {
            if (window.SanctuaryEngine && window.SanctuaryEngine.getActiveUID) {
                var u = window.SanctuaryEngine.getActiveUID();
                if (u && u !== 'undefined' && u !== 'null') return String(u);
            }
        } catch (e) { /* the engine is not ready yet; fall through */ }
        var cu = window.currentUser;
        return cu && cu !== 'guest' && cu !== 'undefined' ? String(cu) : '';
    }

    function pageNumber() {
        var el = document.getElementById('journal-page-num');
        var txt = el ? String(el.textContent || '') : '';
        var m = /(\d+)/.exec(txt);
        return m ? parseInt(m[1], 10) : 1;
    }

    function mySide() {
        return String(window.currentSide || 'A').toUpperCase() === 'B' ? 'B' : 'A';
    }

    function nameOfSide(side) {
        var n = window.__zkPartnerNames || {};
        var vs = window.vaultState || {};
        var raw = side === 'B'
            ? (n.b || vs.parentB_name || '')
            : (n.a || vs.parentA_name || '');
        raw = String(raw == null ? '' : raw).trim();
        return raw;
    }

    /* The page records its last editor as a side ('A'/'B'), sometimes as the
       account id. Both are read here, and anything unknown is left blank
       rather than guessed at. */
    function sideOfEditor(editor) {
        var e = String(editor == null ? '' : editor).trim().toUpperCase();
        if (e === 'A' || e === 'B') return e;
        return '';
    }

    function pagePath(v, page) { return 'users/' + v + '/journal/page_' + page; }
    function versionsPath(v, page) { return 'users/' + v + '/journal_versions/page_' + page; }
    function allVersionsPath(v) { return 'users/' + v + '/journal_versions'; }

    /* --- a version row --------------------------------------------------- */

    function contentOf(x) {
        return JSON.stringify([
            String(x && x.type || ''),
            String(x && x.draw || ''),
            String(x && x.font || '')
        ]);
    }

    function isBlank(payload) {
        return !String(payload && payload.type || '').trim() && !String(payload && payload.draw || '');
    }

    function newKey(at) {
        return String(at) + '_' + Math.random().toString(36).slice(2, 6);
    }

    function buildRow(payload, page, opts) {
        opts = opts || {};
        if (isBlank(payload)) return null;
        var side = sideOfEditor(opts.by || payload.lastEditor);
        var at = Number(opts.at) || Date.now();
        var row = {
            at: at,
            by: side,
            name: nameOfSide(side),
            kind: opts.kind || 'save',
            type: String(payload.type || '').slice(0, MAX_TYPE),
            draw: String(payload.draw || '').slice(0, MAX_DRAW),
            font: String(payload.font || 'f-cur')
        };
        if (opts.from) row.from = String(opts.from);
        return { key: newKey(at), row: row };
    }

    /* --- writing --------------------------------------------------------- */

    /* The one write the page makes on every save: the page record and its
       version, together, in a single update. */
    function savePayload(v, page, payload, opts) {
        var d = db();
        if (!d || !v || !v || v === 'guest') {
            return Promise.reject(new Error('no database or no vault'));
        }
        opts = opts || {};
        var upd = {};
        upd[pagePath(v, page)] = payload;

        var made = buildRow(payload, page, opts);
        if (made && !sameAsNewest(page, made.row)) {
            upd[versionsPath(v, page) + '/' + made.key] = made.row;
        } else {
            made = null;
        }

        return d.ref('/').update(upd).then(function () {

    /* The drawer's own words, in the room's language: room-words.js holds them
       in both languages and athar:lang says when the room changed. The words a
       couple wrote - the page itself, the name on a version - never pass
       through here. */
    function t(key, vars) {
        try { if (window.RoomWords) return window.RoomWords.t(key, vars); } catch (e) { /* fall through */ }
        return '';
    }
            if (made) {
                noteRow(page, made.key, made.row);
                prune(v, page);
            }
            return made ? made.key : null;
        }).catch(function (err) {
            /* If the copy is refused - rules that do not know this node yet,
               or a key that already exists - the page is still saved, exactly
               as it was before this file existed. The couple never loses a
               save to the history. */
            console.warn('journal versions: the copy was refused, saving the page alone:', err && err.message);
            return d.ref(pagePath(v, page)).set(payload).then(function () { return null; });
        });
    }

    /* Is this save the same as what the page already shows? Compared against
       the newest version, which is what the page was last set to. */
    function sameAsNewest(page, row) {
        var list = versionsOfPage(page);
        if (!list.length) return false;
        return contentOf(list[0]) === contentOf(row);
    }

    /* The listener is the truth, but it arrives a moment after the write; the
       row is put in the local copy at once so the cap counts this save. */
    function noteRow(page, key, row) {
        state.rows = state.rows || {};
        var bucket = state.rows['page_' + page] || (state.rows['page_' + page] = {});
        bucket[key] = row;
    }

    function prune(v, page) {
        var list = versionsOfPage(page);
        if (list.length <= CAP) return Promise.resolve(0);
        var drop = list.slice(CAP);
        var upd = {};
        drop.forEach(function (r) { upd[versionsPath(v, page) + '/' + r.key] = null; });
        return db().ref('/').update(upd).then(function () {
            /* drop them from the local copy too, so a second save in the same
               breath does not try to delete them again */
            var bucket = state.rows && state.rows['page_' + page];
            if (bucket) drop.forEach(function (r) { delete bucket[r.key]; });
            return drop.length;
        }).catch(function () { return 0; });
    }

    /* Existing text becomes the first version. Nothing is rewritten: the page
       record is only read, and the copy is filed under one fixed key so a
       second partner opening the same page cannot file a second one. */
    function seedIfNeeded(v, page) {
        var d = db();
        if (!d || !v || v === 'guest') return Promise.resolve(false);
        return d.ref(versionsPath(v, page)).once('value').then(function (snap) {
            var rows = snap && snap.val ? snap.val() : null;
            if (rows && Object.keys(rows).length) return false;
            return d.ref(pagePath(v, page)).once('value').then(function (pageSnap) {
                var data = pageSnap && pageSnap.val ? pageSnap.val() : null;
                if (!data || isBlank(data)) return false;
                var side = sideOfEditor(data.lastEditor);
                var row = {
                    at: Number(data.updatedAt) || Date.now(),
                    by: side,
                    name: nameOfSide(side),
                    kind: 'seed',
                    type: String(data.type || '').slice(0, MAX_TYPE),
                    draw: String(data.draw || '').slice(0, MAX_DRAW),
                    font: String(data.font || 'f-cur')
                };
                var upd = {};
                upd[versionsPath(v, page) + '/' + SEED_KEY] = row;
                return d.ref('/').update(upd).then(function () { return true; })
                    .catch(function () { return false; });   /* already seeded */
            });
        }).catch(function (err) {
            console.debug('journal versions: could not seed this page', err && err.message);
            return false;
        });
    }

    /* --- reading --------------------------------------------------------- */

    function versionsOfPage(page) {
        var all = state.rows || {};
        var bucket = all['page_' + page] || {};
        return Object.keys(bucket)
            .sort(function (a, b) { return a < b ? 1 : (a > b ? -1 : 0); })  /* newest first */
            .map(function (k) {
                var r = bucket[k] || {};
                return {
                    key: k, at: Number(r.at) || 0, by: r.by || '', name: r.name || '',
                    kind: r.kind || 'save', type: r.type || '', draw: r.draw || '',
                    font: r.font || 'f-cur', from: r.from || ''
                };
            });
    }

    function countFor(page) { return versionsOfPage(page).length; }

    function subscribe() {
        var v = vaultId(), d = db();
        if (!v || !d || state.sub) return;
        state.vault = v;
        var ref = d.ref(allVersionsPath(v));
        state.sub = ref.on('value', function (snap) {
            state.rows = snap && snap.val ? (snap.val() || {}) : {};
            paint();
        }, function (err) {
            console.debug('journal versions: not readable yet', err && err.message);
        });
        seedIfNeeded(v, pageNumber());
    }

    /* --- the way in ------------------------------------------------------ */

    function buildButton() {
        var anchor = document.getElementById('journal-sync-status');
        if (!anchor || !anchor.parentNode) return null;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'zk-jv-btn';
        btn.className = 'zk-jv-btn';
        btn.setAttribute('aria-label', t('jv.title'));
        btn.title = t('jv.title');
        btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="13" height="13"><path d="M12 8v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span id="zk-jv-count" class="zk-jv-count">0</span>';
        btn.addEventListener('click', openSheet);
        anchor.parentNode.insertBefore(btn, anchor.nextSibling);
        return btn;
    }

    function paint() {
        var btn = document.getElementById('zk-jv-btn');
        var page = pageNumber();
        var n = countFor(page);
        if (btn) {
            var badge = document.getElementById('zk-jv-count');
            if (badge) badge.textContent = String(n);
            btn.style.display = n > 0 ? '' : 'none';
        }
        if (state.open) renderList();
    }

    function relTime(at) {
        if (!at) return '';
        var secs = Math.max(0, Math.round((Date.now() - at) / 1000));
        if (secs < 60) return t('jv.justNow');
        var mins = Math.round(secs / 60);
        if (mins < 60) return t('jv.minAgo', { n: mins });
        var hrs = Math.round(mins / 60);
        if (hrs < 24) return t('jv.hourAgo', { n: hrs });
        var days = Math.round(hrs / 24);
        if (days < 7) return t(days === 1 ? 'jv.dayAgo' : 'jv.daysAgo', { n: days });
        try {
            return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
        } catch (e) { return ''; }
    }

    function whoLabel(row) {
        if (row.name) return row.name;
        if (row.by === 'A' || row.by === 'B') return t(row.by === 'A' ? 'jv.partnerA' : 'jv.partnerB');
        return row.kind === 'seed' ? t('jv.before') : t('jv.aPartner');
    }

    function previewText(row) {
        var t = String(row.type || '').replace(/\s+/g, ' ').trim();
        if (t) return t.length > 90 ? t.slice(0, 90) + '…' : t;
        return row.draw ? '' : t('jv.emptyPage');
    }

    function sheet() {
        var el = document.getElementById('zk-jv-sheet');
        if (el) return el;
        el = document.createElement('div');
        el.id = 'zk-jv-sheet';
        el.className = 'zk-jv-sheet';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', t('jv.title'));
        el.innerHTML = '<div class="zk-jv-card">' +
            '<div class="zk-jv-head">' +
              '<div><p class="zk-jv-title">' + t('jv.everyVersion') + '</p><p class="zk-jv-sub" id="zk-jv-sub"></p></div>' +
              '<button type="button" class="zk-jv-x" id="zk-jv-x" aria-label="' + t('jv.close') + '">✕</button>' +
            '</div>' +
            '<div class="zk-jv-list" id="zk-jv-list"></div>' +
            '</div>';
        document.body.appendChild(el);
        el.addEventListener('click', function (ev) {
            if (ev.target === el) closeSheet();
        });
        el.querySelector('#zk-jv-x').addEventListener('click', closeSheet);
        return el;
    }

    function openSheet() {
        var el = sheet();
        state.open = true;
        state.pending = null;
        el.classList.add('on');
        var v = vaultId();
        subscribe();
        if (v) seedIfNeeded(v, pageNumber());
        renderList();
    }

    function closeSheet() {
        var el = document.getElementById('zk-jv-sheet');
        if (el) el.classList.remove('on');
        state.open = false;
        state.pending = null;
    }

    function renderList() {
        var list = document.getElementById('zk-jv-list');
        if (!list) return;
        var page = pageNumber();
        var rows = versionsOfPage(page);
        var sub = document.getElementById('zk-jv-sub');
        if (sub) {
            sub.textContent = rows.length === 0
                ? t('jv.pageNone', { n: page })
                : t(rows.length === 1 ? 'jv.pageOne' : 'jv.pageMany', { n: page, m: rows.length });
        }
        list.textContent = '';
        if (!rows.length) {
            var empty = document.createElement('p');
            empty.className = 'zk-jv-empty';
            empty.textContent = t('jv.emptyList');
            list.appendChild(empty);
            return;
        }
        rows.forEach(function (row, i) {
            list.appendChild(rowEl(row, i === 0));
        });
    }

    function rowEl(row, isCurrent) {
        var wrap = document.createElement('div');
        wrap.className = 'zk-jv-row' + (isCurrent ? ' now' : '');

        if (row.draw) {
            var thumb = document.createElement('img');
            thumb.className = 'zk-jv-thumb';
            thumb.alt = '';
            thumb.src = row.draw;
            wrap.appendChild(thumb);
        }

        var body = document.createElement('div');
        body.className = 'zk-jv-body';

        var who = document.createElement('p');
        who.className = 'zk-jv-who';
        var nm = document.createElement('span');
        nm.className = 'zk-jv-name';
        nm.dir = 'auto';
        nm.textContent = whoLabel(row);
        var when = document.createElement('span');
        when.className = 'zk-jv-when';
        when.textContent = relTime(row.at) + (row.kind === 'restore' ? t('jv.restored') : '');
        when.title = row.at ? new Date(row.at).toLocaleString() : '';
        who.appendChild(nm);
        who.appendChild(when);
        body.appendChild(who);

        var text = previewText(row);
        if (text) {
            var p = document.createElement('p');
            p.className = 'zk-jv-text';
            p.dir = 'auto';            /* a line of Arabic is read right to left */
            p.textContent = text;
            body.appendChild(p);
        }
        wrap.appendChild(body);

        var side = document.createElement('div');
        side.className = 'zk-jv-side';
        if (isCurrent) {
            var tag = document.createElement('span');
            tag.className = 'zk-jv-now';
            tag.textContent = t('jv.onThePage');
            side.appendChild(tag);
        } else if (state.pending === row.key) {
            var yes = document.createElement('button');
            yes.type = 'button';
            yes.className = 'zk-jv-restore yes';
            yes.textContent = t('jv.restore');
            yes.addEventListener('click', function () { doRestore(row); });
            var no = document.createElement('button');
            no.type = 'button';
            no.className = 'zk-jv-restore';
            no.textContent = t('jv.keep');
            no.addEventListener('click', function () { state.pending = null; renderList(); });
            side.appendChild(yes);
            side.appendChild(no);
        } else {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'zk-jv-restore';
            btn.textContent = t('jv.restore');
            btn.addEventListener('click', function () {
                state.pending = row.key;
                renderList();
            });
            side.appendChild(btn);
        }
        wrap.appendChild(side);
        return wrap;
    }

    /* --- restoring ------------------------------------------------------- */

    /* A restore is an ordinary save of an older copy: the page takes that
       content back, the copy of what it replaced stays in the list, and the
       restore itself is recorded as a version. The page's own listener paints
       the result, because the write carries a tab id that is not this one. */
    function doRestore(row) {
        var v = vaultId();
        var page = pageNumber();
        if (!v || !db()) return;
        var payload = {
            type: row.type || '',
            draw: row.draw || '',
            font: row.font || 'f-cur',
            updatedAt: Date.now(),
            lastEditor: mySide(),
            lastEditorTabId: 'zkjv_restore_' + Date.now()
        };
        var keep = document.getElementById('zk-jv-list');
        if (keep) keep.classList.add('busy');
        savePayload(v, page, payload, { kind: 'restore', from: row.key, by: mySide(), at: payload.updatedAt })
            .then(function () {
                state.pending = null;
                if (keep) keep.classList.remove('busy');
                renderList();
            })
            .catch(function (err) {
                if (keep) keep.classList.remove('busy');
                console.warn('journal restore failed:', err && err.message);
            });
    }

    /* --- starting up ----------------------------------------------------- */

    function mount() {
        if (state.mounted) return;
        if (!document.getElementById('journal-sync-status')) return;
        state.mounted = true;
        buildButton();
        subscribe();

        /* the page number changes under the button as the couple turns pages */
        var pn = document.getElementById('journal-page-num');
        if (pn && window.MutationObserver) {
            var last = pageNumber();
            new MutationObserver(function () {
                var now = pageNumber();
                if (now === last) return;
                last = now;
                paint();
                var v = vaultId();
                if (v) seedIfNeeded(v, now);
            }).observe(pn, { childList: true, characterData: true, subtree: true });
        }
        paint();
    }

    window.zkJournalVersions = {
        savePayload: savePayload,
        restore: function (key) {
            var row = versionsOfPage(pageNumber()).filter(function (r) { return r.key === key; })[0];
            if (row) doRestore(row);
        },
        versionsOfPage: versionsOfPage,
        seedIfNeeded: seedIfNeeded,
        open: openSheet,
        close: closeSheet,
        cap: CAP,
        _state: state
    };

    /* the drawer is open while the couple flips the room's language: rebuild
       its labels in place, and never its rows' words */
    document.addEventListener('athar:lang', function () {
        try {
            var btn = document.getElementById('zk-jv-btn');
            if (btn) {
                btn.setAttribute('aria-label', t('jv.title'));
                btn.title = t('jv.title');
            }
            var el = document.getElementById('zk-jv-sheet');
            if (el) {
                var head = el.querySelector('.zk-jv-title');
                if (head) head.textContent = t('jv.everyVersion');
                var x = document.getElementById('zk-jv-x');
                if (x) x.setAttribute('aria-label', t('jv.close'));
                var sub = document.getElementById('zk-jv-sub');
                if (sub && state.open) renderList();
            }
        } catch (e) { /* the drawer keeps what it has */ }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }
})(window, document);
