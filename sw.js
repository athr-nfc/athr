/* ==========================================================================
   The site, with no connection.

   Keeps the room's own files - the page, its scripts, its styles, the mark -
   so a phone with no signal still opens it, and keeps whatever else was
   already fetched from elsewhere (the Firebase SDK, the fonts, the plant's
   drawings, the couple's photos) so the room opens looking like itself
   instead of unstyled.

   A page is fetched from the network first, so a deploy is seen on the next
   open; the copy is the fallback, not the answer. Scripts and styles answer
   from the copy immediately and refresh themselves in the background, so a
   changed file arrives on the visit after it changed.

   The master console is never served from the copy: if the network is gone,
   it fails rather than running old admin code.
   ========================================================================== */
var VERSION = 'zk-offline-v109';
var SHELL_CACHE = VERSION + '-shell';
var RUNTIME_CACHE = VERSION + '-runtime';
var MEDIA_CACHE = 'zk-media-v1';

var SHELL = [
    './',
    'index.html',
    'index-1.js',
    'index-2.js',
    'index-3.js',
    'index-4.js',
    'index-5.js',
    'index-6.js',
    'tw.css',
    'login.html',
    'vault.html',
    'demo.html',
    'offline.js',
    'vault-safety.js',
    'sanctuary-engine.js',
    'firebase-config.js',
    'vendor/firebasejs/8.10.1/firebase-app.js',
    'vendor/firebasejs/8.10.1/firebase-database.js',
    'vendor/firebasejs/8.10.1/firebase-auth.js',
    'theme-lab.js',
    'theme-lab.css',
    'plant-streak.js',
    'plant-streak.css',
    'zekra-companion.js',
    'zk-notes.js',
    'apple-emoji.js',
    'badges.js',
    'shake.js',
    'arabic-runs.js',
    'arabic.css',
    'error-collector.js',
    'feedback-prompt.js',
    'athar-logo-navy-32.png',
    'athar-logo-navy-180.png'
];

/* hosts whose files the room needs and whose responses are safe to keep */
var KEEP_HOSTS = [
    'fonts.googleapis.com',
    'fonts.gstatic.com',
    'www.gstatic.com',
    'cdn.jsdelivr.net',
    'unpkg.com',
    'cdn.tailwindcss.com',
    'firebasestorage.googleapis.com',
    'res.cloudinary.com',
    'images.unsplash.com',
    'i.scdn.co'
];

var NEVER = [/master-hq\.html/];

/* The shell is filled in the background, not before taking over.
   Waiting for it was why a fixed script could take minutes to reach a phone
   that was already open: on a slow connection the precache ran for four
   minutes while the old worker kept answering, so a couple kept the old
   guard and the old behaviour until it finished. Taking over first and
   filling afterwards moves that window from minutes to seconds. Nothing is
   lost by it: activation carries the previous copies across before it drops
   the old cache, and every file the worker serves is stored as it goes. */
function fillShell() {
    return caches.open(SHELL_CACHE).then(function (cache) {
        /* One missing file must not fail the whole fill, and a file the worker
           already holds is left alone: its copy is refreshed the moment the
           page asks for it, and downloading the whole shell again would spend
           a slow connection on files nobody is waiting for. */
        return Promise.all(SHELL.map(function (url) {
            return cache.match(url).then(function (hit) {
                if (hit) return null;
                return cache.add(new Request(url, { cache: 'reload' })).catch(function () { });
            });
        }));
    });
}

/* A worker that takes over while the page is still fetching kills the requests
   the old worker was answering: a clip halfway through its download arrives as
   a failed request, the room restarts it from zero, and the customer sees the
   poster for a second or two. That is what happened to a video in a customer's
   room twice on 1 Jan, both times on a visit that installed a new build.
   So the page says when: it messages this worker once it has nothing in flight,
   and the timer below takes over anyway so a fix still lands on a page that
   never speaks or a tab that is left open. */
self.addEventListener('install', function (event) {
    event.waitUntil(new Promise(function (resolve) {
        var settled = false;
        var go = function () {
            if (settled) return;
            settled = true;
            resolve();
        };
        self.addEventListener('message', function (e) {
            if (e && e.data && e.data.type === 'zk-activate-now') go();
        });
        setTimeout(go, 20000);
    }).then(function () { return self.skipWaiting(); }));
});

/* Whatever the last worker had, this one starts with. Copies are local and
   cost nothing; without this the moment between activation and the end of the
   fill would be a moment with an empty shell, and a phone that lost its
   connection right there would open nothing at all. */
function carryOver() {
    return caches.keys().then(function (keys) {
        var olds = keys.filter(function (k) {
            return k.indexOf('zk-offline-') === 0 && k !== SHELL_CACHE && k !== RUNTIME_CACHE;
        });
        if (!olds.length) return null;
        return caches.open(SHELL_CACHE).then(function (target) {
            return Promise.all(olds.map(function (k) {
                return caches.open(k).then(function (old) {
                    return old.keys().then(function (reqs) {
                        return Promise.all(reqs.map(function (r) {
                            return target.match(r).then(function (hit) {
                                if (hit) return null;
                                return old.match(r).then(function (res) {
                                    if (res) return target.put(r, res);
                                    return null;
                                });
                            });
                        }));
                    });
                });
            }));
        });
    });
}

