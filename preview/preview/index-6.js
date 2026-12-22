document.addEventListener('DOMContentLoaded', () => {
            if (typeof SanctuaryEngine !== 'undefined') {
                const user = SanctuaryEngine.getCurrentUser();
                if (user && user.id) {
                    const btn = document.getElementById('btn-login-redirect');
                    if (btn) {
                        /* One door for everyone who is signed in. The public
                           header never says "MASTER HQ": a stranger should not
                           see a signpost to the console, and the master reaches
                           it from inside his own vault. */
                        btn.innerHTML = '<i class="ri-safe-2-line mr-2 text-[var(--color-accent)]"></i> ' +
                            (document.documentElement.getAttribute('data-lang') === 'en' ? 'MY VAULT' : 'بيننا');
                        btn.href = 'vault.html';
                    }
                }
            }
        });

        // --- GLOBAL ASSET RECOVERY (CATCH-ALL) ---
        window.addEventListener('error', function (e) {
            if (e.target.tagName === 'IMG') {
                const src = e.target.src || '';
                if (src.includes('.html') || src === window.location.href || src === '') return;
                // A data: URI is already inline content, not a file that can be missing.
                if (src.indexOf('data:') === 0) return;
                // Remember the address that actually failed, so the error log names
                // the real file instead of the heart we are about to put in its place.
                try { e.target.setAttribute('data-zk-failed-src', src); } catch (err) { }
                // Bulletproof Fallback: Base64 Pink Heart
                e.target.src = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2ZmNGQ2ZCI+PHBhdGggZD0iTTEyIDIxLjM1bC0xLjQ1LTEuMzJDNS40IDE1LjM2IDIgMTIuMjggMiA4LjUwIDguNDIgMyA3LjUgM2MxLjc0IDAgMy40MS44MSA0LjUgMi4wOUMxMy4wOSAzLjgxIDE0Ljc2IDMgMTYuNSAzIDE5LjU4IDMgMjIgNS40MiAyMiA4LjVjMCAzLjc4LTMuNCA2Ljg2LTguNTUgMTEuNTRMMTIgMjEuMzV6Ii8+PC9zdmc+";
            }
        }, true);
        // --- LOGO GESTURE LOGIC ---
        let logoHoldTimer;
        function startAdminHold() {
            logoHoldTimer = setTimeout(() => {
                window.location.href = 'vault.html#hq';
            }, 1500); // 1.5s Hold
        }
        function endAdminHold() {
            clearTimeout(logoHoldTimer);
        }
        function handleLogoClick() {
            // Only reload if NOT holding
            if (logoHoldTimer) {
                // Short click
                window.location.reload();
            }
        }
