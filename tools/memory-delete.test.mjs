/* Deleting a memory has to reach the shared record, and the screen has to tell
   the truth about it. The sweep proved the old behaviour: the card left the list,
   the write was refused, and the next load put the note back - on the device that
   deleted it, and never on the other one's.

   These tests hold the shape of the fix and the empty-state rule beside it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('a letter is removed from the shared record before the screen changes', () => {
    const html = read('vault.html');
    const at = html.indexOf('window.deleteCurrentNote = async function');
    assert.ok(at !== -1, 'the delete still exists');
    const body = html.slice(at, at + 1400);
    const call = body.indexOf('await deleteNoteEverywhere(cardId, note)');
    const drop = body.indexOf('loveNotesList = loveNotesList.filter');
    assert.ok(call !== -1, 'it goes to the shared record');
    assert.ok(drop !== -1, 'and it still drops the card');
    assert.ok(call < drop, 'the record goes first, the card second');
    assert.ok(/if \(!gone\) \{[\s\S]*?return;/.test(body), 'and a failed delete leaves the card alone');
    assert.ok(/Could not delete this letter/.test(body), 'saying so plainly');
});

test('the delete is proved by a read-back, not by the write returning', () => {
    const html = read('vault.html');
    const at = html.indexOf('async function deleteNoteEverywhere');
    assert.ok(at !== -1, 'the helper exists');
    const body = html.slice(at, at + 3600);
    assert.ok(body.indexOf('.remove()') !== -1, 'it removes the keys');
    assert.ok(body.indexOf('.once(\'value\')') !== -1, 'and reads the node back');
    assert.ok(/return false/.test(body), 'and can say the note is still there');
});

test('a deliberate delete says so first, or the safety layer holds it', () => {
    const html = read('vault.html');
    const at = html.indexOf('async function deleteNoteEverywhere');
    const body = html.slice(at, at + 3600);
    const intent = body.indexOf('ZKSafety.allowDestroy');
    const remove = body.indexOf('.remove()');
    assert.ok(intent !== -1, 'the intent is marked');
    assert.ok(intent < remove, 'and before the removal, for the exact path');
    /* a remove is a set(null): the safety layer refuses that as would-erase
       unless the path is marked, and the promise resolves anyway */
    const safety = read('vault-safety.js');
    assert.ok(safety.indexOf("reason: 'would-erase'") !== -1, 'the hold this fixes is the erase guard');
    assert.ok(safety.indexOf('allowDestroy: function') !== -1, 'and the way to say it is exposed');
});

test('a moment is deleted the same way, and a refusal keeps it', () => {
    const src = read('zekra-companion.js');
    const at = src.indexOf('async function deleteMoment');
    assert.ok(at !== -1);
    const body = src.slice(at, at + 1200);
    const remove = body.indexOf('.remove()');
    const local = body.indexOf('localState.moments = ');
    assert.ok(remove !== -1 && local !== -1, 'both halves are there');
    assert.ok(remove < local, 'the server goes first');
    assert.ok(body.indexOf('.once(\'value\')') !== -1, 'and the removal is read back');
    assert.ok(/if \(!gone\) return false;/.test(body), 'a refused delete reports itself');
});

test('the empty state waits for the server, on every card that can say "No … yet"', () => {
    const html = read('vault.html');
    const src = read('zekra-companion.js');
    assert.ok(/if \(textEl\) textEl\.innerText = !notesLoaded/.test(html), 'letters: nothing before the first snapshot');
    assert.ok(/container\.innerHTML = plansLoaded/.test(html), 'plans: nothing before the first snapshot');
    assert.ok(/momentsLoaded\s*\n?\s*\?/.test(src), 'moments: nothing before the first snapshot');
    assert.ok(/notesLoaded = true;/.test(html), 'the letters flag is set by a snapshot');
    assert.ok(/plansLoaded = true;/.test(html), 'the plans flag is set by a snapshot');
    assert.ok(/momentsLoaded = true;/.test(src), 'the moments flag is set by a snapshot');
});

test('the delete writes only the vault node, never the unreachable cards copy', () => {
    const html = read('vault.html');
    const at = html.indexOf('async function deleteNoteEverywhere');
    const body = html.slice(at, at + 2400);
    assert.equal(body.indexOf("['users', 'cards']"), -1, 'the cards copy is gone from the write and the read-back');
    assert.ok(body.indexOf("const root = 'users'") !== -1, 'the vault node is the record');
    assert.ok(body.indexOf('once(\'value\')') !== -1, 'and it is still read back');
});

test('the rules are unchanged: a member could already delete their own vault\'s notes', () => {
    const rules = JSON.parse(read('database.rules.json'));
    const folder = rules.rules.users['$folder'];
    assert.equal(folder['$child'], undefined, 'no extra child rule was added on a false premise');
});
