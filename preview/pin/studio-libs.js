/* The card studio's two libraries are only needed once the studio opens, and
   the studio is locked for customers. The landing used to fetch 63KB of them
   before it could paint a single word; now they arrive on the first request to
   open the studio, and the studio waits for them instead of running without
   them.

   Nothing else changed: the same two files, from the same two CDNs, in the same
   order, and toggleStudio still runs exactly once. */
(function () {
    var INTERACT = 'https://cdn.jsdelivr.net/npm/interactjs/dist/interact.min.js';
    var HTML2CANVAS = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    var pending = null;

    function fetchScript(src) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = function () { resolve(src); };
            s.onerror = function () { reject(new Error('could not load ' + src)); };
            document.head.appendChild(s);
        });
    }

    window.zkStudioLibs = function () {
        if (!pending) {
            pending = Promise.all([fetchScript(INTERACT), fetchScript(HTML2CANVAS)]);
        }
        return pending;
    };

    var openStudio = window.toggleStudio;
    if (typeof openStudio !== 'function') return;

    window.toggleStudio = function (show, theme) {
        var self = this, args = arguments;
        /* closing the studio needs no libraries, and neither does opening it
           when they are already here */
        if (!show || (window.interact && window.html2canvas)) {
            return openStudio.apply(self, args);
        }
        window.zkStudioLibs().then(function () {
            openStudio.apply(self, args);
        }, function () {
            /* the CDNs refused: open the studio anyway, exactly as a failed
               script tag used to leave it */
            openStudio.apply(self, args);
        });
    };
})();
