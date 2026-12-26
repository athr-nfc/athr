/* THE ROOM'S NAME · proved without a browser.

   1. the card exists in the room, with the words he wrote and the Arabic line
      under them, and the room is hidden behind it while it is up;
   2. the name is mandatory: the button starts disabled and only a non-empty
      name enables it;
   3. one name per vault: it is kept at plant_meta/<vault>/name, which both
      people can read and write, and nothing in the code hard-codes a name;
   4. the plant's rename button opens the same card instead of a second path.

   Run: node --test tools/plant-name.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const PAGE = read('vault.html');
const SCRIPT = read('plant-name.js');
const STYLE = read('plant-name.css');
const RULES = JSON.parse(read('database.rules.json'));

/* ------------------------------------------------------------------ the page */

test('the card is in the room, with his words and the Arabic under them', () => {
    assert.ok(PAGE.indexOf('id="zk-naming-gate"') !== -1, 'the gate is in the page');
    assert.ok(PAGE.indexOf('I will stay here with you both. Name me.') !== -1, 'the line he wrote');
    assert.ok(PAGE.indexOf('أنا هفضل هنا معاكم. سمّوني.') !== -1, 'and the Arabic underneath it');
    assert.ok(PAGE.indexOf('id="zk-naming-input"') !== -1, 'there is a field');
    assert.ok(PAGE.indexOf('id="zk-naming-save"') !== -1, 'and a way to keep it');
    /* the button starts disabled: the room cannot be entered unnamed */
    const save = PAGE.slice(PAGE.indexOf('id="zk-naming-save"'), PAGE.indexOf('>', PAGE.indexOf('id="zk-naming-save"')));
    assert.ok(/\bdisabled\b/.test(save), 'the button is disabled until a name is typed');
});

test('the room is hidden behind the card while it is up', () => {
    assert.ok(/is-naming \.zk-modal-tabs[\s\S]{0,80}display: none !important/.test(STYLE), 'the bar is hidden');
    assert.ok(/is-naming \.zk-tab-panel[\s\S]{0,80}display: none !important/.test(STYLE), 'and the tabs with it');
    assert.ok(SCRIPT.indexOf("classList.add('is-naming')") !== -1, 'the script raises it');
    assert.ok(SCRIPT.indexOf("classList.remove('is-naming')") !== -1, 'and takes it down once she is named');
});

