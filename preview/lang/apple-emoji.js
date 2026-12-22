/* Emoji, the iPhone way, on every phone.
 *
 * He said it plainly: the emoji look like an iPhone's on his phone, and his
 * phone is an Android. Android, Windows and Linux each draw their own set, so
 * the same flower is a different flower on every device, and the room is built
 * out of them.
 *
 * This paints the site's emoji with Apple's own artwork instead. Every emoji
 * the pages actually use is shipped in assets/emoji/apple - a small set, only
 * the ones the site needs, so it works offline and with no network round trip.
 * An emoji a couple types that is not in that set is fetched once from the
 * same open dataset and cached by the browser.
 *
 * The text is never rewritten: each emoji becomes an <img> carrying the emoji
 * as its alt text, and if an image cannot load the original character comes
 * back. Nothing is touched inside an input, a textarea, a code block or
 * anything being edited, and on an iPhone or a Mac - which already draw these
 * - nothing is touched at all.
 */
(function () {
    'use strict';

    var LOCAL = {
        "👨‍👩‍👧": "1f468-200d-1f469-200d-1f467",
        "⏭️": "23ed-fe0f",
        "☀️": "2600-fe0f",
        "☁️": "2601-fe0f",
        "♻️": "267b-fe0f",
        "⚠️": "26a0-fe0f",
        "✈️": "2708-fe0f",
        "✍️": "270d-fe0f",
        "✔️": "2714-fe0f",
        "❄️": "2744-fe0f",
        "❤️": "2764-fe0f",
        "🌤️": "1f324-fe0f",
        "🏎️": "1f3ce-fe0f",
        "🏗️": "1f3d7-fe0f",
        "🕊️": "1f54a-fe0f",
        "🖋️": "1f58b-fe0f",
        "🖼️": "1f5bc-fe0f",
        "🗑️": "1f5d1-fe0f",
        "🛍️": "1f6cd-fe0f",
        "🛠️": "1f6e0-fe0f",
        "🛡️": "1f6e1-fe0f",
        "🛰️": "1f6f0-fe0f",
        "⏭": "23ed-fe0f",
        "⏳": "23f3",
        "☀": "2600-fe0f",
        "☁": "2601-fe0f",
        "☕": "2615",
        "♥": "2665-fe0f",
        "♻": "267b-fe0f",
        "⚠": "26a0-fe0f",
        "⚡": "26a1",
        "✅": "2705",
        "✈": "2708-fe0f",
        "✍": "270d-fe0f",
        "✔": "2714-fe0f",
        "✨": "2728",
        "❄": "2744-fe0f",
        "❌": "274c",
        "❤": "2764-fe0f",
        "⭐": "2b50",
        "🃏": "1f0cf",
        "🆕": "1f195",
        "🌃": "1f303",
        "🌇": "1f307",
        "🌌": "1f30c",
        "🌑": "1f311",
        "🌙": "1f319",
        "🌤": "1f324-fe0f",
        "🌰": "1f330",
        "🌱": "1f331",
        "🌷": "1f337",
        "🌸": "1f338",
        "🌹": "1f339",
        "🌺": "1f33a",
        "🌿": "1f33f",
        "🍔": "1f354",
        "🍕": "1f355",
        "🎀": "1f380",
        "🎁": "1f381",
        "🎆": "1f386",
        "🎉": "1f389",
        "🎒": "1f392",
        "🎧": "1f3a7",
        "🎨": "1f3a8",
        "🎬": "1f3ac",
        "🎮": "1f3ae",
        "🎵": "1f3b5",
        "🏎": "1f3ce-fe0f",
        "🏗": "1f3d7-fe0f",
        "🏠": "1f3e0",
        "👑": "1f451",
        "👤": "1f464",
        "👦": "1f466",
        "👧": "1f467",
        "👫": "1f46b",
        "💌": "1f48c",
        "💎": "1f48e",
        "💕": "1f495",
        "💖": "1f496",
        "💙": "1f499",
        "💣": "1f4a3",
        "💤": "1f4a4",
        "💧": "1f4a7",
        "💫": "1f4ab",
        "💬": "1f4ac",
        "💰": "1f4b0",
        "💼": "1f4bc",
        "📂": "1f4c2",
        "📅": "1f4c5",
        "📋": "1f4cb",
        "📌": "1f4cc",
        "📓": "1f4d3",
        "📚": "1f4da",
        "📜": "1f4dc",
        "📝": "1f4dd",
        "📢": "1f4e2",
        "📦": "1f4e6",
        "📱": "1f4f1",
        "📷": "1f4f7",
        "📸": "1f4f8",
        "🔀": "1f500",
        "🔁": "1f501",
        "🔐": "1f510",
        "🔑": "1f511",
        "🔒": "1f512",
        "🔓": "1f513",
        "🔗": "1f517",
        "🔥": "1f525",
        "🕊": "1f54a-fe0f",
        "🕒": "1f552",
        "🖋": "1f58b-fe0f",
        "🖼": "1f5bc-fe0f",
        "🗑": "1f5d1-fe0f",
        "😊": "1f60a",
        "😐": "1f610",
        "😔": "1f614",
        "😠": "1f620",
        "😡": "1f621",
        "😴": "1f634",
        "🚀": "1f680",
        "🚗": "1f697",
        "🚨": "1f6a8",
        "🛍": "1f6cd-fe0f",
        "🛒": "1f6d2",
        "🛟": "1f6df",
        "🛠": "1f6e0-fe0f",
        "🛡": "1f6e1-fe0f",
        "🛰": "1f6f0-fe0f",
        "🟢": "1f7e2",
        "🤍": "1f90d",
        "🥱": "1f971",
        "🥺": "1f97a",
        "🦋": "1f98b",
        "🧹": "1f9f9",
        "🧼": "1f9fc",
        "🩹": "1fa79",
        "🪙": "1fa99",
        "🪟": "1fa9f",
        "🫂": "1fac2"
    };

    var LOCAL_DIR = 'assets/emoji/apple/';
    var REMOTE_DIR = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64/';

    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && !/Android/.test(ua))) return;

    var SKIP_TAGS = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|SVG|CANVAS|NOSCRIPT|TITLE|IFRAME)$/;
    var seg = null;
    try { if (window.Intl && Intl.Segmenter) seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); } catch (e) { seg = null; }

    function style() {
        if (document.getElementById('zk-emoji-style')) return;
        var s = document.createElement('style');
        s.id = 'zk-emoji-style';
        s.textContent = 'img.zk-emoji{width:1.12em;height:1.12em;vertical-align:-0.16em;margin:0 .03em;display:inline-block;object-fit:contain}' +
            'img.zk-emoji[data-zk-failed]{display:none}';
        (document.head || document.documentElement).appendChild(s);
    }

    function unified(ch) {
        var out = [];
        for (var i = 0; i < ch.length; i++) {
            var cp = ch.codePointAt(i);
            if (cp > 0xFFFF) i++;
            out.push(cp.toString(16));
        }
        return out.join('-');
    }

    function known(ch) {
        if (LOCAL[ch]) return LOCAL[ch];
        var bare = ch.replace(/\uFE0F/g, '').replace(/\uFE0E/g, '');
        return LOCAL[bare] || '';
    }

    /* A character nobody has seen before is only treated as emoji when it is
       unmistakably one: a pictograph, or a dingbat carrying the emoji
       presentation selector. A bare check mark stays a check mark. */
    function looksLikeEmoji(ch) {
        for (var i = 0; i < ch.length; i++) {
            var cp = ch.codePointAt(i);
            if (cp > 0xFFFF) i++;
            if (cp >= 0x1F000 && cp <= 0x1FAFF) return true;
            if (cp >= 0x1F900 && cp <= 0x1F9FF) return true;
        }
        if (ch.indexOf('\uFE0F') > -1) {
            for (var j = 0; j < ch.length; j++) {
                var c = ch.codePointAt(j);
                if (c >= 0x2600 && c <= 0x27BF) return true;
                if (c >= 0x2B00 && c <= 0x2BFF) return true;
            }
        }
        return false;
    }

    function makeImg(ch) {
        var img = document.createElement('img');
        img.className = 'zk-emoji';
        img.alt = ch;
        img.setAttribute('draggable', 'false');
        img.setAttribute('loading', 'lazy');
        var uni = known(ch);
        if (uni) {
            img.src = LOCAL_DIR + uni + '.png';
        } else {
            img.src = REMOTE_DIR + unified(ch) + '.png';
            img.addEventListener('error', function () {
                var bare = ch.replace(/\uFE0F/g, '');
                if (bare !== ch && !img.dataset.zkSecond) {
                    img.dataset.zkSecond = '1';
                    img.src = REMOTE_DIR + unified(bare) + '.png';
                    return;
                }
                var t = document.createTextNode(ch);
                if (img.parentNode) img.parentNode.replaceChild(t, img);
            });
        }
        return img;
    }

    function blocked(node) {
        var el = node.parentNode;
        while (el && el.nodeType === 1) {
            if (SKIP_TAGS.test(el.tagName)) return true;
            if (el.isContentEditable) return true;
            if (el.getAttribute && el.getAttribute('data-zk-noemoji') !== null) return true;
            if (el === document.body) return false;
            el = el.parentNode;
        }
        return false;
    }

    function paintText(node) {
        var text = node.nodeValue;
        if (!text || text.length > 8000) return;
        if (!/[\u2600-\u27BF\u2B00-\u2BFF\uD83C-\uDBFF]/.test(text)) return;
        if (blocked(node)) return;

        var pieces = null, pos = 0, changed = false;
        var graphemes = seg ? Array.from(seg.segment(text), function (s) { return { text: s.segment, index: s.index }; })
            : text.match(/[\s\S]/gu).reduce(function (acc, g) { acc.push({ text: g, index: acc.length ? acc[acc.length - 1].index + acc[acc.length - 1].text.length : 0 }); return acc; }, []);

        for (var i = 0; i < graphemes.length; i++) {
            var g = graphemes[i];
            if (!(known(g.text) || looksLikeEmoji(g.text))) continue;
            if (!pieces) pieces = [];
            if (g.index > pos) pieces.push(document.createTextNode(text.slice(pos, g.index)));
            pieces.push(makeImg(g.text));
            pos = g.index + g.text.length;
            changed = true;
        }
        if (!changed || !pieces) return;
        if (pos < text.length) pieces.push(document.createTextNode(text.slice(pos)));
        var frag = document.createDocumentFragment();
        for (var k = 0; k < pieces.length; k++) frag.appendChild(pieces[k]);
        node.parentNode.replaceChild(frag, node);
    }

    function paintElement(root) {
        if (!root || root.nodeType !== 1) {
            if (root && root.nodeType === 3) paintText(root);
            return;
        }
        if (root.classList && root.classList.contains('zk-emoji')) return;
        if (blocked(root)) return;
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var batch = [], n;
        while ((n = walker.nextNode())) batch.push(n);
        for (var i = 0; i < batch.length; i++) {
            if (batch[i].parentNode) paintText(batch[i]);
        }
    }

    var queue = [], scheduled = false;
    function flush() {
        scheduled = false;
        var items = queue.slice(0, 120);
        queue = queue.slice(120);
        for (var i = 0; i < items.length; i++) {
            try { paintElement(items[i]); } catch (e) { }
        }
        if (queue.length) schedule();
    }
    function schedule() {
        if (scheduled) return;
        scheduled = true;
        (window.requestAnimationFrame || window.setTimeout)(flush, 16);
    }

    function start() {
        style();
        paintElement(document.body);
        if (!window.MutationObserver) return;
        var mo = new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var m = muts[i];
                if (m.type === 'characterData') { queue.push(m.target); continue; }
                for (var j = 0; j < m.addedNodes.length; j++) {
                    var n = m.addedNodes[j];
                    if (n.nodeType === 1 || n.nodeType === 3) queue.push(n);
                }
            }
            if (queue.length) schedule();
        });
        mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
    window.zkAppleEmoji = { paint: function (root) { paintElement(root || document.body); }, map: LOCAL };
})();