self.addEventListener('activate', function (event) {
    event.waitUntil(
        carryOver().then(function () { return caches.keys(); }).then(function (keys) {
            return Promise.all(keys.map(function (k) {
                if (k === SHELL_CACHE || k === RUNTIME_CACHE || k === MEDIA_CACHE) return null;
                return caches.delete(k);
            }));
        }).then(function () { return self.clients.claim(); })
    );
});

function hostOf(url) {
    try { return new URL(url).host; } catch (e) { return ''; }
}

function isSameOrigin(url) {
    try { return new URL(url).origin === self.location.origin; } catch (e) { return false; }
}

function keepable(url) {
    if (isSameOrigin(url)) return true;
    return KEEP_HOSTS.indexOf(hostOf(url)) !== -1;
}

function never(url) {
    return NEVER.some(function (re) { return re.test(url); });
}

function isAsset(url) {
    /* html belongs here too: a page fetched by a script, not by a navigation,
       was answered from the copy first and could be a build behind. */
    /* json belongs here for the same reason: the plant's guide is a .json, and
       a file that is not an "asset" falls to the copy-first branch below, so a
       device that had opened the site once kept the guide it first downloaded
       and never saw a corrected answer, however many times the page reloaded. */
    return /\.(html?|css|json|js|png|jpe?g|webp|gif|svg|woff2?|ttf|mp3|m4a|mp4|webm)(\?|$)/i.test(url);
}

/* a page: the network answers, the copy is the fallback */
function pageFetch(event) {
    var req = event.request;
    var fallback = function () {
        /* A page asked for at a versioned address must be that page or nothing.
           The network used to be given up on after 3.5s and the copy on the
           phone served instead - an older build, one that still sent people to
           a sign-in they cannot pass - so a fixed page was never seen on a slow
           connection. A versioned page that fails is a failure. */
        if (/[?&]v=/.test(req.url)) return Response.error();
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            if (/vault\.html|\/$/.test(new URL(req.url).pathname) || new URL(req.url).pathname.slice(-1) === '/') {
                return caches.match('vault.html');
            }
            return Response.error();
        });
    };
    /* The network answer has to be the network's, not the browser's own http
       copy of it. GitHub Pages lets a page be reused for ten minutes, so the
       fetch this worker made could hand back the previous build while the
       server already had the new one: the page was "network first" and still
       old. no-store skips that copy; the worker's own cache is the fallback. */
    /* No race against a clock here. The page is the one thing a person must
       see current, and the timeout that used to guard it was the way a stale
       copy won: a heavy page on a slow connection took longer than the clock
       allowed, the copy answered, and the fix that had just shipped was never
       seen. A connection that is there gets the network's page, however long
       it takes; only a connection that is gone falls back to the copy. */
    return fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok) {
            var copy = res.clone();
            caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }).catch(function () { });
        }
        return res;
    }).catch(fallback);
}

/* a script or a style: the network answers, the copy is the fallback */
function assetFetch(event) {
    var req = event.request;
    var fallback = function () {
        /* A versioned address (?v=) must never be answered with another
           version's copy. On a slow connection the network was given up on
           after four seconds and the search-blind copy was served instead, so
           a page could be new while the script it asked for was old - a fixed
           file still looking broken to the person who reported it. */
        var versioned = /[?&]v=/.test(req.url);
        return caches.match(req).then(function (hit) {
            if (hit || versioned) return hit || Response.error();
            return caches.match(req, { ignoreSearch: true }).then(function (h) {
                return h || Response.error();
            });
        });
    };
    /* No race against a clock. The four second timeout that used to guard this
       was the way a stale script won: on a connection slower than the clock the
       copy answered, so a page could be the new build while the script it ran
       was the old one - the price still on screen after the fix had shipped.
       A connection that is there gets the network's file however long it takes;
       only a connection that fails falls back to the copy. */
    return fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok) {
            var copy = res.clone();
            caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }).catch(function () { });
        }
        return res;
    }).catch(fallback);
}

var shellFilling = false;

self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (!shellFilling) {
        shellFilling = true;
        event.waitUntil(fillShell());
    }
    if (req.method !== 'GET') return;
    var url = req.url;
    if (!/^https?:/i.test(url)) return;
    if (never(url)) return;
    if (!keepable(url)) return;                 /* Firebase's own socket and calls */

    if (req.mode === 'navigate') {
        event.respondWith(pageFetch(event));
        return;
    }

    /* scripts and styles: the network answers, the copy is the fallback.
       This used to be the copy first, so a changed script only arrived on the
       visit after the deploy. That is how a page can be new and its engine old
       at the same time - a fixed sign-in page still reading the name list the
       old way - and it reads to a customer as "still broken". With no
       connection the copy is still what answers. */
    if (isSameOrigin(url) && isAsset(url)) {
        event.respondWith(assetFetch(event));
        return;
    }

    /* everything else - fonts, the SDK, pictures: the copy first, and keep
       whatever comes back */
    event.respondWith(
        caches.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            return fetch(req).then(function (res) {
                try {
                    if (res && (res.ok || res.type === 'opaque')) {
                        var copy = res.clone();
                        var store = /firebasestorage|googleusercontent|unsplash|scdn|cloudinary/i.test(url) ? MEDIA_CACHE : RUNTIME_CACHE;
                        caches.open(store).then(function (c) { c.put(req, copy); }).catch(function () { });
                    }
                } catch (e) { }
                return res;
            }).catch(function () {
                return caches.match(req, { ignoreSearch: true }).then(function (h) {
                    return h || Response.error();
                });
            });
        })
    );
});
