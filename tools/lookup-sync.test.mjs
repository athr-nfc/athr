/* Who owns a name in the sign-in index.
   Run: node --test tools/lookup-sync.test.mjs

   The case that matters is the first one: a real couple's room and an empty
   second signup both claim "Youssef", and the empty one used to take the name
   on every sync because its folder name sorts later. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Sync = require('../lookup-sync.js');

const K = Sync.keyOf;

function room(a, b, devices) {
    const sessions = {};
    for (let i = 0; i < (devices || 0); i++) sessions['d' + i] = { at: 1, lastSeen: 2, side: 'A' };
    return {
        settings: { dualAuth: { a_u: a, b_u: b, a_pv: 'v', b_pv: 'v' } },
        sessions
    };
}

test('an empty second signup does not take a name from the room that is in use', () => {
    const users = {
        Radwan: room('Youssef', 'Jana', 7),
        janjona: room('Janjona', 'Youssef', 0)
    };
    /* the row as it stands in the database today: the empty room holds it */
    const existing = { [K('Youssef')]: { folder: 'janjona', side: 'B', name: 'Youssef' } };

    const p = Sync.plan(users, existing);

    /* the row stays on janjona, which is what it already said: a refresh, not a
       change of owner. What matters is that Radwan did not take it and that the
       clash is reported. */
    assert.equal(p.write[K('Youssef')].folder, 'janjona');
    const c = p.conflicts.filter(x => x.key === K('Youssef'));
    assert.equal(c.length, 1);
    assert.equal(c[0].kind, 'cross-room');
    assert.equal(c[0].kept, 'janjona');
    assert.deepEqual(c[0].rooms, ['janjona', 'Radwan']);
    assert.deepEqual(c[0].devices, [0, 7], 'the report says which side is the one in use');
});

test('after a person moves the name, the empty room cannot take it back', () => {
    const users = { Radwan: room('Youssef', 'Jana', 7), janjona: room('Janjona', 'Youssef', 0) };
    const existing = { [K('Youssef')]: { folder: 'Radwan', side: 'A', name: 'Youssef' } };

    const p = Sync.plan(users, existing);

    assert.equal(p.write[K('Youssef')].folder, 'Radwan', 'only the room that owns it refreshes it');
    assert.equal(p.conflicts.filter(x => x.key === K('Youssef')).length, 1);
});

test('two rooms with devices claiming one name are left alone and reported', () => {
    const users = { one: room('Nour', 'Adel', 4), two: room('Nour', 'Hassan', 1) };
    const p = Sync.plan(users, {});
    assert.equal(p.write[K('Nour')].folder, 'one', 'the first room writes it; the second cannot take it');
    const c = p.conflicts.filter(x => x.key === K('Nour'));
    assert.equal(c.length, 1);
    assert.equal(c[0].kind, 'same-sync');
});

test('a name nobody claims is written', () => {
    const users = { omar: room('Omar', 'Layla', 1) };
    const p = Sync.plan(users, {});
    assert.equal(p.write[K('Omar')].folder, 'omar');
    assert.equal(p.write[K('Layla')].side, 'B');
    assert.equal(p.write[K('omar')].folder, 'omar', 'the folder name is a name too');
});

test('the same room refreshing its own row is not a conflict', () => {
    const users = { omar: room('Omar', 'Layla', 1) };
    const existing = { [K('Omar')]: { folder: 'omar', side: 'A', name: 'Omar' } };
    const p = Sync.plan(users, existing);
    assert.equal(p.write[K('Omar')].folder, 'omar');
    assert.equal(p.conflicts.length, 0);
});

test('a name claimed by a room that is gone is free again', () => {
    const users = { omar: room('Omar', 'Layla', 1) };
    const existing = { [K('Omar')]: { folder: 'deletedroom', side: 'A', name: 'Omar' } };
    const p = Sync.plan(users, existing);
    assert.equal(p.write[K('Omar')].folder, 'omar');
    assert.equal(p.conflicts.length, 0);
});

test('the result does not depend on the order rooms come back in', () => {
    const a = { Radwan: room('Youssef', 'Jana', 7), janjona: room('Janjona', 'Youssef', 0) };
    const b = { janjona: a.janjona, Radwan: a.Radwan };
    const p1 = Sync.plan(a, {});
    const p2 = Sync.plan(b, {});
    assert.deepEqual(Object.keys(p1.write).sort(), Object.keys(p2.write).sort());
    assert.equal(p1.conflicts.length, p2.conflicts.length);
    assert.equal(p1.conflicts[0].kept, 'Radwan', 'the room with devices keeps it when nobody holds it yet');
});

test('the conflict line names the key, the room kept, and both device counts', () => {
    const line = Sync.describe({ key: 'youssef', kept: 'janjona', rooms: ['janjona', 'Radwan'], devices: [0, 7] });
    assert.match(line, /youssef/);
    assert.match(line, /janjona/);
    assert.match(line, /0 device/);
    assert.match(line, /7 devices/);
});

test('the key is the one the sign-in page builds', () => {
    assert.equal(K('Nour Adel'), 'nour%20adel');
    assert.equal(K('a.b'), 'a%2Eb');
    assert.equal(K(''), '');
});

test('nameHeld: a row is only in the way when it belongs to another room', () => {
    const { nameHeld } = require('../lookup-sync.js');
    assert.equal(nameHeld(null, 'radwan'), '', 'no row, no obstacle');
    assert.equal(nameHeld({}, 'radwan'), '', 'a row with no folder is not a claim');
    assert.equal(nameHeld({ folder: 'radwan' }, 'radwan'), '', 'our own row');
    assert.equal(nameHeld({ folder: 'Radwan' }, 'radwan'), '', 'case is not a different room');
    assert.equal(nameHeld({ folder: 'janjona' }, 'radwan'), 'janjona', 'another room holds it');
    assert.equal(nameHeld({ folder: 'janjona' }, ''), 'janjona', 'no room of ours yet: still theirs');
});
