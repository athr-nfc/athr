/* NFC and share links land on vault.html?v=<user>&side=A|B&n=<name>.
       Remember the side and the partner name before the app reads them, so the
       card still opens on the right side after signing in. */
    (function () {
        try {
            var p = new URLSearchParams(window.location.search);
            var side = (p.get('side') || '').toUpperCase();
            var n = p.get('n');
            if (side === 'A' || side === 'B') localStorage.setItem('zekra_partner_side', side);
            if (n) localStorage.setItem('zekra_partner_name', n);
        } catch (e) { }
    })();
