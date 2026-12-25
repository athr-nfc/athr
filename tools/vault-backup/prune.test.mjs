/* The retention rule deletes audit days, so it gets a test.
   Run: node --test tools/vault-backup/prune.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import { dayKeysOlderThan, today } from './lib.mjs';

const iso = (day) => day.slice(0, 4) + '-' + day.slice(4, 6) + '-' + day.slice(6, 8);
const cutoff = '2026-06-28';           /* 180 days before 2026-12-25 */

test('a day before the cutoff is pruned', () => {
    assert.deepEqual(dayKeysOlderThan({ '20260627': {} }, cutoff), ['20260627']);
});

test('the cutoff day itself is kept', () => {
    assert.deepEqual(dayKeysOlderThan({ '20260628': {} }, cutoff), []);
});

test('today is never pruned, whatever the cutoff says', () => {
    const now = today().replace(/-/g, '');
    assert.deepEqual(dayKeysOlderThan({ [now]: {} }, '2999-01-01'), []);
});

test('a future day is never pruned', () => {
    assert.deepEqual(dayKeysOlderThan({ '20991231': {} }, cutoff), []);
});

test('the whole current year is not pruned by a mid-year cutoff', () => {
    /* this is the bug: 20261225 used to be pruned because '2026-12-25'
       sorts below '20260628' */
    const root = { '20260101': {}, '20260715': {}, '20261224': {}, '20261225': {} };
    const pruned = dayKeysOlderThan(root, cutoff);
    assert.deepEqual(pruned, ['20260101']);
});

test('only keys that are exactly a day are ever touched', () => {
    const root = { '2026': {}, 'audit': {}, '202612': {}, '202612255': {}, '2026-06-01': {} };
    assert.deepEqual(dayKeysOlderThan(root, cutoff), []);
});

test('an empty or missing audit node prunes nothing', () => {
    assert.deepEqual(dayKeysOlderThan(null, cutoff), []);
    assert.deepEqual(dayKeysOlderThan({}, cutoff), []);
});

test('iso() and the cutoff are compared in the same shape', () => {
    assert.equal(iso('20261225'), '2026-12-25');
    assert.ok(iso('20261225') > cutoff);
});
