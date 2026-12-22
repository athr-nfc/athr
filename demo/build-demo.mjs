/* ==========================================================================
   ATHAR · build the demo room from the room

   The demo is the real room with the backend, the door and the master
   surface taken out, and demo/demo-data.js standing in for Firebase so the
   room runs on sample content. It is built, never hand-edited: run

       node demo/build-demo.mjs

   from the repository root, and demo.html is rewritten from vault.html.

   Why a build instead of a copy someone edits: the last demo was a hand-cut
   copy, so when the room grew (the cover plant, the couple's cover styles,
   the Together tab) the demo silently stayed behind and the couple saw a
   thinner room than the one they have. A deletion list cannot drift; an
   addition list of twenty things always will.

   Everything a person in the room can see and touch stays: the cover and its
   three treatments, the plant between the names, the name font, the بيننا
   eyebrow, the four tabs including Together, the room's own language
   switcher, the voice notes, the wall and its reset, Know Me, the plant, the
   shop, and the couple's own edit sheet.

   What goes: the Firebase SDK and config, offline, guest mode, the preview
   lock, inspect mode, the master console's Arabic panel, the master gate,
   the invite maker and the vault tree.
   ========================================================================== */

import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const SRC = ROOT + 'vault.html';
const OUT = ROOT + 'demo.html';

/* ---------- 1. the backend, replaced by the demo's stand-in ---------- */

const BACKEND = [
    '<script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js"></script>',
    '<script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js"></script>',
    '<script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js"></script>',
    '<script src="firebase-config.js"></script>'
];

const SHIM = '<script src="demo/demo-data.js"></script>';

/* ---------- 2. files that belong to the backend or the door ---------- */

const DROP_TAGS = [
    '<script src="offline.js?v=1"></script>',
    '<link rel="stylesheet" href="inspect-mode.css?v=1">',
    '<script src="inspect-mode.js?v=2"></script>',
    '<script src="guest-mode.js?v=3"></script>',
    '<script src="admin-panel-ar.js" defer></script>'
];

/* ---------- 3. the master surface, by function ----------
   Each of these is a top-level `window.X = ...` inside the room's script.
   They are the gate, the invite maker and the vault tree: nothing the couple
   touches calls them, and the demo has no master to sign in as. */

const DROP_FUNCTIONS = [
    'renderMasterGate',
    'offerMasterEntry',
    'openHQIfMaster',
    'filterVaultTree',
    'openVaultById',
    'loadMasterUsers',
    'toggleUserTree',
    'createInviteLink',
    'zekraSiteBase',
    'makeInvite',
    'copyInviteLink',
    'loadMasterInvites'
];

let html = readFileSync(SRC, 'utf8');
const before = html.length;

/* the SDK block, in order, becomes the one shim line */
let dropped = 0;
for (const tag of BACKEND) {
    if (!html.includes(tag)) throw new Error('build-demo: expected tag missing: ' + tag);
    html = html.replace(tag, '');
    dropped++;
}
/* the shim sits where the SDK was: before sanctuary-engine.js, which needs it */
const anchor = '<script src="sanctuary-engine.js"></script>';
if (!html.includes(anchor)) throw new Error('build-demo: sanctuary-engine tag missing');
html = html.replace(anchor, SHIM + '\n' + anchor);

for (const tag of DROP_TAGS) {
    if (!html.includes(tag)) throw new Error('build-demo: expected tag missing: ' + tag);
    html = html.replace(tag, '');
}

/* ---------- 4. delete a top-level function by its indentation ----------
   The room's script is one long <script>. Every top-level statement in it
   sits at twelve spaces, so a function runs from its own line to the line
   before the next twelve-space statement. Nothing nested is ever at twelve. */

const TOP = /^ {12}(?:window\.[A-Za-z_$][\w$]*\s*=|function\s|const\s|let\s|var\s|\/\*)/;

function dropFunction(src, name) {
    const lines = src.split('\n');
    const head = new RegExp('^ {12}window\\.' + name + '\\s*=');
    let start = -1;
    for (let i = 0; i < lines.length; i++) {
        if (head.test(lines[i])) { start = i; break; }
    }
    if (start < 0) throw new Error('build-demo: function not found: ' + name);
    let end = lines.length - 1;
    for (let i = start + 1; i < lines.length; i++) {
        if (TOP.test(lines[i])) { end = i - 1; break; }
    }
    /* keep the blank line that separated it, drop the body */
    const cut = end - start + 1;
    lines.splice(start, cut);
    return { src: lines.join('\n'), cut };
}

let functionsCut = 0;
for (const name of DROP_FUNCTIONS) {
    const r = dropFunction(html, name);
    html = r.src;
    functionsCut += r.cut;
}

/* ---------- 5. say so ---------- */

writeFileSync(OUT, html);

/* a real reference, not a comment that explains why the file is gone */
const gone = [
    'src="firebase-config.js"',
    'src="guest-mode.js',
    'src="inspect-mode.js',
    'src="admin-panel-ar.js',
    'src="offline.js',
    'id="master-gate-',
    'id="invite-vault-id"',
    'id="tree-content-'
];
const left = gone.filter(s => html.includes(s));

console.log(JSON.stringify({
    source: 'vault.html',
    out: 'demo.html',
    bytes_before: before,
    bytes_after: html.length,
    backend_tags_replaced: dropped,
    tags_dropped: DROP_TAGS.length,
    functions_dropped: DROP_FUNCTIONS.length,
    lines_cut: functionsCut,
    leftovers: left
}, null, 2));
if (left.length) process.exitCode = 2;
