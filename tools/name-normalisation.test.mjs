import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ZK = require('../lookup-sync.js');

test('Arabic diacritics are not a different name', () => {
  assert.equal(ZK.sameName('نُور عادل', 'نور عادل'), true);
  assert.equal(ZK.normName('نُور عادل'), ZK.normName('نور عادل'));
});

test('alef forms, ta marbuta and alef maqsura fold together', () => {
  assert.equal(ZK.sameName('أحمد', 'احمد'), true);
  assert.equal(ZK.sameName('إيمان', 'ايمان'), true);
  assert.equal(ZK.sameName('آمنة', 'امنه'), true);
  assert.equal(ZK.sameName('سلمى', 'سلمي'), true);
});

test('a doubled letter is a typo, not a second person', () => {
  assert.equal(ZK.sameName('Yassinn', 'Yasin'), true);
  assert.equal(ZK.sameName('Merna', 'Mernaa'), true);
  assert.equal(ZK.sameName('Yassen', 'Yasenn'), true);
});

test('case, spaces and the joiner are not names either', () => {
  assert.equal(ZK.sameName('  Yassen   &  Merna ', 'yassen و merna'), true);
  assert.equal(ZK.sameName('نور-عادل', 'نور عادل'), true);
});

test('two genuinely different names stay different', () => {
  assert.equal(ZK.sameName('Yassen', 'Merna'), false);
  assert.equal(ZK.sameName('نور', 'نوره'), false);
  assert.equal(ZK.sameName('Sara', 'Sarah'), false);
  assert.equal(ZK.sameName('', ''), false);
  assert.equal(ZK.sameName('   ', 'نور'), false);
});

test('the comparison never rewrites the display name', () => {
  const typed = 'نُور عادل';
  ZK.sameName(typed, 'نور عادل');
  assert.equal(typed, 'نُور عادل');
});

test('the planner reports a couple split across two rooms by spelling', () => {
  const users = {
    'vzkqwoqyhzpa': { sessions: { a: 1 }, settings: { dualAuth: { a_u: 'نور عادل', b_u: 'عادل حسن' } } },
    'vzkqsx6lyqct': { sessions: {}, settings: { dualAuth: { a_u: 'نُور عادل', b_u: 'عادل حسن' } } }
  };
  const out = ZK.plan(users, {});
  const split = out.conflicts.filter(c => c.kind === 'same-name');
  assert.equal(split.length > 0, true);
  assert.equal(split.some(c => c.rooms.includes('vzkqwoqyhzpa') && c.rooms.includes('vzkqsx6lyqct')), true);
});

test('honest limit: a different vowel is not folded, and the code says so', () => {
  /* Yassen and Yassinn are two rooms in the live data. This comparison does not
     fold them, and must not pretend to: 'e' and 'i' are different letters, not
     a diacritic, a double or an alef form. Catching that needs a different
     rule, and it is not this one. */
  assert.equal(ZK.sameName('Yassen', 'Yassinn'), false);
});

test('two different couples are not reported as one', () => {
  const users = {
    a: { settings: { dualAuth: { a_u: 'Yassen', b_u: 'Merna' } } },
    b: { settings: { dualAuth: { a_u: 'Radwan', b_u: 'Jana' } } }
  };
  const out = ZK.plan(users, {});
  assert.equal(out.conflicts.filter(c => c.kind === 'same-name').length, 0);
});
