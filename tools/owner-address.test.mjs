import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, '..', 'sanctuary-engine.js'), 'utf8');

/* The engine is a browser script. These two helpers are pure, so they are read
   out of it and exercised here without a database, a DOM or Firebase. */
function loadEngine() {
  const noop = () => {};
  const store = { getItem: () => null, setItem: noop, removeItem: noop, clear: noop };
  const window = {
    addEventListener: noop, removeEventListener: noop,
    localStorage: store, sessionStorage: store,
    location: { href: 'https://example.test/', origin: 'https://example.test', replace: noop, reload: noop },
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    navigator: { onLine: true, userAgent: 'node' }
  };
  const document = {
    addEventListener: noop, removeEventListener: noop, readyState: 'complete',
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => ({ style: {}, setAttribute: noop, appendChild: noop }),
    body: { appendChild: noop }, documentElement: { style: {}, setAttribute: noop },
    cookie: ''
  };
  const firebase = { initializeApp: () => ({ database: () => ({ ref: () => ({}) }), auth: () => ({}) }) };
  const fn = new Function('window', 'document', 'firebase', 'navigator', 'self', 'location', src + '\nreturn window.SanctuaryEngine;');
  return fn(window, document, firebase, window.navigator, window, window.location);
}

const Engine = loadEngine();

test('every address a row already carries is collected, first row first, no duplicates', () => {
  const rows = [
    { folder: 'first', owner: 'a@zekra.app' },
    { folder: 'second', owner: 'b@zekra.app' },
    { folder: 'third', owner: 'a@zekra.app' },
    { folder: 'fourth' }
  ];
  assert.deepEqual(Engine.ownerAddresses(rows), ['a@zekra.app', 'b@zekra.app']);
  assert.deepEqual(Engine.ownerAddresses([]), []);
  assert.deepEqual(Engine.ownerAddresses(null), []);
});

test('the row whose owner authenticated is the row that chooses the room', () => {
  const rows = [
    { folder: 'yassinn', owner: 'first@zekra.app', side: 'A' },
    { folder: 'yassen', owner: 'second@zekra.app', side: 'B' }
  ];
  assert.equal(Engine.rowForEmail(rows, 'second@zekra.app').folder, 'yassen');
  assert.equal(Engine.rowForEmail(rows, 'SECOND@zekra.app').folder, 'yassen');
  assert.equal(Engine.rowForEmail(rows, 'nobody@zekra.app'), null);
  assert.equal(Engine.rowForEmail(rows, ''), null);
  assert.equal(Engine.rowForEmail(null, 'second@zekra.app'), null);
});

test('two rows on one name: the correct password for the second one is not called wrong', () => {
  /* The case that fails today: a name resolves to two rows, the first row's
     address does not authenticate, and the sign-in stops there and blames the
     password. With the owner list first, the second row's address is tried and
     it authenticates - and it is that row's folder the session opens. */
  const rows = [
    { folder: 'Yassinn', owner: 'yassinn@zekra.app', side: 'A', name: 'Yassinn' },
    { folder: 'yassen', owner: 'yassen@zekra.app', side: 'A', name: 'yassen' }
  ];
  const tried = [];
  const passwords = { 'yassen@zekra.app': 'right-one' };
  let attempt = null;
  for (const email of Engine.ownerAddresses(rows)) {
    tried.push(email);
    if (passwords[email] === 'right-one') { attempt = { email }; break; }
  }
  assert.deepEqual(tried, ['yassinn@zekra.app', 'yassen@zekra.app']);
  assert.equal(attempt.email, 'yassen@zekra.app');
  const room = Engine.rowForEmail(rows, attempt.email).folder;
  assert.equal(room, 'yassen');
});
