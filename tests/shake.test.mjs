/* Three shakes opens the chat - and everything that is not three shakes
   does not.

   The detector is the same code the room runs (shake.js), fed here with
   readings instead of a phone's sensor. Nothing here touches the site.

   node --test tests/shake.test.mjs
*/
import test from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createDetector } = require('../shake.js');

const HZ = 60;
const STEP = 1000 / HZ;

/* a stream of readings, 60 a second, built from a function of time */
function stream(seconds, fn, startAt = 0) {
    const out = [];
    for (let i = 0; i * STEP < seconds * 1000; i++) {
        const t = startAt + i * STEP;
        const a = fn(t / 1000, i);
        out.push({ x: 0 + (a.x || 0), y: 9.81 + (a.y || 0), z: 0 + (a.z || 0), t });
    }
    return out;
}

function run(samples) {
    const d = createDetector();
    let fires = 0;
    for (const s of samples) if (d.feed(s) === 'fire') fires++;
    return fires;
}

test('a phone lying still does not open the chat', () => {
    const s = stream(6, (t, i) => ({ x: Math.sin(i) * 0.05, y: 0, z: Math.cos(i) * 0.05 }));
    assert.strictEqual(run(s), 0);
});

test('walking with the phone in a pocket does not open the chat', () => {
    /* a step is about 2Hz and a few m/s2; it changes the vector by a little */
    const s = stream(10, (t) => ({ x: 3.2 * Math.sin(2 * Math.PI * 1.9 * t), y: 2.6 * Math.sin(2 * Math.PI * 3.8 * t), z: 1.4 * Math.sin(2 * Math.PI * 1.9 * t + 1) }));
    assert.strictEqual(run(s), 0);
});

test('a knock on the table does not open the chat', () => {
    /* one hard spike, then nothing: the phone is on the table and someone
       put a cup down next to it */
    const s = stream(4, (t) => (t > 1 && t < 1.08 ? { x: 42 * Math.sin((t - 1) * 40), y: 0, z: 0 } : { x: 0, y: 0, z: 0 }));
    assert.strictEqual(run(s), 0);
});

test('lifting the phone off a table does not open the chat', () => {
    /* three fast movements, all the same way - which is how a phone comes up
       to be looked at */
    const s = stream(4, (t, i) => {
        const bump = (c) => (t > c && t < c + 0.07 ? { x: 26, y: 8, z: 0 } : { x: 0, y: 0, z: 0 });
        const a = bump(1), b = bump(1.35), c = bump(1.7);
        return { x: a.x + b.x + c.x, y: a.y + b.y + c.y, z: 0 };
    });
    assert.strictEqual(run(s), 0);
});

test('a real back-and-forth shake opens the chat, once', () => {
    /* 4Hz, +-28 m/s2: what a hand does when it shakes a phone */
    const s = stream(3, (t) => (t > 1 ? { x: 28 * Math.sin(2 * Math.PI * 4 * (t - 1)), y: 0, z: 0 } : { x: 0, y: 0, z: 0 }));
    assert.strictEqual(run(s), 1);
});

test('a long shake opens the chat once, not once per back-and-forth', () => {
    /* two seconds of shaking is about twenty direction changes; it is one
       gesture. (A hand that keeps shaking past the cooldown fires again, and
       the room ignores it: the chat is already open by then.) */
    const s = stream(3.4, (t) => (t > 1 ? { x: 30 * Math.sin(2 * Math.PI * 4.5 * (t - 1)), y: 0, z: 0 } : { x: 0, y: 0, z: 0 }));
    assert.strictEqual(run(s), 1);
});

test('two shakes in a row open the chat once', () => {
    const shake = (c) => (t) => (t > c && t < c + 0.9 ? { x: 30 * Math.sin(2 * Math.PI * 4.5 * (t - c)), y: 0, z: 0 } : { x: 0, y: 0, z: 0 });
    const a = shake(1), b = shake(1.6);
    const s = stream(4, (t) => { const p = a(t), q = b(t); return { x: p.x + q.x, y: 0, z: 0 }; });
    assert.strictEqual(run(s), 1);
});

test('two jolts either side of a paused sensor do not add up to a shake', () => {
    /* the tab was in the background: the readings stop, then resume */
    const d = createDetector();
    let fires = 0;
    for (const s of stream(0.5, (t) => ({ x: t > 0.2 ? 30 : 0, y: 0, z: 0 }))) if (d.feed(s) === 'fire') fires++;
    for (const s of stream(0.5, (t) => ({ x: t > 0.2 ? -30 : 0, y: 0, z: 0 }), 3000)) if (d.feed(s) === 'fire') fires++;
    assert.strictEqual(fires, 0);
});

test('a shake that is only two movements is not a shake', () => {
    const s = stream(3, (t) => {
        if (t > 1 && t < 1.08) return { x: 30, y: 0, z: 0 };
        if (t > 1.3 && t < 1.38) return { x: -30, y: 0, z: 0 };
        return { x: 0, y: 0, z: 0 };
    });
    assert.strictEqual(run(s), 0);
});
