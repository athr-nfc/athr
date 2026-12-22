#!/usr/bin/env node
/* ==========================================================================
   ATHAR · build the preview folder

       node tools/preview.cjs

   Writes ./preview from the tree you are standing in, so a branch can be
   looked at on the phone without touching the live site. It is the script that
   used to live only in an agent's box and was lost with it; it lives here now.

   What it does, and nothing else:

   1. copies the tree into preview/, leaving out .git, preview/ itself, tools/
      and database.rules.json (the rules are never published from here);
   2. keeps the sibling previews that live inside preview/ and are not part of
      this tree - lang/, brand-mark/, chat-mark/, chat-build/, corner-mark/ -
      byte for byte, and never writes into them;
   3. in every .html it generates: a fixed banner at the top of the body that
      says which branch this is, a noindex meta at the top of the head, and a
      ?v=<sha> stamp on every local .js and .css it references, replacing
      whatever ?v= was there (a phone that cached the old file must not keep
      it after a preview rebuild);
   4. sw.js: the service worker's VERSION gets -preview-<sha>-<stamp>, so a new
      preview installs a new worker instead of serving the old shell;
   5. robots.txt: the preview is closed to crawlers;
   6. README.txt: what this folder is.

   Options, all optional:
       --sha <sha>       the stamp to use (default: git rev-parse --short HEAD)
       --label <name>    the branch name on the banner (default: current branch)
       --stamp <yymmddhhmm>  the service-worker stamp (default: now)
       --dry             say what would change, write nothing

   Run it from the repository root, on the branch you want previewed.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'preview');

/* never copied out of the tree */
const SKIP_TOP = new Set(['.git', 'preview', 'tools', 'node_modules', '.github']);
const SKIP_FILES = new Set(['database.rules.json']);

