// Before publishing rules: read the live rules out of the console and diff them
// against this file; then prove, on a real account, the refusals the change is
// supposed to make. Publish only when the baseline shows what you expect.
// Twice on 26 Dec a baseline run stopped a change that would otherwise have
// gone out - one of them on the main agent's word.
//
// Why a test and not a note in the rules file: the RTDB parser rejects comments,
// so a note in database.rules.json breaks the deploy. Whoever touches the rules
// next runs the suite and reads this file instead.
//
// Run: node --test tools/rules-publish.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raw = readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8');
const rules = () => JSON.parse(raw);

/* The nodes this file publishes. Adding one on purpose means adding it here in
   the same commit - that is the whole point: a node cannot appear, or vanish,
   without a person looking at this list. */
const EXPECTED_TOP_LEVEL = [
    '.read', '.write',
    'accounts', 'admin_config', 'admin_recovery', 'alerts', 'audit', 'cards',
    'dq', 'errors', 'feedback', 'invites', 'knowme', 'knowme_meta',
    'master_logs', 'orders_database', 'plant_meta', 'presence', 'repairs',
    'safety_audit', 'system', 'together', 'users', 'vault_backups', 'zekra_orders'
];

test('the rules file parses, and it is only the rules', () => {
    const d = rules();
    assert.deepEqual(Object.keys(d), ['rules'], 'the file is a single "rules" document');
    assert.equal(typeof d.rules, 'object');
});

test('no comments smuggled into the JSON', () => {
    const walk = (node, path) => {
        if (!node || typeof node !== 'object') return;
        for (const k of Object.keys(node)) {
            assert.ok(!/^(\/\/|\/\*|#|_comment)/.test(k), 'a comment-looking key at ' + (path || '<root>') + ': ' + k);
            walk(node[k], path + '/' + k);
        }
    };
    walk(rules());
});

test('the published node list is exactly the one we intend', () => {
    const keys = Object.keys(rules().rules).sort();
    const expected = EXPECTED_TOP_LEVEL.slice().sort();
    const missing = expected.filter((k) => keys.indexOf(k) === -1);
    const added = keys.filter((k) => expected.indexOf(k) === -1);
    assert.deepEqual(missing, [], 'nodes expected but absent - a partial edit would drop them');
    assert.deepEqual(added, [], 'nodes present but not intended here - add them to EXPECTED_TOP_LEVEL deliberately');
});

test('the master-only nodes stay master-only', () => {
    for (const node of ['repairs', 'vault_backups']) {
        const r = rules().rules[node];
        assert.ok(r && r['.read'], node + ' has a read rule');
        assert.ok(/admin_zekra_9454@zekra\.com/.test(r['.read']), node + ' names the master address');
        assert.ok(/auth != null/.test(r['.read']), node + ' refuses a signed-out visitor');
    }
});
