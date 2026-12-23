/* One question a day about Athr itself.

   It sits at the top of the Today tab, above the couple's five check-ins, and it
   is deliberately not one of them: no partner chips, no badge count, no light on
   the plant. One line per person per day, always skippable, and the answer is a
   row in `feedback` marked kind:'daily', so it lands in the console's "What
   customers said" card instead of the support ticket queue. The answer is
   private: feedback is master-read-only, so the partner never sees it.

   Nothing is stored on the server except the line they chose to send. The
   "asked already today" flag lives on the device, per side. */
(function () {
  'use strict';

  var WEEK = 7 * 24 * 60 * 60 * 1000;

  var QUESTIONS = [
    { id: 'change',  en: 'Anything about Athr you would change?',        ar: 'في حاجة في أثر نفسك تغيرها؟' },
    { id: 'broken',  en: 'Is something on the site broken or annoying?', ar: 'في حاجة في الموقع مش شغالة أو مضايقاك؟' },
    { id: 'missing', en: 'Is there an option you wish Athr had?',        ar: 'في أوبشن نفسك يكون في أثر؟' },
    { id: 'better',  en: 'What would make your room better?',            ar: 'إيه اللي هيخلي الأوضة أحلى؟' }
  ];

  var COPY = {
    en: {
      dir: 'ltr', eyebrow: 'About Athr', answer: 'Answer',
      sub: 'A problem, something that bugs you, a missing option, or an idea. One line is enough.',
      ph: 'In your words...', send: 'Send', sending: 'Sending...', skip: 'Not today',
      thanks: 'Thank you. We read every one.',
      failed: 'That did not go through. Try once more?',
      need: 'Pick one or write a line.',
      chips: [['broken', 'Something is broken'], ['bothers', 'Something bugs me'], ['missing', 'Missing an option'], ['idea', 'I have an idea']]
    },
    ar: {
      dir: 'rtl', eyebrow: 'عن أثر', answer: 'رد',
      sub: 'مشكلة، حاجة مضايقاك، أوبشن ناقص، أو فكرة. سطر واحد يكفي.',
      ph: 'بكلامك انت...', send: 'ابعت', sending: 'بيبعت...', skip: 'مش دلوقتي',
      thanks: 'شكرًا. إحنا بنقرا كل حاجة.',
      failed: 'مبعتش. تحاول تاني؟',
      need: 'اختار حاجة أو اكتب سطر.',
      chips: [['broken', 'حاجة مش شغالة'], ['bothers', 'حاجة مضايقاني'], ['missing', 'أوبشن ناقص'], ['idea', 'عندي فكرة']]
    }
  };

  function side() {
    try { return (window.currentSide || localStorage.getItem('zk_side') || 'A') === 'B' ? 'B' : 'A'; }
    catch (e) { return 'A'; }
  }

  function vaultId() {
    try { if (window.currentUser && window.currentUser !== 'guest') return window.currentUser; } catch (e) { }
    try { var s = JSON.parse(localStorage.getItem('zekra_session_id') || '{}'); return s.id || ''; } catch (e) { return ''; }
  }

  function lang() {
    var l = '';
    try { l = document.documentElement.getAttribute('data-zk-lang') || ''; } catch (e) { }
    if (!l) { try { l = (window.ZK_I18N && window.ZK_I18N.lang) || ''; } catch (e) { } }
    if (!l) {
      try { l = localStorage.getItem('zk_lang_' + (vaultId() || 'vault') + '_' + side()) || ''; } catch (e) { }
    }
    return l === 'ar' ? 'ar' : 'en';
  }

  function dayKey(d) {
    var x = d || new Date();
    return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
  }

  function storeKey() { return 'zk_about_' + (vaultId() || 'vault') + '_' + side(); }

  function read() {
    try { return JSON.parse(localStorage.getItem(storeKey()) || '{}') || {}; } catch (e) { return {}; }
  }
  function write(v) {
    try { localStorage.setItem(storeKey(), JSON.stringify(v)); } catch (e) { }
  }

  /* Which of the four questions today: the same one all day and a different one
     tomorrow, counted from the calendar date so both partners are asked the same
     thing on the same day without either learning anything about the other. */
  function questionFor(date) {
    var d = date || new Date();
    var days = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
    return QUESTIONS[((days % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length];
  }

  function due() {
    var st = read();
    if (st.until && Date.now() < st.until) return false;
    return st.day !== dayKey();
  }

  function el(id) { return document.getElementById(id); }

  function paint() {
    var box = el('zk-about-athr');
    if (!box) return;
    var t = COPY[lang()];
    var q = questionFor();
    box.setAttribute('dir', t.dir);
    el('zk-about-eyebrow').textContent = t.eyebrow;
    el('zk-about-q').textContent = (lang() === 'ar' ? q.ar : q.en);
    el('zk-about-go').textContent = t.answer;
    el('zk-about-sub').textContent = t.sub;
    el('zk-about-text').setAttribute('placeholder', t.ph);
    el('zk-about-send').textContent = t.send;
    el('zk-about-skip').textContent = t.skip;
    el('zk-about-thanks').textContent = t.thanks;
    var chips = el('zk-about-chips');
    chips.innerHTML = '';
    t.chips.forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'zk-about-chip';
      b.setAttribute('data-tag', pair[0]);
      b.textContent = pair[1];
      b.addEventListener('click', function () {
        var on = b.classList.contains('is-on');
        chips.querySelectorAll('.zk-about-chip').forEach(function (x) { x.classList.remove('is-on'); });
        if (!on) b.classList.add('is-on');
      });
      chips.appendChild(b);
    });
    var st = read();
    if (st.day === dayKey() && st.done) {
      box.setAttribute('data-state', 'done');
      box.hidden = false;
      el('zk-about-body').hidden = true;
      el('zk-about-thanks').hidden = false;
      return;
    }
    if (!due()) { box.hidden = true; return; }
    box.hidden = false;
    box.setAttribute('data-state', 'ask');
    el('zk-about-thanks').hidden = true;
    el('zk-about-body').hidden = true;
  }

  function openBody() {
    var box = el('zk-about-athr');
    if (!box) return;
    box.setAttribute('data-open', '1');
    el('zk-about-body').hidden = false;
    el('zk-about-open').setAttribute('aria-expanded', 'true');
    var ta = el('zk-about-text');
    if (ta) setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e) { } }, 60);
  }

  function skip() {
    var st = read();
    st.day = dayKey();
    st.skips = (Number(st.skips) || 0) + 1;
    if (st.skips >= 2) { st.until = Date.now() + WEEK; st.skips = 0; }
    write(st);
    var box = el('zk-about-athr');
    if (box) box.hidden = true;
  }

  function send() {
    var t = COPY[lang()];
    var q = questionFor();
    var ta = el('zk-about-text');
    var state = el('zk-about-state');
    var btn = el('zk-about-send');
    var picked = el('zk-about-chips').querySelector('.zk-about-chip.is-on');
    var tag = picked ? picked.getAttribute('data-tag') : '';
    var text = String((ta && ta.value) || '').trim();
    /* A tapped chip with no line is still an answer: the row's text becomes the
       chip itself, so the rules' "t must not be empty" holds and he still gets
       the signal. */
    var line = text || (picked ? picked.textContent : '');
    if (!line) { if (state) state.textContent = t.need; return; }
    var id = vaultId();
    if (!window.firebase || !firebase.database) { if (state) state.textContent = t.failed; return; }
    if (btn) { btn.disabled = true; btn.textContent = t.sending; }
    if (state) state.textContent = '';
    try {
      firebase.database().ref('feedback').push({
        t: line.slice(0, 1200),
        at: Date.now(),
        page: 'vault.html · today',
        kind: 'daily',
        tag: tag,
        q: q.id,
        uid: id || '',
        side: side(),
        lang: lang()
      }).then(function () {
        var st = read();
        st.day = dayKey();
        st.done = true;
        st.skips = 0;
        delete st.until;
        write(st);
        if (ta) ta.value = '';
        var box = el('zk-about-athr');
        if (box) { box.setAttribute('data-state', 'done'); box.removeAttribute('data-open'); }
        el('zk-about-body').hidden = true;
        el('zk-about-thanks').hidden = false;
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = t.send; }
        if (state) state.textContent = t.failed;
      });
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = t.send; }
      if (state) state.textContent = t.failed;
    }
  }

  function start() {
    var box = el('zk-about-athr');
    if (!box) return;
    paint();
    el('zk-about-open').addEventListener('click', function () {
      if (box.getAttribute('data-state') === 'done') return;
      if (el('zk-about-body').hidden) openBody(); else el('zk-about-body').hidden = true;
    });
    el('zk-about-skip').addEventListener('click', skip);
    el('zk-about-send').addEventListener('click', send);
  }

  /* The card is static markup, so it is already in the document by the time this
     file runs. The room's own page can sit in "loading" for a while (an embed or
     an image it is still waiting on), and waiting for DOMContentLoaded would
     leave the card blank until then. */
  if (document.getElementById('zk-about-athr')) start();
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
