/* The name rules the sign-up path depends on.
   Run: node tools/name-guard.test.js
   Every case here is a way one person used to become two accounts (and so two
   vaults), or a way two people could be told apart when they should not be. */
const N = require('../name-guard.js');

let failed = 0;
let ran = 0;
function eq(got, want, msg) {
    ran++;
    const a = JSON.stringify(got);
    const b = JSON.stringify(want);
    if (a !== b) { failed++; console.log('FAIL', msg, '\n  got ', a, '\n  want', b); }
}

/* the same name typed with the noise a phone adds */
eq(N.clean('  نور  '), 'نور', 'spaces are trimmed and collapsed');
eq(N.clean('نُور'), 'نور', 'Arabic vowel marks are not part of the name');
eq(N.clean('نـــور'), 'نور', 'tatweel is not part of the name');
eq(N.clean('Nour\u200b Adel'), 'Nour Adel', 'zero-width characters are dropped');

/* one name, one address: this is what makes the second sign-up impossible */
eq(N.address('Nour Adel'), N.address('  NOUR   ADEL '), 'case and spacing do not make a second person');
eq(N.address('نُور'), N.address('نور'), 'a diacritic does not make a second person');

/* every name already in the database has no diacritics, so its address is
   byte-for-byte what the old rule produced */
eq(N.address('نور'), 'u_' + [...'نور'].map(c => c.charCodeAt(0).toString(16)).join('').slice(0, 16) + '@zekra.app', 'an Arabic address is unchanged');
eq(N.address('Youssef'), 'youssef@zekra.app', 'a Latin address is unchanged');

/* the name the room shows */
eq(N.first('يوسف رضوان'), 'يوسف', 'the room shows the first name');
eq(N.first('Nour Adel'), 'Nour', 'the room shows the first name');
eq(N.first('Jana W'), 'Jana', 'a surname is not shown');
eq(N.first(' Madonna '), 'Madonna', 'a single name is kept');

/* who is the same person */
eq(N.same('جنى', 'جني'), true, 'alef maqsura and ya are one letter in a name');
eq(N.same('Nour', 'nour '), true, 'case and spacing');
eq(N.near('Jana', 'Jana W'), true, 'a name with a word added is the same person');
eq(N.near('Mohamed', 'Mohamed Elbadry'), true, 'same first name is too close to tell apart');
eq(N.near('Nour', 'Adel'), false, 'two different people');

/* what the console refuses on */
eq(N.conflict('Jana W', [{ name: 'Jana', vault: 'Radwan' }]), { kind: 'near', name: 'Jana', vault: 'Radwan' }, 'the console sees the near name');
eq(N.conflict('Nour', [{ name: 'Adel', vault: 'x' }]), null, 'and leaves different names alone');

console.log(failed ? failed + ' failed of ' + ran : 'all ' + ran + ' passed');
process.exit(failed ? 1 : 0);
