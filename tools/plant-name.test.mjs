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
    assert.ok(/if \(name\) \{[\s\S]{0,260}closeGate\(\);/.test(SCRIPT), 'a stored name closes the gate');
    assert.ok(SCRIPT.indexOf("state.mode = 'first';") !== -1, 'only an empty node asks');
});

test('a guest, or no database at all, is never locked out of the room', () => {
    assert.ok(SCRIPT.indexOf('if (isGuest()) return;') !== -1, 'guests are not asked');
    assert.ok(/if \(!d \|\| !state\.vault\) \{ retryPending\(\); return; \}/.test(SCRIPT),
        'with no database the room simply opens');
});

test('a refused write says so, keeps the name, and does not close as if it saved', () => {
    const save = SCRIPT.slice(SCRIPT.indexOf('function save()'), SCRIPT.indexOf('/* the name the room should show'));
    assert.ok(/publish\(name\);/.test(save), 'the name is published even when the write failed');
    assert.ok(/writeLocal\(name\);/.test(save), 'and kept on the device');
    assert.ok(/leavePending\(name\);/.test(save), 'a name that did not land is left where the next visit finds it');
    assert.ok(/setError\('Saved on this phone\. We will try again\.'\)/.test(save), 'the card says it did not save');
    assert.ok(/textContent = 'Go in'/.test(save), 'and offers the way through');
    const failure = save.slice(save.indexOf('leavePending(name);'));
    assert.ok(failure.indexOf('closeGate()') === -1, 'the card does not come down on the failure path');
    assert.ok(/if \(state\.through\) \{ closeGate\(\); return; \}/.test(save), 'only the second tap goes in');
    assert.ok(/function retryPending\(\)/.test(SCRIPT) && /setInterval\(retryPending/.test(SCRIPT), 'the retry runs quietly on its own');
});

test('a name that did not land is left where any device can find it', () => {
    assert.ok(/function pendingNode\(\) \{ return 'users\/' \+ state\.vault \+ '\/plant_name_pending'; \}/.test(SCRIPT),
        'the pending name lives under the vault node the room already writes');
    assert.ok(SCRIPT.indexOf("'plant_meta/' + state.vault + '/name'") === -1 && SCRIPT.indexOf("NODE + '/' + state.vault + '/name'") !== -1,
        'and the name itself stays where it was');
    const adopt = SCRIPT.slice(SCRIPT.indexOf('function adoptPending('), SCRIPT.indexOf('function wire()'));
    assert.ok(/d\.ref\(pendingNode\(\)\)\.once\('value'\)/.test(adopt), 'a device reads the pending name');
    assert.ok(/pushUp\(name\)/.test(adopt), 'and puts it up');
    assert.ok(/settlePending\(name\);/.test(adopt), 'and settles it once it lands');
    assert.ok(/readLocal\(pendingKey\(\)\)/.test(adopt), 'the phone that typed it is still a source too');
});

test('a name the database already holds always wins over a pending one', () => {
    const load = SCRIPT.slice(SCRIPT.indexOf('function load()'), SCRIPT.indexOf('function adoptPending('));
    const nameBranch = load.slice(load.indexOf('if (name) {'), load.indexOf('return adoptPending'));
    assert.ok(/settlePending\(name\);/.test(nameBranch), 'a stored name settles anything pending to itself');
    assert.ok(nameBranch.indexOf('adoptPending') === -1, 'and never reaches the pending path');
    const retry = SCRIPT.slice(SCRIPT.indexOf('function retryPending()'), SCRIPT.indexOf('function save()'));
    assert.ok(/if \(there\) \{ settlePending\(there\); publish\(there\);/.test(retry), 'a retry never overwrites a name that is already there');
});

test('a refused read never asks a partner who already named her here', () => {
    const tail = SCRIPT.slice(SCRIPT.indexOf("}).catch(function () {"), SCRIPT.indexOf('function adoptPending('));
    assert.ok(/if \(!local\) publish\(''\);/.test(tail), 'with no device copy the room opens unnamed rather than gating');
    assert.ok(/var local = readLocal\(localKey\(\)\);/.test(SCRIPT), 'the device copy is read first');
    const adopt = SCRIPT.slice(SCRIPT.indexOf('function adoptPending('), SCRIPT.indexOf('function wire()'));
    assert.ok(/var name = waiting \|\| local \|\| readLocal\(pendingKey\(\)\);/.test(adopt),
        'an empty node with a name anywhere puts it back instead of asking again');
});

test('the card may only stand in the way when the node was read and is empty', () => {
    const load = SCRIPT.slice(SCRIPT.indexOf('function load()'), SCRIPT.indexOf('function wire()'));
    const gates = (load.match(/paintGate\(\)/g) || []).length;
    assert.equal(gates, 1, 'exactly one place raises the card');
    assert.ok(load.indexOf("state.mode = 'first';") < load.indexOf('paintGate();'), 'and only on the empty path');
    const guard = load.slice(load.indexOf('function adoptPending('), load.indexOf('paintGate();'));
    assert.ok(/if \(!name\) \{/.test(guard), 'the card waits for every source to come back empty');
    assert.ok(/if \(isGuest\(\)\) return;/.test(guard), 'a guest is still never asked');
});

test('the plant rename button opens the same card, not a second path', () => {
    assert.ok(SCRIPT.indexOf("var edit = $('zk-btn-edit-plant-name');") !== -1, 'the button is taken over');
    assert.ok(SCRIPT.indexOf("state.mode = 'rename';") !== -1, 'in rename mode');
    assert.ok(SCRIPT.indexOf('Change her name') !== -1, 'with its own heading');
});

test('the page loads the card and its styles', () => {
    /* the version number moves whenever the card's styles change, so a phone
       that already has the old file fetches the new one; the page must keep
       linking the stylesheet, whatever the stamp */
    assert.ok(/href="plant-name\.css\?v=\d+"/.test(PAGE), 'stylesheet linked');
    assert.ok(PAGE.indexOf('src="plant-name.js?v=1"') !== -1, 'script loaded');
});
