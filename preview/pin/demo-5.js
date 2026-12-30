// --- ROUTE GUARDIAN ---
    SanctuaryEngine.checkSession();

    // Connectivity Diagnostic
    window.addEventListener('load', async () => {
        const connected = await SanctuaryEngine.testConnection();
        if (!connected) {
            if (window.ZK_DEBUG) console.warn("ZEKRA: Firebase heartbeat failed. Checking for domain blocks...");
        }
    });
