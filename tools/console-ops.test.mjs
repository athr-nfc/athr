/* The console's second half, tested without a browser or a database.
   Run: node --test tools/console-ops.test.mjs

   These cases are the claims the new screens make: a room that cannot let a
   partner in is reported as critical, a name that routes to the wrong room is
   reported as a door into the wrong room, a restore writes only what is gone,
   and a backup run that failed is never reported as fine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Ops = require('../console-ops.js');

const NOW = 1766700000000; // a fixed clock, so "ago" cannot drift a test

function room(over) {
    return Object.assign({
        settings: {
            dualAuth: { a_u: 'Omar', b_u: 'Layla', a_pv: 'v1', b_pv: 'v2' },
            authEmails: { a: 'u_omar@zekra.app', b: 'u_layla@zekra.app' },
            status: 'active'
        },
        sessions: {
            d1: { at: NOW - 5000, lastSeen: NOW - 1000, side: 'A', device: 'iPhone', platform: 'iOS', email: 'u_omar@zekra.app' }
        }
    }, over || {});
}

test('a healthy room raises nothing', () => {
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room() },
        cards: { tok1: { v: 'omar', s: 'A', on: true, e: 'u_omar@zekra.app' } },
        lookup: { omar: { folder: 'omar', side: 'A', name: 'Omar' }, layla: { folder: 'omar', side: 'B', name: 'Layla' } },
        invites: {},
        errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    assert.equal(out.counts.critical, 0);
    assert.equal(out.counts.error, 0);
    assert.equal(out.rooms.length, 1);
    assert.equal(out.rooms[0].name, 'Omar and Layla');
});

test('a partner with no password verifier is critical: they cannot sign in', () => {
    const r = room();
    delete r.settings.dualAuth.b_pv;
    const out = Ops.analyze({
        now: NOW,
        users: { omar: r },
        cards: {}, lookup: {}, invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    const f = out.findings.filter(x => x.code === 'room.no_verifier_B');
    assert.equal(f.length, 1);
    assert.equal(f[0].severity, 'critical');
});

test('a name that routes to another room is a door into the wrong room', () => {
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room(), other: room() },
        cards: {},
        lookup: { omar: { folder: 'other', side: 'A', name: 'Omar' }, layla: { folder: 'omar', side: 'B', name: 'Layla' } },
        invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } }, other: { '1': { at: NOW - 1000 } } }
    });
    const f = out.findings.filter(x => x.code === 'room.lookup_wrong_folder_a');
    assert.equal(f.length, 1);
    assert.equal(f[0].severity, 'critical');
});

test('a card that opens a room which is gone is reported', () => {
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room() },
        cards: { tok9: { v: 'ghost', s: 'A', on: true } },
        lookup: { omar: { folder: 'omar', side: 'A', name: 'Omar' }, layla: { folder: 'omar', side: 'B', name: 'Layla' } },
        invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    assert.equal(out.findings.filter(x => x.code === 'card.orphan').length, 1);
});

test('an invite finished into a missing room is critical', () => {
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room() },
        cards: {},
        lookup: { omar: { folder: 'omar', side: 'A', name: 'Omar' }, layla: { folder: 'omar', side: 'B', name: 'Layla' } },
        invites: { t1: { state: 'claimed', claim: { vault: 'nowhere', uid: 'u1', at: NOW - 1000 } } },
        errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    const f = out.findings.filter(x => x.code === 'invite.claim_no_vault');
    assert.equal(f.length, 1);
    assert.equal(f[0].severity, 'critical');
});

test('a device signed in with an address the room does not list is critical', () => {
    const r = room();
    r.sessions.d2 = { at: NOW - 9000, lastSeen: NOW - 500, side: 'B', device: 'Windows', platform: 'Windows', email: 'stranger@example.com' };
    const out = Ops.analyze({
        now: NOW,
        users: { omar: r },
        cards: {}, lookup: {}, invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    const f = out.findings.filter(x => x.code === 'room.device_foreign_email');
    assert.equal(f.length, 1);
    assert.equal(f[0].severity, 'critical');
});

test('session risk ranks a foreign address above a plain long-lived device', () => {
    const r = room();
    r.sessions.d2 = { at: NOW - 9000, lastSeen: NOW - 500, side: 'B', device: 'Windows', platform: 'Windows', email: 'stranger@example.com' };
    r.sessions.d3 = { at: NOW - 9000, lastSeen: NOW - 500, side: 'A', device: 'Mac', platform: 'macOS', email: 'u_omar@zekra.app' };
    const a = Ops.analyze({
        now: NOW,
        users: { omar: r },
        cards: {}, lookup: {}, invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    const risk = Ops.sessionRisk({ rooms: a.rooms, now: NOW });
    const foreign = risk.filter(x => x.device === 'd2')[0];
    const normal = risk.filter(x => x.device === 'd3')[0];
    assert.ok(foreign, 'the foreign device is listed');
    assert.ok(foreign.score >= 3);
    assert.ok(!normal || foreign.score > normal.score);
});

test('error triage names the feature, the room and recurrence', () => {
    const errors = {
        fp1: {
            fingerprint: 'fp1', title: 'Failed to load resource', category: 'resource',
            component: 'vault.html', page: 'vault.html', vault: 'omar', severity: 'warning',
            status: 'open', count: 1, firstSeen: NOW - 5 * 86400000, lastSeen: NOW - 1000
        }
    };
    const t = Ops.errorTriage({ errors, fixes: [], now: NOW });
    assert.equal(t.rows.length, 1);
    assert.equal(t.rows[0].feature, 'The room');
    assert.equal(t.rows[0].room, 'omar');
    assert.equal(t.rows[0].recurring, true, 'a row seen over five days keeps coming back');
    assert.equal(t.counts.recurring, 1);
});

test('a fix and a test are read from the history, not from the error row', () => {
    const errors = {
        fp1: { fingerprint: 'fp1', title: 'x', category: 'db', component: 'vault.html', page: 'vault.html', vault: 'omar', severity: 'error', status: 'open', count: 1, firstSeen: NOW - 1000, lastSeen: NOW - 1000 }
    };
    const fixes = [
        { kind: 'error:fixed', target: 'fp1', at: NOW - 500 },
        { kind: 'error:tested', target: 'fp1', at: NOW - 100 }
    ];
    const t = Ops.errorTriage({ errors, fixes, now: NOW });
    assert.equal(t.rows[0].fixed, NOW - 500);
    assert.equal(t.rows[0].tested, NOW - 100);
    assert.equal(t.counts.fixed, 1);
    assert.equal(t.counts.tested, 1);
});

test('the diff knows what is missing, what is empty, what changed and what is new', () => {
    const live = { a: 'kept', b: '', c: 'changed', d: { e: 'deep' } };
    const snap = { a: 'kept', b: 'gone now', c: 'original', d: { e: 'deep' }, f: 'never came back' };
    const d = Ops.diffSnapshot(live, snap);
    assert.deepEqual(d.missing, ['f']);
    assert.deepEqual(d.emptyNow, ['b']);
    assert.deepEqual(d.changed, ['c']);
    assert.deepEqual(d.addedSince, []);
});

test('a restore writes only what is gone, and never deletes what was added since', () => {
    const live = { a: 'kept', b: '', c: 'changed on purpose', added: 'new' };
    const snap = { a: 'kept', b: 'old value', c: 'original' };
    const plan = Ops.restorePlan(live, snap);
    assert.deepEqual(Object.keys(plan.writes).sort(), ['b']);
    assert.equal(plan.writes.b, 'old value');
    assert.equal(plan.refused, 1, 'the changed value is reported, not written');
    assert.ok(!('added' in plan.writes));
});

test('a restore of an identical room writes nothing', () => {
    const snap = { a: 1, b: { c: [1, 2, 3] } };
    const plan = Ops.restorePlan(JSON.parse(JSON.stringify(snap)), snap);
    assert.equal(plan.count, 0);
});

test('a long restore is capped and says how much it held back', () => {
    const live = {};
    const snap = {};
    for (let i = 0; i < 450; i++) snap['k' + i] = 'v';
    const plan = Ops.restorePlan(live, snap);
    assert.equal(plan.count, 400);
    assert.equal(plan.held, 50);
});


test('the lookup key is the one the sign-in page uses, not a lower-cased name', () => {
    /* SanctuaryEngine.toLookupKey: NFC, lower-case, encodeURIComponent, then a
       few escapes. A first version of this console used the name itself and
       reported every Arabic name and every name with a space as a broken door. */
    assert.equal(Ops.lookupKeyOf('Nour Adel'), 'nour%20adel');
    assert.equal(Ops.lookupKeyOf('  NOUR   ADEL '), 'nour%20%20%20adel');
    assert.equal(Ops.lookupKeyOf('نور'), encodeURIComponent('نور'));
    assert.equal(Ops.lookupKeyOf('a.b'), 'a%2Eb');
    assert.equal(Ops.lookupKeyOf('x/y'), 'x%2Fy');
    assert.equal(Ops.lookupKeyOf('Nour%20Adel'), 'nour%20adel', 'an already-encoded name keys the same row');
    assert.equal(Ops.lookupKeyOf(''), '');
});

