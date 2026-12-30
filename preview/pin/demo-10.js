(function () {
            if (window.__zekraAutoSyncInstalled) return;
            window.__zekraAutoSyncInstalled = true;

            // Install a proxy so any vaultState write triggers debounced pushToCloud().
            function installProxy() {
                if (!('vaultState' in window)) return false;
                if (window.vaultState && window.vaultState.__isZekraProxy) return true;

                const raw = window.vaultState || {};
                window.vaultState = new Proxy(raw, {
                    get(target, prop) {
                        if (prop === '__isZekraProxy') return true;
                        return target[prop];
                    },
                    set(target, prop, value) {
                        target[prop] = value;
                        if (window._syncingFromCloud) return true;
                        if (window.SanctuaryEngine && typeof window.SanctuaryEngine.scheduleAutoCloudSync === 'function') {
                            window.SanctuaryEngine.scheduleAutoCloudSync(() => window.vaultState, { debounceMs: 900 });
                        } else if (typeof window.pushToCloud === 'function') {
                            clearTimeout(window.__zekraAutoSyncTimer);
                            window.__zekraAutoSyncTimer = setTimeout(() => window.pushToCloud(), 900);
                        }
                        return true;
                    }
                });
                return true;
            }

            if (installProxy()) return;
            window.addEventListener('DOMContentLoaded', () => installProxy());
        })();