test('the name is mandatory, and only a non-empty one is accepted', () => {
    assert.ok(/save\.disabled = !String\(input\.value \|\| ''\)\.trim\(\)/.test(SCRIPT), 'empty means disabled');
    assert.ok(/if \(!name\) \{ setError/.test(SCRIPT), 'an empty name is refused with a line, not a silent no');
});

/* ------------------------------------------------------------------ the name */

test('one name per vault, kept where both of them can read and write it', () => {
    const rule = RULES.rules.plant_meta.$vault.name;
    assert.ok(rule, 'plant_meta/<vault>/name exists');
    assert.ok(rule['.write'].indexOf("authEmails") !== -1, 'both partners may write it');
    assert.ok(rule['.validate'].indexOf('length <= 40') !== -1, 'and it is a short string');
    assert.ok(SCRIPT.indexOf("'plant_meta/' + state.vault + '/name'") === 0 ||
        SCRIPT.indexOf("NODE + '/' + state.vault + '/name'") !== -1, 'the script reads and writes that node');
});

test('the markup carries no name at all, not even for a moment', () => {
    const demo = read('demo.html');
    assert.ok(PAGE.indexOf('id="zk-room-plant-name">Our Rose') === -1, 'the heading ships empty');
    assert.ok(demo.indexOf('id="zk-room-plant-name">Our Rose') === -1, 'and so does the demo');
    assert.ok(PAGE.indexOf('e.g. Our Rose') === -1, 'the settings placeholder names nothing');
    assert.ok(demo.indexOf('e.g. Our Rose') === -1, 'nor in the demo');
    assert.ok(PAGE.indexOf('id="zk-room-plant-name"></h3>') !== -1, 'an empty heading is what a nameless room shows');
});

test('nothing hard-codes a name any more', () => {
    assert.ok(SCRIPT.indexOf('Our Rose') === -1, 'the card never invents one');
    const companion = read('zekra-companion.js');
    const fn = companion.slice(companion.indexOf('function getSharedPlantName()'), companion.indexOf('function getLedgerTotal()'));
    assert.ok(fn.indexOf("window.ZKPlantName") !== -1, 'the room asks the card first');
    assert.ok(fn.indexOf("return 'Our Rose'") === -1, 'and no longer falls back to a fixed name');
});

test('the second partner finds her already named, and never sees the card', () => {
    /* a name on the node closes the gate before it is painted */
    assert.ok(/if \(name\) \{[\s\S]{0,120}closeGate\(\);/.test(SCRIPT), 'a stored name closes the gate');
    assert.ok(SCRIPT.indexOf("state.mode = 'first';") !== -1, 'only an empty node asks');
});

test('a guest, or no database at all, is never locked out of the room', () => {
    assert.ok(SCRIPT.indexOf('if (isGuest()) return;') !== -1, 'guests are not asked');
    assert.ok(/if \(!d \|\| !state\.vault\) \{ retryPending\(\); return; \}/.test(SCRIPT),
        'with no database the room simply opens');
});

test('a refused write lets her in, keeps the name on her phone, and tries again', () => {
    /* the failure path is the same as the success path: she goes in */
    const enter = SCRIPT.slice(SCRIPT.indexOf('var enter = function (kept)'), SCRIPT.indexOf('var d = db();', SCRIPT.indexOf('var enter = function (kept)')));
    assert.ok(/publish\(name\);/.test(enter), 'the name is published even when the write failed');
    assert.ok(/writeLocal\(name\);/.test(enter), 'and kept on the device');
    assert.ok(/setPending\(kept \? '' : name\);/.test(enter), 'a name that did not land is queued for a quiet retry');
    assert.ok(/closeGate\(\);/.test(enter), 'and the card comes down');
    assert.ok(SCRIPT.indexOf('.catch(function () { enter(false); })') !== -1, 'a refused write goes down that path');
    assert.ok(/function retryPending\(\)/.test(SCRIPT) && /setInterval\(retryPending/.test(SCRIPT), 'the retry runs quietly on its own');
});

test('a refused read never asks a partner who already named her here', () => {
    const tail = SCRIPT.slice(SCRIPT.indexOf("}).catch(function () {"));
    assert.ok(/if \(!local\) publish\(''\);/.test(tail), 'with no device copy the room opens unnamed rather than gating');
    assert.ok(/var local = readLocal\(localKey\(\)\);/.test(SCRIPT), 'the device copy is read first');
    assert.ok(/if \(local\) \{ setPending\(local\); retryPending\(\); return; \}/.test(SCRIPT),
        'an empty node with a device copy puts the name back instead of asking again');
});

test('the card may only stand in the way when the node was read and is empty', () => {
    const load = SCRIPT.slice(SCRIPT.indexOf('function load()'), SCRIPT.indexOf('function wire()'));
    const gates = (load.match(/paintGate\(\)/g) || []).length;
    assert.equal(gates, 1, 'exactly one place raises the card');
    assert.ok(load.indexOf("state.mode = 'first';") < load.indexOf('paintGate();'), 'and only on the empty-node path');
});

test('the plant rename button opens the same card, not a second path', () => {
    assert.ok(SCRIPT.indexOf("var edit = $('zk-btn-edit-plant-name');") !== -1, 'the button is taken over');
    assert.ok(SCRIPT.indexOf("state.mode = 'rename';") !== -1, 'in rename mode');
    assert.ok(SCRIPT.indexOf('Change her name') !== -1, 'with its own heading');
});

test('the page loads the card and its styles', () => {
    assert.ok(PAGE.indexOf('href="plant-name.css?v=1"') !== -1, 'stylesheet linked');
    assert.ok(PAGE.indexOf('src="plant-name.js?v=1"') !== -1, 'script loaded');
});
