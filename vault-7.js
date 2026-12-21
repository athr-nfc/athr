/* The gate is the first thing painted, so the code that lifts it lives here,
       beside it - not at the end of a 925KB document, where a stalled script tag
       could stop the parser before it ever ran and leave the cover up forever. */
    (function () {
        var gate = document.getElementById('vault-load-gate');
        if (!gate) return;
        var closed = false;
        window.zkCloseGate = function () {
            if (closed) return;
            closed = true;
            gate.style.opacity = '0';
            gate.style.pointerEvents = 'none';
            setTimeout(function () { if (gate.parentNode) gate.parentNode.removeChild(gate); }, 450);
        };
        /* whatever is slow, the cover comes down on its own */
        setTimeout(window.zkCloseGate, 4500);
        window.addEventListener('error', function () { setTimeout(window.zkCloseGate, 700); });
        window.addEventListener('unhandledrejection', function () { setTimeout(window.zkCloseGate, 700); });
        /* if the room never opened, log it instead of putting a dead end in
   front of a customer. The cover already comes down on its own. */
setTimeout(function () {
    try {
        if (window.__zkVaultReady) return;
        var login = document.getElementById('login-screen');
        if (login && getComputedStyle(login).display !== 'none') return;
        /* the master console is not the room: it opens on #hq and never reports
           the room ready, so it is not a slow boot */
        var hq = document.getElementById('master-hq-admin');
        if (hq) return;
        if (window.zkError && window.zkError.capture) {
            window.zkError.capture('boot', new Error('room did not report ready'), { component: 'vault boot', page: 'vault.html', severity: 'warning' });
        } else if (window.console) {
            console.warn('room did not report ready');
        }
    } catch (e) { }
}, 9000);
    })();
