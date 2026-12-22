const puppeteer = require('puppeteer-core');

const BASE = process.env.BASE || 'http://127.0.0.1:8103';

const SETUP = `(() => {
  const CH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
  function key(ms) {
    let t = ms, out = '';
    for (let i = 0; i < 8; i++) { out = CH[t % 64] + out; t = Math.floor(t / 64); }
    for (let i = 0; i < 12; i++) out += CH[Math.floor(Math.random() * 64)];
    return out;
  }
  const now = Date.now(), day = 86400000;
  let my = 'A', other = 'B';
  try { const s = getChatSides(); my = s.mySide; other = s.partnerSide; } catch (e) {}

  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const today0 = t0.getTime(), yest0 = today0 - day;
  const H = h => h * 3600e3;
  const rows = [
    { ms: yest0 + H(21), me: false, d: { type: 'text', txt: 'The kettle is on the shelf above the sink now.', at: '21:10' } },
    { ms: yest0 + H(22) + 4 * 60e3, me: false, d: { type: 'audio', url: 'audio/placeholder.m4a', at: '22:04' } },
    { ms: today0 + H(9) + 18 * 60e3, me: false, d: { type: 'text', txt: 'The plant opened a new leaf this morning. I took it as a good sign.', at: '9:18' } },
    { ms: today0 + H(9) + 22 * 60e3, me: false, d: { type: 'image', url: 'plant/7-full.png', at: '9:22' } },
    { ms: today0 + H(9) + 24 * 60e3, me: true, d: { type: 'text', txt: 'Nine weeks and it finally likes us.', at: '9:24' } }
  ];

  const data = {};
  rows.forEach(r => {
    const k = key(r.ms);
    data[k] = Object.assign({ user: r.me ? my : other }, r.d);
  });
  const snap = { forEach: cb => { Object.keys(data).sort().forEach(k => cb({ key: k, val: () => data[k] })); } };

  const ref = path => ({
    on(ev, cb) { if (ev === 'value' && String(path).indexOf('/messages') > -1) setTimeout(() => cb(snap), 40); return this; },
    once() { return Promise.resolve({ val: () => ({}), exists: () => true }); },
    update() { return Promise.resolve(); },
    set() { return Promise.resolve(); },
    push() { return { key: 'x', set() { return Promise.resolve(); } }; },
    remove() { return Promise.resolve(); },
    onDisconnect() { return { update() { return Promise.resolve(); }, remove() { return Promise.resolve(); }, set() { return Promise.resolve(); } }; }
  });
  window.firebaseData = { goOnline() {}, ref, database() { return window.firebaseData; } };
  try { SanctuaryEngine.getActiveUID = () => 'demo-room'; } catch (e) { console.log('uid stub failed', e.message); }
  try { SanctuaryEngine.ensureAuth = () => Promise.reject(new Error('demo')); } catch (e) {}

  const kill = id => { const el = document.getElementById(id); if (el) el.remove(); };
  kill('zk-vault-waiting'); kill('global-loading');

  document.getElementById('profile-overlay').classList.add('show');
  document.body.classList.add('chat-open');
  const nm = document.getElementById('msg-name'); if (nm) nm.innerText = 'Nour';
  const av = document.getElementById('msg-avatar'); if (av) av.src = 'assets/athar-avatar-maroon.svg';
  const st = document.getElementById('partner-status-ind');
  if (st) { st.style.display = ''; st.innerText = 'Online now'; }
  const so = document.getElementById('so-pre'); if (so) so.src = 'assets/athar-avatar-maroon.svg';
  const myp = document.getElementById('my-pre'); if (myp) myp.src = 'assets/athar-avatar-maroon.svg';

  window.__demoListenChat();
  return true;
})()`;

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--force-color-profile=srgb', '--hide-scrollbars']
  });

  async function shot(page, w, h, dsf, out) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: dsf });
    await new Promise(r => setTimeout(r, 400));
    await page.evaluate(() => {
      const c = document.getElementById('soul-chat-msgs');
      if (c) { c.style.scrollBehavior = 'auto'; c.scrollTop = c.scrollHeight; }
    });
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: out });
    console.log('shot', out, w + 'x' + h + '@' + dsf);
  }

  const p = await b.newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message.slice(0, 200)));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.goto(BASE + '/demo.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await new Promise(r => setTimeout(r, 3500));
  const ok = await p.evaluate(SETUP);
  await new Promise(r => setTimeout(r, 1500));
  const count = await p.evaluate(() => document.getElementById('soul-chat-msgs').children.length);
  console.log('setup', ok, 'rendered children', count);
  await shot(p, 390, 844, 2, '/downloads/chat-b-390.png');
  await shot(p, 1280, 900, 1, '/downloads/chat-b-1280.png');

  // the settings behind the three dots
  await p.evaluate(() => {
    const s = document.getElementById('soul-settings');
    s.classList.add('open');
    document.getElementById('my-pre').src = 'assets/athar-avatar-maroon.svg';
    document.getElementById('so-pre').src = 'assets/athar-avatar-maroon.svg';
    const n = document.getElementById('in-my-name'); if (n) n.value = 'Yossif';
    const a = document.getElementById('in-soul-nick'); if (a) a.value = 'Nour';
    const b2 = document.getElementById('in-my-nick'); if (b2) b2.value = 'Y';
    if (typeof updateFbStatusBadge === 'function') updateFbStatusBadge(true);
  });
  await shot(p, 390, 844, 2, '/downloads/chat-b-settings-390.png');
  await shot(p, 1280, 900, 1, '/downloads/chat-b-settings-1280.png');
  await p.evaluate(() => { const s = document.getElementById('soul-settings'); s.scrollTop = s.scrollHeight; });
  await new Promise(r => setTimeout(r, 400));
  await shot(p, 390, 844, 2, '/downloads/chat-b-settings-bottom-390.png');

  console.log('errors', JSON.stringify(errs.slice(0, 8)));
  await b.close();
})();
