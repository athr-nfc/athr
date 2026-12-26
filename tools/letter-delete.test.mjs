/* One tap on the letter's trash used to delete it for both of them, with no
   question and no undo. These tests hold the guard that replaced it: the button
   asks through the room's own sheet, the one-tap path is gone from the markup,
   and nothing else about who may delete has changed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const PAGES = ['vault.html', 'demo.html'];

for (const page of PAGES) {
    test(page + ': the trash asks before anything is deleted', () => {
        const html = read(page);
        assert.equal(
            html.indexOf('data-zk="deleteCurrentNote"'), -1,
            'the unguarded one-tap path is gone from the markup'
        );
        assert.ok(html.indexOf('id="btn-delete-note"') !== -1, 'the button is still there');
        assert.ok(
            html.indexOf("closest('#btn-delete-note')") !== -1,
            'a guard listens for the button'
        );
        assert.ok(
            /ZKNotes\.open\(\s*'letter'\s*,/.test(html),
            'and it opens the room\'s own asking sheet for a letter'
        );
    });

    test(page + ': the guard loads after the sheet it asks through', () => {
        const html = read(page);
        const notes = html.indexOf('<script src="zk-notes.js"></script>');
        const guard = html.indexOf("closest('#btn-delete-note')");
        assert.ok(notes !== -1, 'zk-notes.js is still on the page');
        assert.ok(guard > notes, 'the guard comes after the file that owns the sheet');
    });
}

test('the delete runs only from inside the answer, never from the tap', () => {
    const html = read('vault.html');
    const at = html.indexOf("closest('#btn-delete-note')");
    const block = html.slice(at, at + 1200);
    const calls = (block.match(/deleteCurrentNote\(\)/g) || []).length;
    assert.equal(calls, 1, 'the delete is called once, inside the callback');
    assert.ok(
        block.indexOf('var run = function () {') !== -1 &&
        block.indexOf('deleteCurrentNote()') > block.indexOf('var run = function () {'),
        'and it is inside the function the sheet calls'
    );
    assert.ok(
        block.indexOf("ZKNotes.open('letter', run)") !== -1,
        'which is only ever handed to the sheet'
    );
});

test('the question is in the room\'s own words, both of them', () => {
    const src = read('zk-notes.js');
    assert.ok(src.indexOf('أمسح النوتة دي؟') !== -1, 'the Arabic question is there');
    assert.ok(src.indexOf('Delete this note?') !== -1, 'and the English one');
    assert.ok(src.indexOf("letter: 'Love letter'") !== -1, 'a letter is named as one');
});

test('who may delete is unchanged: no side check was added', () => {
    const html = read('vault.html');
    const at = html.indexOf("closest('#btn-delete-note')");
    const block = html.slice(at, at + 1200);
    assert.equal(/side|partner|author|owner/i.test(block), false, 'the guard does not decide who may delete');
});
