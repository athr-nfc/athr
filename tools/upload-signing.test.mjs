// Every upload to Cloudinary carries a signature.
//
// Why this file exists: on 29 Dec the preset was made signed-only by editing
// three files by hand - vault.html, demo.html and demo-11.js. index-5.js, the
// landing page's card studio, also sends the preset and was missed, so every
// studio upload failed on the live site for eight hours. A hand-written list of
// files is the defect; this check lets the tree enumerate them instead.
//
// The rule: wherever the preset is sent, the surrounding block must carry a
// signature (a `signature` and an `api_key`, or a call to a signer), or the
// file must be a named exception below with a reason.
//
// Run: node --test tools/upload-signing.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/* Directories that are not the shipped site, or are third-party code. */
const SKIP_DIRS = new Set(['preview', 'node_modules', '.git', 'vendor', 'wod', 'tests']);

/* Named exceptions. Each one is a decision with a reason, not a silent pass:
   a new file cannot join this list without someone writing down why. */
const EXCEPTIONS = {
    'miftah.html': 'loads no Firebase SDK at all, so it has no way to obtain a token and cannot sign its uploads. Left as it is on 29 Dec: whether that page keeps uploading is the owner\'s call.'
};

const SEND = /(?:append\(\s*['"]upload_preset|['"]upload_preset['"]\s*:|upload_preset\s*:)/;
const WINDOW = 45; // lines around the send that must carry the signature

function walk(dir, out) {
    for (const name of readdirSync(dir)) {
        if (SKIP_DIRS.has(name)) continue;
        const full = join(dir, name);
        const st = statSync(full);
        if (st.isDirectory()) walk(full, out);
        else if (/\.(html|js)$/.test(name)) out.push(full);
    }
    return out;
}

/* every place a file sends the preset, as a line number */
function sends(text) {
    const hits = [];
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) if (SEND.test(lines[i])) hits.push(i);
    return hits;
}

function signedAround(lines, at) {
    const from = Math.max(0, at - WINDOW);
    const to = Math.min(lines.length, at + WINDOW);
    const block = lines.slice(from, to).join('\n');
    if (/upload-signing-exempt/.test(block)) return true;
    const hasSignature = /signature/.test(block);
    const hasKey = /api_key|ZK_SIGNER|signUpload|signUploadUrl/.test(block);
    return hasSignature && hasKey;
}

test('every Cloudinary upload is signed, or is a named exception', () => {
    const files = walk(ROOT, []);
    const unsigned = [];
    for (const file of files) {
        const rel = relative(ROOT, file).split('\\').join('/');
        const text = readFileSync(file, 'utf8');
        if (!text.includes('upload_preset')) continue;
        if (EXCEPTIONS[rel]) continue;
        const lines = text.split('\n');
        for (const at of sends(text)) {
            if (!signedAround(lines, at)) unsigned.push(rel + ':' + (at + 1));
        }
    }
    assert.deepEqual(unsigned, [], 'these uploads send the preset with no signature around them: ' + unsigned.join(', '));
});

test('a named exception names a file that exists and says why', () => {
    for (const [rel, reason] of Object.entries(EXCEPTIONS)) {
        assert.ok(reason && reason.length > 30, rel + ' needs a reason');
        const text = readFileSync(join(ROOT, rel), 'utf8');
        assert.ok(text.includes('upload_preset'), rel + ' is listed as an uploader but no longer sends the preset - drop the exception');
    }
});
