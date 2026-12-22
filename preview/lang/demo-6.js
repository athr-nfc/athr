// Global State for Mobile Scroll Lock
    window.lastScrollY = 0;
    window.ZEKRA_IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
        || window.innerWidth <= 768
        || ('ontouchstart' in window && window.matchMedia('(max-width: 1024px)').matches);
            window.ZEKRA_LOW_POWER = window.ZEKRA_IS_MOBILE
        || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
        || !!(navigator.connection && navigator.connection.saveData);

    // ⚡ MOBILE PERF: Kill heavy background jobs immediately
    if (window.ZEKRA_IS_MOBILE) {
        // Disable expensive animations and canvas loops
        window.fxGo = function(){};
        window.trx = function(){};
        // Override setInterval presence to be very lazy
        const _origSetInt = window.setInterval;
        window.setInterval = function(fn, delay, ...args) {
            return _origSetInt(fn, Math.max(delay, 30000), ...args);
        };
        // Disable heart trail on mobile
        document.addEventListener('DOMContentLoaded', function() {
            document.body.style.touchAction = 'manipulation';
        });
    }