const args = process.argv.slice(2);
const opt = (name, fallback) => {
    const i = args.indexOf('--' + name);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const DRY = args.includes('--dry');

function git(cmd, fallback) {
    try {
        return execFileSync('git', cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch (e) {
        return fallback;
    }
}

const SHA = opt('sha', git(['rev-parse', '--short', 'HEAD'], 'local'));
const LABEL = opt('label', git(['rev-parse', '--abbrev-ref', 'HEAD'], 'branch'));
const now = new Date();
const two = (n) => String(n).padStart(2, '0');
const STAMP = opt('stamp', '' + now.getFullYear() + two(now.getMonth() + 1) + two(now.getDate()) + two(now.getHours()) + two(now.getMinutes()));

const BANNER_TEXT = 'Preview · ' + LABEL + ' · this is a branch, not the live room';
const BANNER = '<div id="zk-preview-label" style="position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#1a1a1a;color:#fff;font:600 12px/1.5 -apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;letter-spacing:.02em;padding:8px 14px;text-align:center;box-shadow:0 1px 6px rgba(0,0,0,.3)">' + BANNER_TEXT + '</div>';
const ROBOTS_META = '<meta name="robots" content="noindex,nofollow">';
/* the banner is fixed over the top of the page, so the page moves down by its
   height instead of hiding its own first line underneath it */
const BANNER_PAD = '<style>body{padding-top:34px !important}</style>';
const ROBOTS_TXT = 'User-agent: *\nDisallow: /athr/preview/\n';
const README = 'Preview · ' + LABEL + ' · this is a branch, not the live room\n\n'
    + 'Generated from branch ' + LABEL + ' at ' + SHA + ' by the agent. Not linked from the live site.\n';

/* ---------- 1. what the tree holds ---------- */

function walk(dir, base, out) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        const rel = base ? base + '/' + entry.name : entry.name;
        if (!base && SKIP_TOP.has(entry.name)) continue;
        if (!base && SKIP_FILES.has(entry.name)) continue;
        if (entry.isDirectory()) walk(abs, rel, out);
        else if (entry.isFile()) out.push(rel);
    }
    return out;
}

const files = walk(ROOT, '', []).sort();

/* ---------- 2. the html rewrite ---------- */

/* Every local .js and .css gets ?v=<sha>: an old ?v= is replaced, and one that
   has none is given one. Anything with a scheme, a protocol-relative URL or a
   fragment is left alone, and so is every image - the stamp is about the two
   files a phone caches and then trusts. */
function stampAssets(html, sha) {
    return html.replace(/(\b(?:src|href)\s*=\s*")([^"]*)(")/gi, (whole, open, url, close) => {
        if (/^(?:[a-z]+:|\/\/|#|data:)/i.test(url)) return whole;
        const cut = url.split('?');
        const base = cut[0];
        if (!/\.(?:js|css)$/i.test(base)) return whole;
        return open + base + '?v=' + sha + close;
    });
}

function addMeta(html) {
    if (/name="robots"\s+content="noindex,nofollow"/i.test(html)) return html;
    const m = html.match(/<head[^>]*>/i);
    if (!m) return html;
    const at = m.index + m[0].length;
    return html.slice(0, at) + '\n' + ROBOTS_META + html.slice(at);
}

function addBanner(html) {
    if (html.includes('id="zk-preview-label"')) return html;
    const m = html.match(/<body[^>]*>/i);
    if (!m) return html;                       /* a fragment page has no room for it */
    const at = m.index + m[0].length;
    return html.slice(0, at) + '\n' + BANNER + '\n' + BANNER_PAD + html.slice(at);
}

function rewriteHtml(src) {
    return addBanner(addMeta(stampAssets(src, SHA)));
}

function rewriteSw(src) {
    return src.replace(/(var\s+VERSION\s*=\s*')([^']*)(')/, (whole, a, v, c) => {
        /* never stack stamps: a rebuild replaces the old one */
        const base = v.replace(/-preview-[0-9a-z]+-\d+$/, '');
        return a + base + '-preview-' + SHA + '-' + STAMP + c;
    });
}

/* ---------- 3. write ---------- */

fs.mkdirSync(OUT, { recursive: true });

const written = [];
for (const rel of files) {
    const from = path.join(ROOT, rel);
    const to = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    const ext = path.extname(rel).toLowerCase();
    if (ext === '.html') {
        const src = fs.readFileSync(from, 'utf8');
        if (!DRY) fs.writeFileSync(to, rewriteHtml(src));
    } else if (rel === 'sw.js') {
        const src = fs.readFileSync(from, 'utf8');
        if (!DRY) fs.writeFileSync(to, rewriteSw(src));
    } else if (rel === 'robots.txt') {
        if (!DRY) fs.writeFileSync(to, ROBOTS_TXT);
    } else {
        if (!DRY) fs.copyFileSync(from, to);
    }
    written.push(rel);
}

if (!DRY) fs.writeFileSync(path.join(OUT, 'README.txt'), README);

/* ---------- 4. clear out what the tree no longer has ----------
   The sibling previews are directories that live only inside preview/. They
   are not this tree's, they are not this script's, and they are left alone. */

const keepDirs = fs.readdirSync(OUT, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((name) => !fs.existsSync(path.join(ROOT, name)));

const writtenSet = new Set(written.concat(['README.txt']));
const removed = [];
(function prune(dir, base) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const rel = base ? base + '/' + entry.name : entry.name;
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!base && keepDirs.includes(entry.name)) continue;   /* a sibling preview */
            prune(abs, rel);
            if (!fs.readdirSync(abs).length) { if (!DRY) fs.rmdirSync(abs); }
            continue;
        }
        if (!writtenSet.has(rel)) {
            removed.push(rel);
            if (!DRY) fs.rmSync(abs);
        }
    }
})(OUT, '');

console.log(JSON.stringify({
    out: 'preview/',
    sha: SHA,
    label: LABEL,
    stamp: STAMP,
    files: written.length,
    kept_siblings: keepDirs.sort(),
    removed: removed.length,
    dry: DRY
}, null, 2));
