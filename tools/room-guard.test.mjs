/* One person, one room - the guard, and where it is wired in.
   Run: node --test tools/room-guard.test.mjs

   The rule he asked for in his own words ("وما تكررش تاني"): a room is chosen
   by the couple, not by how they spelled their name the day they signed in.
   Two couples were already split across two rooms each before it existed.

   The comparison itself is tested in tools/name-guard.test.js. This file checks
   the two things that file cannot: that the room the person is joining is asked
   about the account as well as the name, and that login.html no longer calls a
   dropped connection somebody else's name.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the invitation asks the account, not only the spelling', () => {
    const html = read('invite.html');
    const at = html.indexOf("form.addEventListener('submit'");
    assert.ok(at !== -1, 'the submit handler is there');
    const body = html.slice(at, at + 9000);
    const account = body.indexOf('roomThisAccountAlreadyHas(myUid)');
    const claim = body.indexOf("invites/' + token + '/claims/' + mySide");
    assert.ok(account !== -1, 'the account is asked which room it already has');
    assert.ok(claim !== -1, 'the claim is still written');
    assert.ok(account < claim, 'and the question comes before the claim');
    assert.ok(/hasroom/.test(body), 'a room it already has is refused, in the page language');
    assert.ok(/roomThisAccountAlreadyHas\(myUid\)[\s\S]{0,400}signOut/.test(body),
        'and the half-made session is dropped before the refusal');
});

test('the invitation reads the account pointer the engine writes', () => {
    const html = read('invite.html');
    assert.ok(html.indexOf("db.ref('accounts/' + uid + '/vaultId').once('value')") !== -1,
        'it reads accounts/<uid>/vaultId');
    assert.ok(html.indexOf('SanctuaryEngine.recordRoomPointer(folderNow)') !== -1,
        'and it writes its own pointer once the room really exists');
    const engine = read('sanctuary-engine.js');
    assert.ok(/static recordRoomPointer\(folder\)/.test(engine), 'the engine owns the write');
    assert.ok(/ref\('accounts\/' \+ u\.uid \+ '\/vaultId'\)/.test(engine), 'at accounts/<uid>/vaultId');
    assert.ok(/recordSideEmail\(folder, sideKey, u\.email\)[\s\S]{0,200}recordRoomPointer\(folder\)/.test(engine),
        'and it is kept current every time somebody is inside their room');
});

test('one person cannot stand on both sides of one invitation by spelling it twice', () => {
    const html = read('invite.html');
    assert.ok(/AthrNames\.same\(name, otherClaim\.him\)/.test(html),
        'the two claims are compared as names, not as derived addresses');
    const engine = read('sanctuary-engine.js');
    assert.ok(/window\.AthrNames\.same\(nameA, nameB\)/.test(engine),
        'the console path compares them the same way');
});

test('the console asks the owner as well as the names before it writes a room', () => {
    const engine = read('sanctuary-engine.js');
    assert.ok(/static async isIdentityTaken\(folderName, userA, userB, ownerUid\)/.test(engine),
        'isIdentityTaken takes the account that would own the room');
    assert.ok(/String\(st\.ownerUid\) === String\(ownerUid\)[\s\S]{0,120}return "owner"/.test(engine),
        'a room already owned by that account is reported as one');
    assert.ok(/taken === 'owner'/.test(engine), 'and it has its own sentence');
    assert.ok(/isIdentityTaken\(folder, nameA, nameB, b\.uid \|\| a\.uid\)/.test(engine),
        'the invite path passes the owner it would give the room');
});

/* The classification login.html uses when a room cannot be made. It is lifted
   out of the shipped page and run, so the test fails if the page drifts back to
   reading a name out of an error message. */
function classify(html, err, opts) {
    const at = html.indexOf('var nameTaken=!!(err && err.nameTaken);');
    assert.ok(at !== -1, 'the shipped classifier is there');
    const end = html.indexOf('\n', html.indexOf('var dbRefused=', at));
    const src = html.slice(at, end);
    const o = opts || {};
    const fn = new Function('err', 'vaultAttempted', 'vaultWritten',
        src + '\nreturn { nameTaken: nameTaken, dbRefused: dbRefused };');
    /* the vault write is what a permission refusal is read against, so the test
       stands where the page stands when the room could not be written */
    return fn(err, o.vaultAttempted !== false, !!o.vaultWritten);
}

test('a dropped connection is never reported as somebody else\'s name', () => {
    const html = read('login.html');
    const net = Object.assign(new Error('A network error (such as timeout, interrupted connection)'), { code: 'auth/network-request-failed' });
    assert.deepEqual(classify(html, net), { nameTaken: false, dbRefused: false }, 'a network failure is a network failure');

    const refusal = Object.assign(new Error('PERMISSION_DENIED: Permission denied'), { code: 'PERMISSION_DENIED' });
    assert.equal(classify(html, refusal).nameTaken, false, 'a bare refusal does not accuse a name');

    const auth = new Error('{"error":{"code":403,"message":"Permission denied"}}');
    assert.equal(classify(html, auth).nameTaken, false, 'an auth failure that mentions permission is still not a name');

    const taken = Object.assign(new Error('name taken'), { nameTaken: true });
    assert.equal(classify(html, taken).nameTaken, true, 'the one explicit answer still counts');
});

test('the name answer is marked where the index row is refused, and nowhere else', () => {
    const html = read('login.html');
    const at = html.indexOf('for(var wi=0;wi<writes.length;wi++)');
    assert.ok(at !== -1, 'the row writes are marked one by one');
    const body = html.slice(at, at + 900);
    assert.ok(/permission_denied/i.test(body) && /takenErr\.nameTaken=true/.test(body),
        'a refused row is what makes a name taken');
    assert.ok(html.indexOf('var nameTaken=!!(err && (err.nameTaken ||') === -1,
        'the old "any error that mentions permission" rule is gone');
});
