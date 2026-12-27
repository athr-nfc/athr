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
/* Arabic first names are two words often enough that cutting at the first
   space turns عبد الرحمن into عبد */
eq(N.first('عبد الرحمن محمد'), 'عبد الرحمن', 'a particle keeps the word after it');
eq(N.first('عبد الله'), 'عبد الله', 'عبد الله is one first name');
eq(N.first('أبو بكر سالم'), 'أبو بكر', 'أبو بكر is one first name');
eq(N.first('أم كلثوم'), 'أم كلثوم', 'أم كلثوم is one first name');
eq(N.first('نور الدين محمود'), 'نور الدين', 'الدين belongs to the name before it');
eq(N.first('محمد-أمين'), 'محمد-أمين', 'a hyphen is never a place to cut');
eq(N.first('Jean-Pierre Dupont'), 'Jean-Pierre', 'a hyphen is never a place to cut');
eq(N.first('نور عادل'), 'نور', 'a plain name still cuts at the space');

/* who is the same person */
eq(N.same('جنى', 'جني'), true, 'alef maqsura and ya are one letter in a name');
eq(N.same('Nour', 'nour '), true, 'case and spacing');
/* Two Mohameds are two people. The old rule refused the second one. */
eq(N.near('Mohamed', 'Mohamed Elbadry'), false, 'a shared first name is not the same person');
eq(N.near('Mohamed Ali', 'Mohamed Hassan'), false, 'two men called Mohamed');
eq(N.near('Jana', 'Jana W'), false, 'a different spelling is a different address, decided there');
eq(N.near('نور', 'نُور'), true, 'the same name with a diacritic is one person');

/* what the console refuses on */
eq(N.conflict('Mohamed Hassan', [{ name: 'Mohamed Ali', vault: 'x' }]), null, 'a second Mohamed is a customer, not a duplicate');
eq(N.conflict('نُور', [{ name: 'نور', vault: 'y' }]), { kind: 'same', name: 'نور', vault: 'y' }, 'the same name spelled with a mark is a duplicate');
eq(N.conflict('Nour', [{ name: 'Adel', vault: 'x' }]), null, 'and different names are left alone');

/* one name, however it is written that day. Every case below is a way the same
   person's second attempt used to become a second room. */
eq(N.same('Mohammed', 'Mohamed'), true, 'a doubled letter is one letter');
eq(N.same('نوور', 'نور'), true, 'a doubled Arabic letter is one letter');
eq(N.same('رحمه', 'رحمة'), true, 'ta marbuta and ha end the same name');
eq(N.same('أحمد', 'احمد'), true, 'the alef forms are one letter');
eq(N.same('مصطفى', 'مصطفي'), true, 'alef maqsura and ya are one letter in a name');
eq(N.same('Nour & Adel', 'Nour و Adel'), true, '& and the Arabic waw are the same joiner');
eq(N.same('  NOUR  ADEL ', 'nour adel'), true, 'trim and case do not make a second person');
/* the address is the account, and it must not move under anybody's feet: a
   name that only compares equal is still a different address, and that is why
   the comparison - not the address - is what decides a room */
eq(N.address('Mohammed') === N.address('Mohamed'), false, 'the sign-in address is still the one derived from the typed name');

/* which room an attempt belongs to */
const room = (a, b, uid) => ({ settings: { dualAuth: { a_u: a, b_u: b }, partnerAFull: a, partnerBFull: b, ownerUid: uid } });
const ROOMS = {
    yassen: room('Yassen', 'Merna', 'uid-yassen'),
    other: room('Nour', 'Adel', 'uid-nour'),
    arabic: room('نور', 'عادل', 'uid-nour-ar')
};

/* the case he asked for: the same owner, a name spelled differently, a second
   attempt - it must not become its own room */
eq(N.planRoom({ typedName: 'Yassinn', ownerUid: 'uid-yassen', rooms: ROOMS, currentFolder: 'vNew' }),
    { action: 'refuse', reason: 'owner', folder: 'yassen' },
    'one account, one room: a new spelling does not open a second one');
eq(N.planRoom({ typedName: 'Merna', ownerUid: 'uid-nour', rooms: ROOMS, currentFolder: 'vNew' }),
    { action: 'refuse', reason: 'name', folder: 'yassen', name: 'Merna' },
    'a name another room already holds does not open a second one');
eq(N.planRoom({ typedName: 'نُور', ownerUid: 'uid-new', rooms: ROOMS, currentFolder: 'vNew' }),
    { action: 'refuse', reason: 'name', folder: 'arabic', name: 'نور' },
    'a mark on a name is the same name, and it is already in a room');
eq(N.planRoom({ typedName: 'نوور', ownerUid: 'uid-new', rooms: ROOMS, currentFolder: 'vNew' }),
    { action: 'refuse', reason: 'name', folder: 'arabic', name: 'نور' },
    'a doubled letter is the same name, and it is already in a room');
eq(N.planRoom({ typedName: 'Merna', ownerUid: 'uid-yassen', rooms: ROOMS, currentFolder: 'yassen' }),
    { action: 'join', reason: 'this-room', folder: 'yassen', name: 'Merna' },
    'coming back to the room you are already in is a join, not a second room');
eq(N.planRoom({ typedName: 'Sara', ownerUid: 'uid-sara', rooms: ROOMS, currentFolder: 'vNew' }),
    { action: 'create', reason: 'new', folder: 'vNew' },
    'a name and an account nobody holds makes the room');
eq(N.planRoom({ typedName: 'Sara', ownerUid: 'uid-sara', rooms: {}, currentFolder: 'vNew' }),
    { action: 'create', reason: 'new', folder: 'vNew' },
    'a page that can read no rooms decides nothing it cannot see');
eq(N.planRoom({ typedName: 'Sara', rooms: ROOMS, currentFolder: 'vNew' }),
    { action: 'create', reason: 'new', folder: 'vNew' },
    'no account to ask about is not an account with a room');

console.log(failed ? failed + ' failed of ' + ran : 'all ' + ran + ' passed');
process.exit(failed ? 1 : 0);
