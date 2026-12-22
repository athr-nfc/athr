/* ==========================================================================
   ATHAR · the two names on the cover, and the plant between them

   The cover sets the couple's names at display size with the rose standing in
   place of the ampersand. At 390 a pair of real names breaks wherever the line
   runs out, and the break can land after the plant, leaving a lone letter on
   the next line under the flower - the first thing a couple sees after they
   join. Or it can leave the plant stranded at the end of the first line.

   So the names are built as two units with the break only at the joint: the
   first name, then the plant with the second name glued to it. Nothing is
   rewritten unless the plant is actually there (the other cover style keeps
   its ampersand and is left alone), and if a single name is wider than the
   screen on its own the units are allowed to break inside again rather than
   run off the edge.

   Everything the page already relies on stays: the ampersand keeps its .zk-amp
   span as a direct child of #ui-n (the plant is inserted in front of it, and
   the page's own tidy pass looks for it), and the plant keeps its id.
   ========================================================================== */
(function () {
    'use strict';

    var CSS = [
        '#ui-n.zk-names-split .zk-name-a,',
        '#ui-n.zk-names-split .zk-name-b { white-space: nowrap; }',
        '#ui-n.zk-names-loose .zk-name-a,',
        '#ui-n.zk-names-loose .zk-name-b { white-space: normal; }',
        /* unicode-bidi: plaintext takes the direction of the first strong
           character and ignores dir=, which put the plant back at the far left.
           With normal bidi the heading's own direction decides. */
        '#ui-n.zk-names-split[dir="rtl"] { unicode-bidi: normal; }',
        /* the plate: the ampersand belongs to the second name, so a pair too
           long for one line breaks between the names and never leaves the
           ampersand stranded at the end of the first line */
        '#ui-n.zk-names-join .zk-name-b { white-space: nowrap; }',
        '#ui-n.zk-names-join .zk-name-a { white-space: nowrap; }',
        '#ui-n.zk-names-join.zk-names-loose .zk-name-a,',
        '#ui-n.zk-names-join.zk-names-loose .zk-name-b { white-space: normal; }'
    ].join('\n');

    function injectCss() {
        if (document.getElementById('zk-cover-names-css')) return;
        var st = document.createElement('style');
        st.id = 'zk-cover-names-css';
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
    }

    /* the two names as the page has them right now: the plant and our own spans
       come out, the ampersand stays because it is the separator */
    function names() {
        var el = document.getElementById('ui-n');
        if (!el) return null;
        var c = el.cloneNode(true);
        var junk = c.querySelectorAll('#zk-couple-plant-inline, .zk-name-a, .zk-name-b');
        for (var i = 0; i < junk.length; i++) junk[i].parentNode.removeChild(junk[i]);
        var t = (c.textContent || '').replace(/\s+/g, ' ').trim();
        var at = t.indexOf('&');
        if (at < 1 || at === t.length - 1) return null;
        var a = t.slice(0, at).trim(), b = t.slice(at + 1).trim();
        if (!a || !b) return null;
        return { a: a, b: b, el: el };
    }

    function already(n) {
        var a = n.el.querySelector('.zk-name-a'), b = n.el.querySelector('.zk-name-b');
        if (!(a && b)) return false;
        var bText = (b.textContent || '').replace(/^[&\s]+/, '').trim();
        var same = a.textContent === n.a && (b.textContent === n.b || bText === n.b);
        return !!(same && (n.el.classList.contains('zk-names-split') ||
                           n.el.classList.contains('zk-names-join')));
    }

    function fit(el) {
        el.classList.remove('zk-names-loose');
        /* a name that cannot fit on its own line is allowed to break inside
           again: overflowing the screen is worse than a second line */
        if (el.scrollWidth > el.clientWidth + 1) el.classList.add('zk-names-loose');
    }

    var busy = false;

    /* which cover the room is wearing: 'plate' shows the ampersand, 'plant'
       stands the rose in its place, 'line' is the plain one */
    function style() {
        return (document.documentElement.getAttribute('data-zk-couple') || '');
    }

    /* the plate has no rose between the names, so the whole pair is one line
       until it cannot be: shrink the type to fit, and only then break, at the
       joint between the two names. A floor keeps the names readable - below it
       the pair wraps rather than shrinking to a caption. */
    function fitPlate(el) {
        var FLOOR = 22;
        el.style.removeProperty('font-size');
        el.classList.remove('zk-names-loose');
        /* a little air inside the plate's border: type that runs edge to edge
           reads as an accident, not a cover */
        var avail = el.clientWidth - 8;
        if (avail < 40) return;
        /* scrollWidth on a wrapping box only ever reports the box, so the pair
           is measured with the line held open */
        var prev = el.style.whiteSpace;
        el.style.whiteSpace = 'nowrap';
        var natural = el.scrollWidth;
        el.style.whiteSpace = prev;
        if (natural <= avail + 1) return;       /* one line at full size */
        /* it needs two lines. The break goes at the joint, so what has to fit
           is each name with its half of the ampersand, not the whole pair. */
        var a = el.querySelector('.zk-name-a'), b = el.querySelector('.zk-name-b');
        var wide = Math.max(a ? a.getBoundingClientRect().width : 0,
                            b ? b.getBoundingClientRect().width : 0);
        if (!wide) return;
        if (wide > avail + 1) {
            var cur = parseFloat(window.getComputedStyle(el).fontSize) || 40;
            var size = Math.max(FLOOR, Math.floor(cur * (avail / wide) * 10) / 10);
            el.style.setProperty('font-size', size + 'px', 'important');
            var after = Math.max(a ? a.getBoundingClientRect().width : 0,
                                 b ? b.getBoundingClientRect().width : 0);
            if (after > avail + 1) el.classList.add('zk-names-loose');
        }
    }

    function build() {
        if (busy) return;
        var n = names();
        if (!n) return;
        var plant = document.getElementById('zk-couple-plant-inline');
        var plate = style() === 'plate';
        if (!plant && !plate) return;           /* the plain cover, untouched */
        if (already(n)) { if (plate) fitPlate(n.el); else fit(n.el); return; }

        busy = true;
        try {
            var el = n.el;
            var amp = el.querySelector('.zk-amp');
            var ampText = amp ? (amp.textContent || '&') : '&';
            el.textContent = '';
            var sa = document.createElement('span');
            sa.className = 'zk-name-a';
            sa.textContent = n.a;
            var sb = document.createElement('span');
            sb.className = 'zk-name-b';
            el.appendChild(sa);
            if (plant) {
                el.appendChild(document.createTextNode(' '));
                el.appendChild(plant);          /* the break falls here */
                if (amp) el.appendChild(amp);
                sb.textContent = n.b;
            } else {
                /* the plate: the ampersand travels with the second name, and
                   the space before it is the only place the pair may break -
                   so a long pair reads "Layla" / "& Amir", never "Layla &" */
                var ma = document.createElement('span');
                ma.className = 'zk-amp';
                ma.textContent = ampText;
                sb.appendChild(ma);
                sb.appendChild(document.createTextNode(' ' + n.b));
                el.appendChild(document.createTextNode(' '));
            }
            el.appendChild(sb);
            /* an Arabic pair reads right to left, and in a left-to-right line
               box the plant lands at the far left of the second line, past the
               name instead of in front of it. The heading takes the direction
               of the names it is showing. */
            if (/[\u0600-\u06FF]/.test(n.a + n.b)) el.setAttribute('dir', 'rtl');
            else el.removeAttribute('dir');
            el.classList.add('zk-names-split');
            if (plant) { el.classList.add('zk-names-split'); fit(el); }
            else { el.classList.add('zk-names-join'); fitPlate(el); }
        } finally {
            busy = false;
        }
    }

    function start() {
        injectCss();
        build();
        try {
            var el = document.getElementById('ui-n');
            if (el) {
                new MutationObserver(function () {
                    if (busy) return;
                    setTimeout(build, 30);
                }).observe(el, { childList: true, subtree: true, characterData: true });
            }
        } catch (e) { }
        setInterval(build, 2000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.AtharCoverNames = { build: build };
})();
