// --- ROUTE GUARDIAN ---
    SanctuaryEngine.checkSession();

    // Connectivity Diagnostic
    window.addEventListener('load', async () => {
        const connected = await SanctuaryEngine.testConnection();
        if (!connected) {
            /* A customer does not need our diagnostics in their console, and the
               room already tells them plainly when it has no connection. Kept
               behind a flag for the console and for a bug report. */
            if (window.ZK_DEBUG) console.warn("ZEKRA: Firebase heartbeat failed. Checking for domain blocks...");
        }
    });
