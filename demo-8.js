(function () {
            if (!('serviceWorker' in navigator)) return;
            if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
            try {
                navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function (e) {
                    console.warn('offline: the site cannot be kept on this phone:', e && e.message);
                });
            } catch (e) { }
        })();
