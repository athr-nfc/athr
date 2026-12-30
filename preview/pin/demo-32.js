/* An empty song card is not a broken one: when there is no song, the card says
       where it goes and gives the way in. Real songs render exactly as before. */
    (function zkSongEmptyState() {
        function paint() {
            try {
                var empty = document.getElementById('zk-song-empty');
                var vinyl = document.getElementById('vinyl-player');
                var spot = document.getElementById('spotify-container');
                if (!empty) return;
                var v = window.vaultState || {};
                var has = !!(v.title || v.artist || v.lyrics || v.art) || (spot && !spot.classList.contains('hidden'));
                empty.style.display = has ? 'none' : 'flex';
                if (vinyl) vinyl.style.display = has ? '' : 'none';
            } catch (e) { }
        }
        window.addEventListener('load', function () { setTimeout(paint, 700); });
        document.addEventListener('zk:vault-ready', function () { setTimeout(paint, 300); });
        window.zkPaintSongEmpty = paint;
    })();
