// Suppress Tailwind warning
    const originalWarn = console.warn;
    console.warn = (...args) => {
        if (typeof args[0] === 'string' && args[0].includes('cdn.tailwindcss.com should not be used in production')) return;
        // Suppress PlayReady / EME / MediaKey console warnings
        if (typeof args[0] === 'string' && (
            args[0].includes('PlayReady') || 
            args[0].includes('eme') || 
            args[0].includes('MediaKey') || 
            args[0].includes('license') ||
            args[0].includes('DRM') ||
            args[0].includes('widevine')
        )) return;
        originalWarn(...args);
    };
    // Also suppress console.error for PlayReady/DRM
    const originalErr = console.error;
    console.error = (...args) => {
        if (typeof args[0] === 'string' && (
            args[0].includes('PlayReady') || 
            args[0].includes('eme') || 
            args[0].includes('MediaKey') || 
            args[0].includes('license') ||
            args[0].includes('DRM')
        )) return;
        originalErr(...args);
    };
    // Global Safe Style helper (gs)
    window.gs = function (id, prop, val) {
        const el = typeof id === 'string' ? document.getElementById(id) : id;
        if (el && el.style) el.style[prop] = val;
    };
