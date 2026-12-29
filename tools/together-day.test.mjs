/* The day's five, proved without a browser and without a database.

   The defect he reported: in the plant, answering one of the five daily
   questions changed the whole set instead of leaving it until the end of the
   day. The cause was that the day's five were decided from this device's own
   memory of them and written again whenever the block opened, and each rebuild
   marked its picks used, so the next rebuild could not pick the same ones.

   What is proved here:

   1. The five survive a reopen, including the order the phone actually uses
      (the used list answers before the day does).
   2. Answering one leaves the other four exactly where they were, and the
      answer stays on its own row.
   3. The other partner's side sees the same five, in the same order.
   4. Two sides building at the same moment end on one set, and only five items
      are marked used for the day.
   5. A new day gives a new five, and the day's own node keeps everything else
      it held.

   Run: node --test tools/together-day.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { makeDb, makeDom, questions, rowsText } from './together-harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BANK_CTX = { window: {} };
vm.createContext(BANK_CTX);
vm.runInContext(read('together-bank.js'), BANK_CTX);
const BANK = BANK_CTX.window.ATHAR_TOGETHER_BANK;

const DAY = '2026-12-29';
const NEXT_DAY = '2026-12-30';
const tick = (ms = 90) => new Promise((r) => setTimeout(r, ms));

function room(db, { side = 'A', clock = new Date(2026, 11, 29, 20, 0, 0) } = {}) {
  const { doc, byId } = makeDom();
  const RealDate = Date;
  const now = { t: clock.getTime() };
  class D extends RealDate {
    constructor(...a) { if (a.length === 0) super(now.t); else super(...a); }
    static now() { return now.t; }
    static UTC(...a) { return RealDate.UTC(...a); }
  }
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    Date: D, Promise, Object, Math, JSON, String, Number, Array, isFinite,
    document: doc,
    localStorage: { getItem: () => null, setItem: () => {} },
    firebase: { database: db.database },
    ATHAR_TOGETHER_BANK: BANK,
    addEventListener: () => {}, removeEventListener: () => {},
  };
  sandbox.window = sandbox;
  sandbox.currentUser = 'testa';
  sandbox.currentSide = side;
  sandbox.__zkPartnerNames = { a: 'Testa', b: 'Testo' };
  vm.createContext(sandbox);
  vm.runInContext(read('together.js'), sandbox);
  sandbox.AtharTogether.boot();
  return { sandbox, byId, now };
}

/* what a phone does: the used list answers before the day does */
async function openThePhone(db, opts) {
  const r = room(db, opts);
  db.deliver('together/testa/deck/used');
  await tick(30);
  db.deliver('together/testa/day/' + (opts && opts.day ? opts.day : DAY));
  await tick();
  return r;
}

const dayNode = (db, day) => ((db.store.together.testa.day || {})[day]) || {};
const usedOn = (db, day) => Object.keys((((db.store.together.testa.deck || {}).used) || {})).filter((k) => db.store.together.testa.deck.used[k] === day);

test('the five stay the same when the block is reopened', async () => {
  const db = makeDb({ auto: false });
  const first = await openThePhone(db);
  const five = questions(first.byId['tg-root']);
  assert.equal(five.length, 5);
  assert.ok(five.every((q) => q && q.length > 3), 'every row carries a question');

  const second = await openThePhone(db);
  assert.deepEqual(questions(second.byId['tg-root']), five, 'the same five, in the same order');
  const third = await openThePhone(db);
  assert.deepEqual(questions(third.byId['tg-root']), five, 'and again after another open');

  assert.equal(usedOn(db, DAY).length, 5, 'only the day\'s five were marked used');
  assert.deepEqual(Object.keys(dayNode(db, DAY).set).sort(), ['bonus', 'challenge', 'game', 'question', 'surprise']);
});

test('answering one leaves the other four where they were', async () => {
  const db = makeDb({ auto: false });
  const r = await openThePhone(db);
  const five = questions(r.byId['tg-root']);
  const rows = r.byId['tg-root'].children[0].children[2].children;
  rows[0].children[0].children[1].children[0].click(); // tick the first row
  await tick();
  assert.deepEqual(questions(r.byId['tg-root']), five, 'the set did not move');
  assert.match(rowsText(r.byId['tg-root'])[0], /\[✓,/, 'the answered row is marked answered');
  const stored = dayNode(db, DAY);
  assert.ok(stored.done && stored.done[Object.keys(stored.set)[0]], 'the tick is stored against the day');

  const again = await openThePhone(db);
  assert.deepEqual(questions(again.byId['tg-root']), five, 'and it survives a reload');
  assert.match(rowsText(again.byId['tg-root'])[0], /\[✓,/, 'with the answer still on its row');
});

test('the other partner sees the same five in the same order', async () => {
  const db = makeDb({ auto: false });
  const a = await openThePhone(db, { side: 'A' });
  const b = await openThePhone(db, { side: 'B' });
  assert.deepEqual(questions(b.byId['tg-root']), questions(a.byId['tg-root']));
});

test('two sides opening at once end on one set', async () => {
  const db = makeDb({ auto: false });
  const a = room(db, { side: 'A' });
  const b = room(db, { side: 'B' });
  // both read the used list and the day before either has written anything
  db.deliver('together/testa/deck/used');
  await tick(20);
  db.deliver('together/testa/day/' + DAY);
  await tick();
  assert.deepEqual(questions(b.byId['tg-root']), questions(a.byId['tg-root']));
  assert.equal(usedOn(db, DAY).length, 5, 'one set, not two');
});

test('a new day gives a new five and keeps the rest of the day', async () => {
  const db = makeDb({ auto: false });
  const r = await openThePhone(db);
  const firstFive = questions(r.byId['tg-root']);
  const yesterdaySet = JSON.stringify(dayNode(db, DAY).set);

  // midnight on the same open room
  r.now.t = new Date(2026, 11, 30, 0, 0, 30).getTime();
  r.sandbox.AtharTogether.checkDay();
  await tick(20);
  db.deliver('together/testa/deck/used');
  await tick(20);
  db.deliver('together/testa/day/' + NEXT_DAY);
  await tick();

  const nextFive = questions(r.byId['tg-root']);
  assert.equal(nextFive.length, 5);
  assert.notDeepEqual(nextFive, firstFive, 'the day turned over');
  assert.equal(JSON.stringify(dayNode(db, DAY).set), yesterdaySet, 'yesterday kept its own five');
  assert.deepEqual(Object.keys(dayNode(db, NEXT_DAY).set).sort(), ['bonus', 'challenge', 'game', 'question', 'surprise']);
});
