(function () {
            var gate = document.getElementById('vault-load-gate');
            if (!gate) return;
            var tick = null;
            /* the closing itself lives beside the gate's markup; this only decides
               when the room is ready, and calls that same closer */
            function closeGate() {
                if (tick) clearInterval(tick);
                if (window.zkCloseGate) window.zkCloseGate();
            }
            function stateReady() {
                if (window.__zkVaultReady) return true;
                var login = document.getElementById('login-screen');
                if (login && getComputedStyle(login).display !== 'none') return true;
                return false;
            }
            tick = setInterval(function () { if (stateReady()) closeGate(); }, 120);
            document.addEventListener('zk:vault-ready', closeGate);
            setTimeout(closeGate, 5000);
            window.addEventListener('error', closeGate);
            window.addEventListener('unhandledrejection', closeGate);
        })();
