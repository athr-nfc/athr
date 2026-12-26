import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('an admin wipe declares the destruction before it removes', () => {
    const html = read('vault.html');
    const at = html.indexOf('function zkAdminDestroy');
    assert.ok(at !== -1, 'the helper exists');
    const body = html.slice(at, at + 420);
    const intent = body.indexOf('ZKSafety.allowDestroy');
    const remove = body.indexOf('.remove()');
    assert.ok(intent !== -1, 'it marks the intent');
    assert.ok(intent < remove, 'before the removal');
});

test('the three clear helpers go through it, with no bare remove left', () => {
    const html = read('vault.html');
    for (const name of ['window.wipeVault', 'window.resetPlantOnly', 'window.resetNoteData']) {
        const at = html.indexOf(name + ' = async function');
        assert.ok(at !== -1, name + ' exists');
        const body = html.slice(at, at + 2600);
        assert.ok(body.indexOf('zkAdminDestroy') !== -1, name + ' marks its intent');
        /* a bare remove inside these would be held by the safety layer and
           resolve anyway - the alert would claim a wipe that never happened */
        assert.equal(/db\.ref\([^)]*\)\.remove\(\)/.test(body), false, name + ' has no bare remove');
    }
});

test('the reason is the erase guard, and the way out is exposed', () => {
    const safety = read('vault-safety.js');
    assert.ok(safety.indexOf("reason: 'would-erase'") !== -1);
    assert.ok(safety.indexOf('allowDestroy: function') !== -1);
    /* the precedent the fix follows */
    const html = read('vault.html');
    assert.ok(html.indexOf("ZKSafety.allowDestroy('users/' + folder)") !== -1, 'deleteVaultNode already did this');
});
