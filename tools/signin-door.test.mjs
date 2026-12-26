import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the invitation asks the index before it makes an account or takes a claim', () => {
    const html = read('invite.html');
    const at = html.indexOf("form.addEventListener('submit'");
    assert.ok(at !== -1, 'the submit handler is there');
    const body = html.slice(at, at + 9000);
    const ask = body.indexOf("admin_recovery/partner_lookup/' + asked[ai]");
    const signIn = body.indexOf('signIn(email, pass)');
    const claim = body.indexOf("invites/' + token + '/claims/' + mySide");
    assert.ok(ask !== -1, 'it reads the index row for the name');
    assert.ok(signIn !== -1 && claim !== -1, 'the account and the claim are still there');
    assert.ok(ask < signIn, 'the question comes before the account');
    assert.ok(ask < claim, 'and before the claim is written');
    assert.ok(/if \(heldBy\) return fail\(T\.nameTaken/.test(body), 'and a held name is refused, in the page language');
});

test('the invitation writes no row for a name it does not own', () => {
    const html = read('invite.html');
    const at = html.indexOf("var primaryKey = signInKey(name)");
    assert.ok(at !== -1, 'the row write is still where it was');
    /* the guard is above it, in the handler: nothing here may overwrite a row
       the guard refused */
    const before = html.slice(0, at);
    assert.ok(before.indexOf('if (heldBy) return fail(') !== -1, 'the refusal precedes the write');
});

test('the sign-in page asks the same question before it makes an account', () => {
    const html = read('login.html');
    const check = html.indexOf('await nameTakenCheck(lkPre(him), him)');
    const create = html.indexOf('createUserWithEmailAndPassword(email,pass)');
    assert.ok(check !== -1 && create !== -1);
    assert.ok(check < create, 'no account is made for a taken name');
    assert.ok(html.indexOf('ZKLookupSync.nameHeld') !== -1, 'and it asks the shared rule');
});

test('both doors load the rule, so neither can fall back to a different answer', () => {
    for (const page of ['login.html', 'invite.html']) {
        assert.ok(read(page).indexOf('lookup-sync.js?v=1') !== -1, page + ' loads lookup-sync.js');
    }
    const sync = read('lookup-sync.js');
    assert.ok(sync.indexOf('function nameHeld') !== -1);
    assert.ok(sync.indexOf('nameHeld: nameHeld') !== -1, 'and exports it');
});
