(function () {
    try {
        var real = window.localStorage;
        var PREFIX = 'zkdemo_';
        function own(k) { return typeof k === 'string' && k.indexOf(PREFIX) === 0; }
        var shim = {
            getItem: function (k) { return real.getItem(PREFIX + k); },
            setItem: function (k, v) { return real.setItem(PREFIX + k, v); },
            removeItem: function (k) { return real.removeItem(PREFIX + k); },
            clear: function () {
                var drop = [];
                for (var i = 0; i < real.length; i++) { var k = real.key(i); if (own(k)) drop.push(k); }
                for (var j = 0; j < drop.length; j++) real.removeItem(drop[j]);
            },
            key: function (i) {
                var out = [];
                for (var j = 0; j < real.length; j++) { var k = real.key(j); if (own(k)) out.push(k.slice(PREFIX.length)); }
                return out[i] || null;
            }
        };
        Object.defineProperty(shim, 'length', {
            get: function () {
                var n = 0;
                for (var i = 0; i < real.length; i++) { if (own(real.key(i))) n++; }
                return n;
            }
        });
        Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return shim; } });
    } catch (e) { }
})();
