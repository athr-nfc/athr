/* How we feel · proved without a browser.

   The restructure is mostly markup, so this test reads the page itself and
   checks the things that would silently break:

   1. the tab bar says what he asked for: Plant · TODAY TASK · How we feel · Together;
   2. the four doors point at four chapters that exist, and the chapter ids match
      the door keys one for one;
   3. what Little Moments held (composer, tone buttons, filter chips, feed) is
      still inside the same panel, with the same ids, so the room's own script
      keeps binding it;
   4. the TODAY TASK tab keeps its content and gains the card's mount;
   5. the two chapters that have no behaviour are inert: every control inside
      them is disabled, and neither the page nor our-feeling.js writes anything
      (no storage, no database, no rules).

   Run: node --test tools/our-feeling.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const PAGE = read('vault.html');
const SCRIPT = read('our-feeling.js');
const STYLE = read('our-feeling.css');

/* the panel, so every later assertion is scoped to the tab it belongs to */
function panel(id) {
    const open = PAGE.indexOf('data-zk-panel="' + id + '"');
    assert.ok(open !== -1, 'panel ' + id + ' exists');
    const start = PAGE.lastIndexOf('<section', open);
    const end = PAGE.indexOf('</section>', open);
    return PAGE.slice(start, end);
}

const FEELING = panel('moments');
const TASKS = panel('rituals');
const PLANT = panel('space');
const TOGETHER = panel('together');

