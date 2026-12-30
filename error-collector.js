/**
 * The error collector.
 *
 * One row per distinct failure, not one row per occurrence: identical failures
 * share a fingerprint and bump a count, so a bug that fires a hundred times is
 * one line in the console with count 100.
 *
 * What is never collected: passwords, tokens, message bodies, anything typed
 * into a field. Only the error's own message, stripped of emails and long
 * token-like strings, plus where it happened.
 *
 * Every page loads this before anything else it can fail in.
 */
(function () {
  /* A card opens a vault to look at. Its identity is given read access to one
     vault and no write access anywhere, so the page is expected to have some
     refused reads, and none of them are the owner's bugs to read. */
  if (window.ATHAR_GUEST) return;
  var CID_KEY = 'zk_err_cid';
  var MAX_TITLE = 200;
  var BUILD = 'v2';

  function cid() {
    try {
      var v = sessionStorage.getItem(CID_KEY);
      if (!v) {
        v = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem(CID_KEY, v);
      }
      return v;
    } catch (e) { return 'none'; }
  }

  function pageName() {
    try {
      return (location.pathname.split('/').pop() || 'index.html').slice(0, 120);
    } catch (e) { return 'unknown'; }
  }

  function context() {
    var out = { vault: '', uid: '' };
    try {
      var s = JSON.parse(localStorage.getItem('zekra_session_id') || 'null');
      if (s) { out.vault = String(s.id || '').slice(0, 80); out.uid = String(s.uid || '').slice(0, 80); }
    } catch (e) {}
    return out;
  }

  /* No private text leaves the page: an email becomes [email], anything long
     enough to be a token or a key becomes [redacted], and the rest is cut. */
  function clean(text) {
    var t = String(text == null ? '' : text);
    t = t.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]');
    t = t.replace(/[A-Za-z0-9_\-]{28,}/g, '[redacted]');
    t = t.replace(/\s+/g, ' ').trim();
    return t.slice(0, MAX_TITLE);
  }

  function hash(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  var SEVERITY = { runtime: 'error', promise: 'error', db: 'error', auth: 'warning', upload: 'warning', boot: 'critical' };

  function message(err) {
    if (!err) return 'Unknown error';
    if (typeof err === 'string') return err;
    var code = err.code ? String(err.code) : '';
    var msg = err.message ? String(err.message) : (err.reason ? String(err.reason.message || err.reason) : String(err));
    return (code ? code + ': ' : '') + msg;
  }

  /* The product runs at one address: https://athr-nfc.github.io/athr/. This log
     is append-only, and it is the one signal that tells the owner a customer hit
     a problem, so a page that is not the product must never write to it. A row
     from a laptop or a preview deploy reads exactly like a customer's and can
     never be taken back out: two arrived in one morning, one from a Netlify
     preview and one from a local server on port 8465, and both were our own
     testing.

     So the test is the real address, not "nothing obviously wrong with this
     one": https, no port, the product's host, inside the product's folder, and
     not one of the workbenches that ship inside that folder. Anything else says
     why, once, in the console and posts nothing. */
  var PRODUCT_HOST = 'athr-nfc.github.io';
  var PRODUCT_FOLDER = '/athr/';
  var WORKBENCH = /^\/athr\/(preview|demo|tests)\//;

  function originVerdict() {
    try {
      if (location.protocol !== 'https:') return 'this page is not served over https';
      if (location.port) return 'this page is on port ' + location.port;
      var h = String(location.hostname || '').toLowerCase();
      if (!h || h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]') return 'this page is open on this machine';
      if (/\.local$|\.test$|\.invalid$|\.example$/.test(h)) return 'this page is on a private address';
      if (/^(10|127)\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return 'this page is on a private address';
      if (h !== PRODUCT_HOST) return 'this page is on ' + h + ', which is not the product';
      var path = String(location.pathname || '/');
      if (path.indexOf(PRODUCT_FOLDER) !== 0) return 'this page is outside the product folder';
      if (WORKBENCH.test(path)) return 'this page is one of our own workbenches';
      return '';
    } catch (e) { return 'this page could not be read'; }
  }

  function isProductOrigin() { return originVerdict() === ''; }

  /* Said once, so a long local session is not a wall of lines. */
  var originSaid = false;
  function sayNotProduct(why) {
    if (originSaid) return;
    originSaid = true;
    try {
      console.info('[Athar] nothing is sent to the error log from here: ' + why +
        '. Only ' + PRODUCT_HOST + PRODUCT_FOLDER + ' writes to it.');
    } catch (e) {}
  }

  function capture(category, err, meta) {
    meta = meta || {};
    var verdict = originVerdict();
    if (verdict) { sayNotProduct(verdict); return Promise.resolve(false); }
    try {
      var title = clean(meta.title || message(err));
      if (!title) title = 'Unknown error';
      var where = String(meta.component || meta.where || pageName()).slice(0, 80);
      var fingerprint = hash(category + '|' + title + '|' + where);
      var severity = meta.severity || SEVERITY[category] || 'error';
      var ctx = context();
      var now = Date.now();
      var row = {
        fingerprint: fingerprint,
        title: title,
        category: String(category || 'runtime').slice(0, 40),
        component: where,
        page: pageName(),
        /* A row can ask for no account context at all. The assistant's gaps use
           it: which room asked is not what the row is for, and a person asking
           the plant something private should leave no trace of themselves
           anywhere, including here. */
        vault: meta.noContext ? '' : String(meta.vault || ctx.vault || '').slice(0, 80),
        uid: meta.noContext ? '' : String(meta.uid || ctx.uid || '').slice(0, 80),
        severity: severity,
        status: 'open',
        count: 1,
        firstSeen: now,
        lastSeen: now,
        cid: cid(),
        build: BUILD
      };
      var wasNew = false;
      /* Give the SDK a moment to restore the session that is already on this
         device before deciding there is none. Without this wait an error caught
         in the first second of a page - a broken image is enough - signed in
         anonymously over the top of a real session (a couple's, or a card's),
         and the room was left as a visitor with every read refused. A visitor
         with nothing stored still gets an anonymous identity, exactly as
         before, just a moment later. */
      var authSettled = function () {
        if (!firebase.auth) return Promise.resolve();
        if (firebase.auth().currentUser) return Promise.resolve();
        return new Promise(function (resolve) {
          var done = false;
          var finish = function () {
            if (done) return;
            done = true;
            try { firebase.auth().off('authStateChanged', onUser); } catch (e) { }
            resolve();
          };
          var onUser = function (u) { if (u) finish(); };
          try { firebase.auth().onAuthStateChanged(onUser); } catch (e) { return finish(); }
          setTimeout(finish, 2500);
        });
      };
      var ready = (window.firebase && firebase.database)
        ? authSettled().then(function () {
            if (firebase.auth && firebase.auth().currentUser) return;
            if (!firebase.auth) return;
            return firebase.auth().signInAnonymously().catch(function () { });
          })
        : Promise.reject(new Error('no database'));
      /* A transaction cannot be used here. It reads errors/<fingerprint> first,
         and only master may read that path, so on every other device the read
         was refused and nothing was ever recorded. A create is allowed for
         anyone, and a partial update is allowed as long as it leaves status,
         firstSeen and fingerprint alone, so this records the first sighting
         with a set and later ones with an update. The count cannot be raised
         without reading it: what the console can rely on is lastSeen. */
      var rowRef = function () { return firebase.database().ref('errors/' + fingerprint); };
      return ready.then(function () {
        return rowRef().set(row).then(function () {
          wasNew = true;
        }, function () {
          var patch = { lastSeen: now, cid: row.cid, page: row.page };
          if (severity === 'critical') patch.severity = 'critical';
          return rowRef().update(patch);
        });
      }).then(function () {
        /* A new critical failure is the one thing worth interrupting the owner
           for, and only once: the alert row exists already for a repeat. */
        if (wasNew && severity === 'critical') {
          return firebase.database().ref('alerts/' + fingerprint).set({
            fingerprint: fingerprint, title: title, category: row.category,
            page: row.page, vault: row.vault, at: now, cid: row.cid, seen: false
          }).catch(function () {});
        }
      }).catch(function () { return false; });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  /* Wrap anything that returns a promise so a failure is recorded instead of
     disappearing into a silent catch. */
  function wrap(work, meta) {
    try {
      return Promise.resolve(work()).catch(function (err) {
        capture((meta && meta.category) || 'promise', err, meta);
        throw err;
      });
    } catch (err) {
      capture((meta && meta.category) || 'promise', err, meta);
      return Promise.reject(err);
    }
  }

  window.addEventListener('error', function (e) {
    if (!e) return;
    /* A file that did not load fires an error event with no message and no
       error object, which used to be stored as the words "Unknown error" - a
       row nobody can act on. Name the file instead. */
    var t = e.target;
    if (t && t !== window && t.tagName) {
      var tag = String(t.tagName).toLowerCase();
      var url = String(t.currentSrc || t.src || t.href || '');
      /* A broken image is swapped for an inline heart by the page's own
         fallback script, and that happens before this listener runs - so t.src
         is the heart, and every missing picture used to be logged as the heart
         with no way to tell which file was missing. Read the address that
         actually failed instead. */
      try {
        var failedSrc = t.getAttribute && t.getAttribute('data-zk-failed-src');
        if (failedSrc) url = String(failedSrc);
      } catch (err) { }
      /* An empty src on an image resolves to the page itself, so the browser
         asks for index.html and gets HTML where it wanted a picture. That is
         not a missing file and there is nothing to fix in the file: the markup
         that leaves src empty is the defect. Never log the page as its own
         missing resource. */
      try {
        if (!url || url === location.href || url.split('#')[0] === location.href.split('#')[0]) return;
      } catch (err) { }
      /* Inline data: URIs are never a missing file, and their base64 is
         unreadable in a row: say what kind of inline image failed instead. */
      var inline = url.indexOf('data:') === 0;
      var shown = inline ? 'inline data URI' : url;
      var file = inline ? 'inline data URI' : (url.split('?')[0].split('/').pop() || tag);
      capture('resource', new Error('did not load: ' + tag + ' ' + shown), {
        component: file.slice(0, 80),
        title: 'did not load: ' + tag + ' ' + shown,
        severity: 'warning'
      });
      return;
    }
    /* The query string is not part of where the error lives: the same fault on
       a page opened with ?cb=... was landing as a second row, because the
       fingerprint is built from this name. Strip it so one fault is one row. */
    var src = e.filename ? String(e.filename).split('?')[0].split('/').pop() : '';
    var msg = e.message || (e.error && e.error.message) || '';
    if (!msg) return;
    capture('runtime', e.error || msg, { component: src || 'window', title: msg });
  }, true);

  window.addEventListener('unhandledrejection', function (e) {
    capture('promise', e && e.reason, { component: 'unhandled rejection' });
  });

  window.zkError = { capture: capture, wrap: wrap, cid: cid, fingerprint: function (c, t, w) { return hash(c + '|' + clean(t) + '|' + (w || pageName())); } };
})();
