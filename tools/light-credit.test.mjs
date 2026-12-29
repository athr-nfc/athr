/* The question of the day earns its +3, proved without a browser.

   The rules allow reading dq/<vault>/<day>/q and dq/<vault>/<day>/<side>, and
   nothing at dq/<vault> itself. The code used to read the whole node, the
   refusal was swallowed, and the question never counted. These tests hold the
   read to the paths the rules allow, and hold the credit to once a day under a
   key that survives midnight.

   Run: node --test tools/light-credit.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('zekra-companion.js');

test('the question is read one allowed path at a time, never the whole node', () => {
    const block = SRC.slice(SRC.indexOf('const base = `dq/${cardId}/${day}`;'), SRC.indexOf('/* the moments the room already holds carry their own stamps */'));
    assert.ok(block.indexOf("read(base + '/q')") !== -1, 'the question index');
    assert.ok(block.indexOf("read(base + '/A')") !== -1, 'side A');
    assert.ok(block.indexOf("read(base + '/B')") !== -1, 'side B');
    assert.ok(!/ref\(`dq\/\$\{cardId\}`\)/.test(SRC), 'the whole dq/<vault> node is never read');
});

test('an answer is what proves it, and the key is the one we published', () => {
    const block = SRC.slice(SRC.indexOf("const base = `dq/${cardId}/${day}`;"), SRC.indexOf('/* the moments the room already holds carry their own stamps */'));
    assert.ok(block.indexOf("tasks.set('task_' + day + '_question'") !== -1, 'task_<day>_question');
    assert.ok(/if \(a \|\| b\)/.test(block), 'either side answering is enough');
    assert.ok(/days\.add\(day\)/.test(block), 'and the day counts, so the +5 lands too');
});

test('a credit proved today is not thrown away at midnight', () => {
    assert.ok(/\^task_\\d\{4\}-\\d\{2\}-\\d\{2\}_question\$/.test(SRC) ||
        SRC.indexOf('/^task_\\d{4}-\\d{2}-\\d{2}_question$/') !== -1, 'the ledger keeps question credits');
    const keeper = SRC.slice(SRC.indexOf('A question credit is proved on the day'), SRC.indexOf('anything the old rules awarded'));
    assert.ok(/eligible\[key\] = Number\(ledger\[key\]\) \|\| LIGHT\.task;/.test(keeper), 'and keeps them at their value');
});

test('the tab carries the count, so the day is not hidden behind a pot', () => {
    const page = read('vault.html');
    const at = page.indexOf('id="zk-tab-btn-rituals"');
    const bar = page.slice(at, page.indexOf('</button>', at));
    assert.ok(bar.indexOf('id="zk-ritual-progress-badge"') !== -1, 'the count sits on the TODAY TASK tab itself');
    assert.ok(bar.indexOf('zk-today-tab-badge') !== -1, 'and is drawn as a badge, not a fraction');
    assert.ok(/id="zk-ritual-progress-badge"[^>]*hidden/.test(bar), 'empty until the day is known, so a done day shows nothing');
    const demo = read('demo.html');
    assert.ok(demo.indexOf('id="zk-ritual-progress-badge"') !== -1, 'the demo room carries the same badge');
});

test('the pot and the tab say the same number, and both go quiet at the end of the day', () => {
    const js = read('plant-today.js');
    const pot = js.slice(js.indexOf('function paintPot'), js.indexOf('function paint(s)'));
    assert.ok(pot.indexOf("getElementById('zk-pet-today-badge')") !== -1, 'the pot keeps its count');
    assert.ok(pot.indexOf("getElementById('zk-ritual-progress-badge')") !== -1, 'the tab carries it too');
    assert.equal((pot.match(/hidden = !waiting/g) || []).length, 2, 'both hide the moment nothing is waiting');
    assert.ok(pot.indexOf('String(left)') !== -1, 'the number is what is still open, not a fraction of what is done');
    assert.ok(!/\$\{doneCount\}\/5/.test(read('zekra-companion.js')), 'nothing writes a done/5 fraction over it');
});

test('the badge survives the rule that hides the tab counters', () => {
    const streak = read('plant-streak.css');
    assert.ok(/#zk-corner-modal \.zk-tab-count\s*\{\s*display: none !important;/.test(streak.replace(/\n/g, ' ').replace(/\s+/g, ' ')) ||
        /#zk-corner-modal[^{]*\.zk-tab-count[^{]*\{[^}]*display:\s*none\s*!important/.test(streak),
        'plant-streak.css hides every .zk-tab-count inside the room');
    const today = read('plant-today.css');
    assert.ok(/#zk-corner-modal \.zk-tab-btn > \.zk-today-tab-badge \{[^}]*display: inline-flex !important/.test(today),
        'so the badge has to win on specificity, not on load order');
    assert.ok(/#zk-corner-modal \.zk-tab-btn > \.zk-today-tab-badge\[hidden\] \{[^}]*display: none !important/.test(today),
        'and still be hidden when the day is done');
});

test('a changed badge reaches a browser that has the old one cached', () => {
    ['vault.html', 'demo.html'].forEach((page) => {
        const html = read(page);
        assert.ok(html.indexOf('plant-today.css?v=2') !== -1, page + ' asks for the new stylesheet');
        assert.ok(/plant-today\.js\?v=\d+/.test(html), page + ' asks for the script, at whatever version the page carries');
    });
});
