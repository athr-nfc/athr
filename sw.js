/* ==========================================================================
   The site, with no connection.

   Two jobs. Keep the shell - the room, its scripts, its styles - so a phone
   with no signal still opens it. And keep whatever was already fetched from
   elsewhere: the Firebase SDK, the fonts, the icons, so the room opens looking
   like itself instead of unstyled.

   The plant's sprites are 5.2MB and are NOT precached: they are cached the
   first time the plant draws, which is after the room's first paint. A phone
   paying for data should not download them to read a page.

   The master console is never served from the cache: network-first, and if the
   network is gone it fails rather than serving old admin code.
   ========================================================================== */
var VERSION = 'zk-v1';
var SHELL_CACHE = VERSION + '-shell';
var RUNTIME_CACHE = VERSION + '-runtime';

var SHELL = [
    './',
    'vault.html',
    'invite.html',
    'account.html',
    'i18n.js',
    'sanctuary-engine.js',
    'plant-streak.js',
    'plant-streak.css',
    'zekra-companion.js',
    'error-collector.js',
    'feedback-prompt.js',
    'arabic.css',
    'theme-lab.css',
    'vault.css'
];

var NEVER_CACHE = [/master-hq\.html/];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(SHELL_CACHE).then(function (cache) {
            /* one failure must not fail the whole install */
            return Promise.all(SHELL.map(function (url) {
                return cache.add(new Request(url, { cache: 'reload' })).catch(function () { });
            }));
        }).then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (k) {
                if (k !== SHELL_CACHE && k !== RUNTIME_CACHE) return caches.delete(k);
                return null;
            }));
        }).then(function () { return self.clients.claim(); })
    );
});

function isNever(url) {
    return NEVER_CACHE.some(function (re) { return re.test(url); });
}

self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (req.method !== 'GET') return;
    var url = req.url;
    if (isNever(url)) return;

    /* a page: network first, but do not make a phone wait more than 3s */
    if (req.mode === 'navigate') {
        event.respondWith(
            Promise.race([
                fetch(req).then(function (res) {
                    if (res && res.ok) {
                        var copy = res.clone();
                        caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); });
                    }
                    return res;
                }),
                new Promise(function (_, reject) { setTimeout(function () { reject(new Error('slow')); }, 3000); })
            ]).catch(function () {
                return caches.match(req).then(function (hit) {
                    return hit || caches.match('vault.html');
                });
            })
        );
        return;
    }

    /* everything else: cache first, then the network, and keep what comes back */
    event.respondWith(
        caches.match(req).then(function (hit) {
            if (hit) return hit;
            return fetch(req).then(function (res) {
                try {
                    if (res && (res.ok || res.type === 'opaque')) {
                        var copy = res.clone();
                        caches.open(RUNTIME_CACHE).then(function (c) { c.put(req, copy); });
                    }
                } catch (e) { }
                return res;
            });
        })
    );
});
