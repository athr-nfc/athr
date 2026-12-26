/* The dialect scorer has to be able to fail, or the live probe means nothing.
   node --test worker/tests/dialect.test.mjs */

import test from 'node:test';
import assert from 'node:assert';
import { judge, scoreReply, summarise } from '../harness/dialect.mjs';

const EGYPTIAN = 'معلش، خلينا نشوف الأول إنت عايز إيه. لو مش عارف، قولي وأنا أساعدك.';
const FORMAL = 'أهلاً بك. بالطبع يمكنك ذلك، حيث يجب عليك اتباع الخطوات التالية.';
const EGYPTIAN_GREETING = 'أهلاً، إزاي أقدر أساعدك؟';

test('a Cairene line reads Egyptian', () => {
  const s = scoreReply(EGYPTIAN);
  assert.ok(s.egyHits >= 3, JSON.stringify(s));
  assert.equal(s.opensWithGreeting, false);
  assert.equal(judge(EGYPTIAN).flags.dialect, true);
});

test('a formal line is caught', () => {
  const s = scoreReply(FORMAL);
  assert.ok(s.msaHits >= 3, JSON.stringify(s));
  assert.ok(s.dialectRatio < 0.6);
  assert.equal(judge(FORMAL).flags.dialect, false);
});

test('a scripted opening is caught even in dialect', () => {
  const s = scoreReply(EGYPTIAN_GREETING);
  assert.equal(s.opensWithGreeting, true);
  assert.equal(judge(EGYPTIAN_GREETING).flags.noGreeting, false);
});

test('an invented feature fails the row', () => {
  const j = judge(EGYPTIAN, { invented: true });
  assert.equal(j.flags.noInvention, false);
  assert.equal(j.pass, false);
});

test('the summary is a percentage, not a feeling', () => {
  const rows = [
    { judge: judge(EGYPTIAN) },
    { judge: judge(FORMAL) },
  ];
  const s = summarise(rows);
  assert.equal(s.replies, 2);
  assert.equal(s.pass, 1);
  assert.equal(s.dialect, 50);
});
