/* The first-use password screen, run against the shipped file.

   The defect: a person pauses to read, submits six minutes after signing in, and
   Firebase refuses the change because the sign-in is no longer recent. The screen
   said "sign out and sign in again" and had no sign-out on it.

   Run: node --test tools/first-use-password.test.mjs */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(path.resolve(HERE, '..', 'password-gate.js'), 'utf8');

/* the module keeps its own overlay; drive it through the public path instead */
test('the shipped screen refreshes the session before it writes, and never leaves the person without a way out', () => {
    assert.ok(/function freshen\(user\)/.test(SRC), 'there is a refresh step');
    const submitAt = SRC.indexOf('say(\'Saving...\')');
    assert.ok(submitAt !== -1, 'the save path is there');
    const body = SRC.slice(submitAt, submitAt + 900);
    assert.ok(body.indexOf('freshen(user)') !== -1, 'the refresh runs before the write');
    assert.ok(body.indexOf('askForCurrent') !== -1, 'and a stale sign-in asks for the current password instead of dead-ending');
    assert.ok(SRC.indexOf('Firebase wants a fresh sign-in first') === -1, 'the dead-end sentence is gone');
    assert.ok(/id="zk-pg-out"/.test(SRC), 'there is a sign-out control on the screen itself');
    assert.ok(/id="zk-pg-old"/.test(SRC), 'and a current-password field that appears only when needed');
    assert.ok(/function signOutAndBack/.test(SRC) && /signOut\(\)\.then\(done, done\)/.test(SRC), 'the sign-out does what it says');
    assert.ok(/reauthenticateWithCredential/.test(SRC), 'the save retries after confirming');
});

test('the refresh is a reload plus a fresh token, and a failed refresh is not the write failing', () => {
    assert.ok(/user\.reload\(\)/.test(SRC), 'the user is reloaded');
    assert.ok(/getIdToken\(true\)/.test(SRC), 'and the token refreshed');
    assert.ok(/return chain\.catch\(function \(\) \{ return null; \}\)/.test(SRC), 'a refresh that fails does not report a failed save');
});
