/* ==========================================================================
   Zekra theme runtime.

   Loaded in <head> on every page, before anything paints, so the page comes up
   in the saved theme instead of flashing the default first. The theme lives in
   localStorage under zk_theme, which every page and every tab reads, so the
   homepage, the studio and the vault always agree.

   Add or change a theme in two places: the tokens in themes.css and the entry
   in THEMES below (the entry is what the admin switcher draws and what the
   vault's utility colours are built from).
   ========================================================================== */
(function () {
    var KEY = 'zk_theme';

    var THEMES = [
        {
            id: 'rose', label: 'Zekra Rose', sub: 'Pink, rose, script',
            surface: '#FCE4EC', surface2: '#FFF3F7', ink: '#1E293B', accent: '#E8467C'
        },
        {
            id: 'paper', label: 'Paper', sub: 'Cream and terracotta',
            surface: '#FDFCF0', surface2: '#FFFDFA', ink: '#2A211C', accent: '#B4432F'
        },
        {
            id: 'cream', label: 'Cream and Ink', sub: 'Bold, heavy type',
            surface: '#FBF1DF', surface2: '#FFF9EC', ink: '#1A1714', accent: '#E23A5E'
        },
        /* Midnight is written and parked: its token block is in themes.css, but
           the vault's legacy light cards and the studio's white panels still
           carry hardcoded inks, so it does not hold 4.5:1 yet. It goes in the
           switcher when its contrast pass lands, not before.
        {
            id: 'midnight', label: 'Midnight', sub: 'Dark, warm gold',
            surface: '#14100F', surface2: '#1E1815', ink: '#F5EDE3', accent: '#E0A03C'
        },
        */
        {
            id: 'sage', label: 'Sage', sub: 'Quiet, printed',
            surface: '#F2F0E9', surface2: '#FAF9F3', ink: '#2C2A26', accent: '#4F6246'
        }
    ];

    function byId(id) {
        for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
        return THEMES[0];
    }

    function read() {
        var id = null;
        try { id = localStorage.getItem(KEY); } catch (e) { }
        for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return id;
        return THEMES[0].id;
    }

    function apply(id) {
        var theme = byId(id);
        var root = document.documentElement;
        root.setAttribute('data-theme', theme.id);
        root.setAttribute('data-theme-label', theme.label);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme.surface);
    }

    function set(id) {
        var theme = byId(id);
        try { localStorage.setItem(KEY, theme.id); } catch (e) { }
        apply(theme.id);
        try {
            window.dispatchEvent(new CustomEvent('zk:theme', { detail: theme }));
        } catch (e) { }
        return theme;
    }

    /* --- colour maths, so a theme only has to name four colours ---------- */
    function hex(c) {
        c = String(c).replace('#', '');
        if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
    }
    function toHex(rgb) {
        return '#' + rgb.map(function (v) {
            var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
            return s.length === 1 ? '0' + s : s;
        }).join('');
    }
    function mix(a, b, t) {
        var x = hex(a), y = hex(b);
        return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
    }

    /* The vault still speaks in Tailwind's pink/rose/gray/white utilities. It
       reads these instead, so one theme switch recolours the whole page. */
    function tailwindColors(theme) {
        theme = theme || byId(read());
        var accent = theme.accent, ink = theme.ink, surface = theme.surface;
        var accentScale = {
            50: mix(accent, '#ffffff', 0.90),
            100: mix(accent, '#ffffff', 0.78),
            200: mix(accent, '#ffffff', 0.58),
            300: mix(accent, ink, 0.28),
            400: accent,
            500: mix(accent, ink, 0.14),
            600: mix(accent, ink, 0.26),
            700: mix(accent, ink, 0.38),
            800: mix(accent, ink, 0.50),
            900: mix(accent, ink, 0.62)
        };
        var grayScale = {
            50: mix(surface, '#ffffff', 0.55),
            100: mix(surface, '#ffffff', 0.38),
            200: mix(ink, surface, 0.12),
            300: mix(ink, surface, 0.34),
            400: mix(ink, surface, 0.58),
            500: mix(ink, surface, 0.74),
            600: mix(ink, surface, 0.86),
            700: mix(ink, surface, 0.94),
            800: ink,
            900: ink
        };
        return {
            pink: accentScale,
            rose: accentScale,
            gray: grayScale,
            slate: grayScale,
            white: '#FFFFFF'
        };
    }

    window.ZKTheme = {
        key: KEY,
        themes: THEMES,
        current: function () { return byId(read()); },
        currentId: read,
        set: set,
        apply: apply,
        tailwindColors: tailwindColors
    };

    apply(read());
})();
