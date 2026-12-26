window.__zkProbe = "p2";
// Suppress Tailwind warning
        const originalWarn = console.warn;
        console.warn = (...args) => {
            if (typeof args[0] === 'string' && args[0].includes('cdn.tailwindcss.com should not be used in production')) return;
            originalWarn(...args);
        };