test('the tab bar reads Plant · TODAY TASK · How we feel · Together', () => {
    const bar = PAGE.slice(PAGE.indexOf('class="zk-modal-tabs"'), PAGE.indexOf('</nav>', PAGE.indexOf('class="zk-modal-tabs"')));
    const labels = [...bar.matchAll(/<span[^>]*>([^<]+)<\/span>/g)]
        .map((m) => m[1].trim())
        .filter((t) => /^[A-Za-z][A-Za-z ']+$/.test(t));
    assert.deepEqual(labels, ['Plant', 'TODAY TASK', 'How we feel', 'Together']);
    assert.equal((bar.match(/data-zk-tab="/g) || []).length, 4, 'four slots, none added or removed');
    assert.ok(bar.indexOf('data-zk-tab="space"') < bar.indexOf('data-zk-tab="rituals"'), 'Plant first');
    assert.ok(bar.indexOf('data-zk-tab="rituals"') < bar.indexOf('data-zk-tab="moments"'), 'TODAY TASK second');
    assert.ok(bar.indexOf('data-zk-tab="moments"') < bar.indexOf('data-zk-tab="together"'), 'How we feel third, Together last');
});

test('the four doors point at four chapters, and the ids match one for one', () => {
    const doors = [...FEELING.matchAll(/data-of-door="([a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(doors, ['state', 'repair', 'tasks', 'memory']);
    doors.forEach((key) => {
        assert.ok(FEELING.indexOf('id="of-sec-' + key + '"') !== -1, 'chapter for ' + key + ' exists');
    });
    assert.equal((FEELING.match(/class="of-chapter"/g) || []).length, 4, 'four chapters, no more');
});

test('the Arabic sits under the two hard phrases and nowhere else', () => {
    const arabic = [...FEELING.matchAll(/class="of-door-ar"[^>]*>([^<]+)</g)].map((m) => m[1].trim());
    assert.deepEqual(arabic, ['في حاجة بيننا؟', 'جلسة الصلح']);
    assert.equal((FEELING.match(/of-door-ar/g) || []).length, 2, 'two doors carry it, the other two do not');
});

test('what Little Moments held is still there, with the same ids, in the same panel', () => {
    ['id="zk-moments-form"', 'id="zk-input-moment-text"', 'id="zk-moment-tone-hint"',
        'id="zk-moments-feed"', 'id="zk-filter-forme-name"'].forEach((id) => {
            assert.ok(FEELING.indexOf(id) !== -1, id + ' is inside How we feel');
        });
    assert.equal((FEELING.match(/class="zk-tone-btn/g) || []).length, 2, 'both tone buttons');
    assert.equal((FEELING.match(/class="zk-filter-chip/g) || []).length, 4, 'all four filter chips');
    assert.ok(FEELING.indexOf('data-filter="for-me"') !== -1);
    /* and it sits inside the memory chapter, not loose in the panel */
    const memory = FEELING.slice(FEELING.indexOf('id="of-sec-memory"'));
    assert.ok(memory.indexOf('id="zk-moments-form"') !== -1, 'the composer lives in the memory chapter');
    assert.ok(memory.indexOf('id="zk-moments-feed"') !== -1, 'the feed lives in the memory chapter');
});

test('the TODAY TASK tab keeps its content and gains the card', () => {
    ['id="zk-ritual-card-question"', 'id="zk-dq-text"', 'id="zk-ritual-card-photo"',
        'id="zk-ritual-card-note"', 'id="zk-ritual-card-doodle"', 'id="zk-ritual-card-voice"',
        'id="zk-past-days-toggle"'].forEach((id) => {
            assert.ok(TASKS.indexOf(id) !== -1, id + ' stayed in TODAY TASK');
        });
    assert.ok(TASKS.indexOf('id="zk-today-mount"') !== -1, 'the card has its slot at the top of the tab');
    assert.ok(TASKS.indexOf('id="zk-today-mount"') < TASKS.indexOf('zk-ritual-card-question'), 'the card comes first');
});

test('the plant and Together are untouched', () => {
    ['id="zk-space-board"', 'id="zk-branch-sunny"', 'id="zk-branch-talk"',
        'id="zk-btn-pocket-hug"', 'id="zk-knowme-mount"'].forEach((id) => {
            assert.ok(PLANT.indexOf(id) !== -1, id + ' still in the plant');
        });
    assert.ok(PLANT.indexOf('zk-room-growth') !== -1, 'the growth card is still in the plant');
    assert.ok(PLANT.indexOf('zk-action-row') !== -1, 'and so is the action row');
    assert.ok(PLANT.indexOf('of-door') === -1, 'no door leaked into the plant');
    assert.ok(TOGETHER.indexOf('id="tg-root"') !== -1, 'Together still renders into its own root');
    assert.ok(TOGETHER.indexOf('of-') === -1, 'and gained nothing of ours');
});

test('the two chapters with no behaviour are inert', () => {
    ['of-sec-state', 'of-sec-repair'].forEach((key) => {
        const start = FEELING.indexOf('id="' + key + '"');
        const next = FEELING.indexOf('class="of-chapter"', start + 10);
        const block = FEELING.slice(start, next === -1 ? undefined : next);
        const controls = block.match(/<(input|button)\b[^>]*>/g) || [];
        assert.ok(controls.length > 0, key + ' has controls');
        controls.forEach((c) => {
            assert.ok(/\bdisabled\b/.test(c), key + ' control is disabled: ' + c.slice(0, 70));
        });
        assert.ok(/class="of-soon"/.test(block), key + ' says it is not open yet');
    });
});

test('nothing here writes: no storage, no database, no rules', () => {
    assert.ok(!/localStorage|sessionStorage/.test(SCRIPT), 'no browser storage');
    assert.ok(!/firebase|\.ref\(|\.set\(|\.push\(|\.update\(/.test(SCRIPT), 'no database call');
    assert.ok(!/database\.rules|\.write\b/.test(SCRIPT), 'no rule or write path');
    /* the only things the script does are reads and scrolls */
    const writes = SCRIPT.match(/\.(setItem|removeItem|set|update|push|remove)\(/g) || [];
    assert.deepEqual(writes, [], 'no write call of any kind');
});

test('the page loads the tab and its script', () => {
    /* any cache-busting version is fine: what matters is that the tab's own
       stylesheet is linked, not which ?v= the page happens to carry */
    assert.ok(/href="our-feeling\.css\?v=\d+"/.test(PAGE), 'the stylesheet is linked');
    assert.ok(/src="our-feeling\.js\?v=\d+"/.test(PAGE), 'the script is loaded, at whatever version the page carries');
    assert.ok(STYLE.indexOf('.of-doors') !== -1, 'the doors are styled');
    assert.ok(STYLE.indexOf('#zk-today-mount .zk-today-card-open') !== -1,
        'the card does not offer a way into the tab it is already in');
});
