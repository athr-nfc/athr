/**
 * A short feedback prompt for customers.
 *
 * One card, bottom right, never a wall: it does not cover the page and it does
 * not take the scroll. It waits until someone has actually looked around, shows
 * once per session, and once it has been closed it does not come back.
 *
 * Nothing about the visitor is collected beyond the note they type, the page
 * they were on and the time.
 */
(function () {
  var SHOWN = 'zk_feedback_shown';
  var DISMISSED = 'zk_feedback_dismissed';
  var DWELL_MS = 40000;

  /* The copy follows the page: the Arabic landing gets Arabic, the app English. */
  var COPY = {
    en: {
      dir: 'ltr', label: 'Feedback',
      title: 'Tell us what you think',
      line: 'We hear you, and we act on what you say. Anything about the account, the site or your vault: notes, additions, advice.',
      placeholder: 'Type here...', send: 'Send', sending: 'Sending...', no: 'Not now',
      thanks: 'Thank you. We read every one.',
      failed: 'That did not go through. Try once more?', close: 'Close'
    },
    ar: {
      dir: 'rtl', label: 'رأيك',
      title: 'قول لنا رأيك',
      line: 'إحنا سامعينك، وبنعمل باللي تقوله. أي حاجة عن الحساب أو الموقع أو خزنتك: ملاحظات، إضافات، نصايح.',
      placeholder: 'اكتب هنا...', send: 'ابعت', sending: 'بيبعت...', no: 'مش دلوقتي',
      thanks: 'شكرًا. إحنا بنقرا كل حاجة.',
      failed: 'مبعتش. تحاول تاني؟', close: 'إغلاق'
    }
  };
  var script = document.currentScript;
  var LANG = (script && script.getAttribute('data-lang')) === 'ar' ? 'ar' : 'en';
  var T = COPY[LANG];

  function store(kind, key) {
    try { return (kind === 's' ? sessionStorage : localStorage).getItem(key); } catch (e) { return null; }
  }
  function set(kind, key, value) {
    try { (kind === 's' ? sessionStorage : localStorage).setItem(key, value); } catch (e) {}
  }
  function already() { return store('s', SHOWN) === '1' || store('l', DISMISSED) === '1'; }
  function canSend() {
    try { return !!(window.firebase && firebase.database); } catch (e) { return false; }
  }

  var built = null;
  function build() {
    if (built) return built;
    var box = document.createElement('div');
    box.id = 'zk-feedback';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', T.label);
    box.setAttribute('dir', T.dir);
    box.innerHTML =
      '<style>' +
      '#zk-feedback{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:min(330px,calc(100vw - 32px));text-align:start;' +
      'background:#fff;color:#2A211C;border:1px solid #E9ECF1;border-radius:18px;box-shadow:0 18px 50px rgba(16,24,40,.18);' +
      'padding:16px 16px 14px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;font-size:13px;line-height:1.5;' +
      'opacity:0;transform:translateY(8px);transition:opacity .22s ease,transform .22s ease}' +
      '#zk-feedback.on{opacity:1;transform:translateY(0)}' +
      '#zk-feedback h4{margin:0 0 4px;font-size:13px;font-weight:700;letter-spacing:.01em}' +
      '#zk-feedback p{margin:0 0 10px;font-size:12px;color:#6B625C}' +
      '#zk-feedback textarea{width:100%;min-height:74px;resize:vertical;border:1px solid #E3E7EE;border-radius:12px;' +
      'padding:9px 10px;font:inherit;color:inherit;background:#FBFAF7;outline:none}' +
      '#zk-feedback textarea:focus{border-color:#B4552D}' +
      '#zk-feedback .row{display:flex;gap:8px;margin-top:10px;align-items:center}' +
      '#zk-feedback button{font:inherit;font-weight:700;border-radius:12px;padding:9px 14px;cursor:pointer;border:1px solid transparent}' +
      '#zk-feedback .send{background:#B4552D;color:#fff;flex:1}' +
      '#zk-feedback .send[disabled]{opacity:.6;cursor:default}' +
      '#zk-feedback .no{background:transparent;color:#8A8179;border-color:#E9ECF1}' +
      '#zk-feedback .x{position:absolute;top:10px;right:12px;background:transparent;border:0;color:#B3AAA3;font-size:16px;padding:2px 6px}' +
      '#zk-feedback .ok{font-size:12px;color:#2E7D5B;font-weight:700}' +
      '</style>' +
      '<button class="x" aria-label="' + T.close + '">x</button>' +
      '<h4>' + T.title + '</h4>' +
      '<p>' + T.line + '</p>' +
      '<textarea id="zk-feedback-text" maxlength="1200" placeholder="' + T.placeholder + '"></textarea>' +
      '<div class="row"><button class="send" id="zk-feedback-send" disabled>' + T.send + '</button><button class="no" id="zk-feedback-no">' + T.no + '</button></div>';
    document.body.appendChild(box);
    return box;
  }

  function close(remember) {
    var box = built;
    if (remember) set('l', DISMISSED, '1');
    if (!box) return;
    box.classList.remove('on');
    setTimeout(function () { if (box && box.parentNode) box.parentNode.removeChild(box); }, 240);
    built = null;
  }

  function show() {
    if (already() || built || !canSend()) return;
    set('s', SHOWN, '1');
    var box = build();
    var text = box.querySelector('#zk-feedback-text');
    var send = box.querySelector('#zk-feedback-send');
    text.addEventListener('input', function () { send.disabled = text.value.trim().length === 0; });
    box.querySelector('#zk-feedback-no').addEventListener('click', function () { close(true); });
    box.querySelector('.x').addEventListener('click', function () { close(true); });
    send.addEventListener('click', function () {
      var note = text.value.trim();
      if (!note) return;
      send.disabled = true;
      send.textContent = T.sending;
      firebase.database().ref('feedback').push({
        t: note.slice(0, 1200),
        at: Date.now(),
        page: (location.pathname.split('/').pop() || 'index.html').slice(0, 120)
      }).then(function () {
        box.querySelector('.row').innerHTML = '<span class="ok">' + T.thanks + '</span>';
        text.value = '';
        setTimeout(function () { close(false); }, 2600);
      }).catch(function () {
        send.disabled = false;
        send.textContent = T.send;
        box.querySelector('p').textContent = T.failed;
      });
    });
    requestAnimationFrame(function () { box.classList.add('on'); });
  }

  function arm() {
    if (already()) return;
    var dwell = setTimeout(show, DWELL_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && !already()) { clearTimeout(dwell); show(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm);
  else arm();
})();