test('a name filed under the sign-in key is not reported as missing', () => {
    const key = Ops.lookupKeyOf('Layla Hassan');
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room({ settings: { dualAuth: { a_u: 'Omar Ali', b_u: 'Layla Hassan', a_pv: 'v', b_pv: 'v' }, authEmails: { a: 'a@x', b: 'b@x' }, status: 'active' } }) },
        cards: {},
        lookup: { [Ops.lookupKeyOf('Omar Ali')]: { folder: 'omar', side: 'A', name: 'Omar Ali' }, [key]: { folder: 'omar', side: 'B', name: 'Layla Hassan' } },
        invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    assert.equal(out.findings.filter(f => f.code.indexOf('lookup_missing') === 0).length, 0);
});


test('a row under cards/ with no vault id is pre-card content, not a broken card', () => {
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room() },
        cards: { omar: { stories: ['x'], moods: {} } },
        lookup: { [Ops.lookupKeyOf('Omar')]: { folder: 'omar', side: 'A', name: 'Omar' }, [Ops.lookupKeyOf('Layla')]: { folder: 'omar', side: 'B', name: 'Layla' } },
        invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    assert.equal(out.findings.filter(f => f.code.indexOf('card') === 0).length, 0);
});

test('a phone signed in with a Google-linked address the room lists is not an intruder', () => {
    const r = room();
    r.settings.authEmails.google = 'someone@gmail.com';
    r.sessions.d2 = { at: NOW - 9000, lastSeen: NOW - 500, side: 'A', device: 'Mac', platform: 'macOS', email: 'someone@gmail.com' };
    const out = Ops.analyze({
        now: NOW,
        users: { omar: r },
        cards: {}, lookup: {}, invites: {}, errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    assert.equal(out.findings.filter(f => f.code === 'room.device_foreign_email').length, 0);
});


/* The safety gate that landed while this console was in review: a remove under
   users/ whose target is non-empty is held unless the intent was declared. The
   model here is vault-safety.js decideRemove -> 'would-erase'. */
function gateModel(value) {
    var intent = {};
    return {
        ZKSafety: { allowDestroy: function (p) { intent[p] = Date.now(); } },
        remove: function (p) {
            if (value && !intent[p]) return 'held:would-erase';
            return 'removed';
        }
    };
}

test('the console declares the intent before removing a session row', () => {
    const g = gateModel('an Android row');
    const path = 'users/Radwan/sessions/dmy0u96w73tznn3';
    assert.equal(g.remove(path), 'held:would-erase', 'without the intent the gate holds it');
    const marked = Ops.markDestroy(g, path);
    assert.equal(marked, true);
    assert.equal(g.remove(path), 'removed', 'with the intent the remove goes through');
});

test('a room with no safety gate still removes', () => {
    assert.equal(Ops.markDestroy({}, 'users/x/sessions/y'), false);
    assert.equal(Ops.markDestroy(null, 'users/x/sessions/y'), false);
    assert.equal(Ops.markDestroy({ ZKSafety: { allowDestroy: function () { throw new Error('no'); } } }, 'users/x'), false);
});

test('the index clashes the sync refused to settle are shown, with both rooms and device counts', () => {
    const engine = {
        lookupSync: {
            at: 1,
            conflicts: [{ key: 'youssef', kept: 'janjona', rooms: ['janjona', 'Radwan'], devices: [0, 7] }]
        }
    };
    const lines = Ops.clashLines(engine);
    assert.equal(lines.length, 1);
    assert.equal(lines[0].key, 'youssef');
    assert.equal(lines[0].kept, 'janjona');
    assert.match(lines[0].text, /janjona \(0 devices\) vs Radwan \(7 devices\)/);
    assert.deepEqual(Ops.clashLines({}), []);
    assert.deepEqual(Ops.clashLines(null), []);
});

test('the nightly backup is never called fine when the last run failed', () => {
    const runs = [{ created_at: new Date(NOW - 2 * 3600000).toISOString(), conclusion: 'failure', run_number: 9, html_url: 'https://example/9' }];
    const b = Ops.backupStatus(runs, NOW);
    assert.equal(b.state, 'failed');
    assert.match(b.detail, /failed/);
});

test('a backup that has not run in two days is late, not fine', () => {
    const runs = [{ created_at: new Date(NOW - 50 * 3600000).toISOString(), conclusion: 'success', run_number: 8 }];
    assert.equal(Ops.backupStatus(runs, NOW).state, 'stale');
});

test('a fresh successful backup is fine', () => {
    const runs = [{ created_at: new Date(NOW - 3 * 3600000).toISOString(), conclusion: 'success', run_number: 8 }];
    assert.equal(Ops.backupStatus(runs, NOW).state, 'ok');
});

test('no run at all is unknown, not a pass', () => {
    assert.equal(Ops.backupStatus([], NOW).state, 'unknown');
});

test('a page name becomes the feature a person can act on', () => {
    assert.equal(Ops.featureOf('vault.html'), 'The room');
    assert.equal(Ops.featureOf('login.html', 'login.html'), 'Sign-in');
    assert.equal(Ops.featureOf('some-other.js'), 'some-other (script)');
});

/* The two card problems are not the same problem. A card that was never made
   and a card that was switched off both used to read "has no working card",
   which sent the master looking for a card that never existed. */
function cardsOf(cards) {
    const out = Ops.analyze({
        now: NOW,
        users: { omar: room() },
        cards,
        lookup: { omar: { folder: 'omar', side: 'A', name: 'Omar' }, layla: { folder: 'omar', side: 'B', name: 'Layla' } },
        invites: {},
        errors: {},
        backups: { omar: { '1': { at: NOW - 1000 } } }
    });
    return out.rooms[0].findings.filter((f) => /^room\.no_card_/.test(f.code));
}

test('a side with no card at all says the card was never made', () => {
    const found = cardsOf({ t1: { v: 'omar', s: 'A', on: true, e: 'u_omar@zekra.app' } });
    assert.equal(found.length, 1);
    assert.equal(found[0].code, 'room.no_card_B');
    assert.equal(found[0].title, 'Partner B has no card');
    assert.match(found[0].detail, /was ever made/);
    assert.doesNotMatch(found[0].detail, /switched off/);
});

test('a side whose cards are all off says the card is switched off', () => {
    const found = cardsOf({
        t1: { v: 'omar', s: 'A', on: true, e: 'u_omar@zekra.app' },
        t2: { v: 'omar', s: 'B', on: false, e: 'u_layla@zekra.app' }
    });
    assert.equal(found.length, 1);
    assert.equal(found[0].code, 'room.no_card_B');
    assert.match(found[0].title, /switched off/);
    assert.match(found[0].detail, /switched off/);
});

test('a card labelled with the wrong side is not counted as that side', () => {
    const found = cardsOf({
        t1: { v: 'omar', s: 'A', on: true, e: 'u_omar@zekra.app' },
        t2: { v: 'omar', s: 'A', on: true, e: 'u_layla@zekra.app' }
    });
    assert.equal(found.length, 1);
    assert.equal(found[0].title, 'Partner B has no card');
});
