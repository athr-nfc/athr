(function () {
    var SHAPES = [
        { k: "situation", label: "A situation" },
        { k: "date", label: "A date" },
        { k: "time", label: "A time" },
        { k: "birthday", label: "A birthday" }
    ];
    var SITUATIONS = ["When we are sad", "When you need me", "When you miss me", "When it is your birthday"];
    var shape = "situation";
    function side() { return (window.currentSide === "B") ? "B" : "A"; }
    function bag() { if (!window.vaultState) return null; if (!Array.isArray(window.vaultState.ow)) window.vaultState.ow = []; return window.vaultState.ow; }
    function esc(t) { return String(t || "").replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]; }); }
    function shapes() {
        var box = document.getElementById("zk-ow-shapes");
        if (!box) return;
        box.innerHTML = SHAPES.map(function (s) { return "<button type=\"button\" class=\"zk-ow-chip" + (s.k === shape ? " is-on" : "") + "\" data-ow-shape=\"" + s.k + "\">" + s.label + "</button>"; }).join("");
        var d = document.getElementById("zk-ow-detail");
        if (!d) return;
        if (shape === "situation") {
            d.innerHTML = "<select id=\"zk-ow-sit\" class=\"zk-dq-input\">" + SITUATIONS.map(function (x) { return "<option>" + esc(x) + "</option>"; }).join("") + "</select>";
        } else if (shape === "date") {
            d.innerHTML = "<input type=\"date\" id=\"zk-ow-date\" class=\"zk-dq-input\">";
        } else if (shape === "time") {
            d.innerHTML = "<input type=\"time\" id=\"zk-ow-time\" class=\"zk-dq-input\">";
        } else {
            d.innerHTML = "<input type=\"text\" id=\"zk-ow-bday\" class=\"zk-dq-input\" placeholder=\"Day and month, every year (e.g. 04-02)\">";
        }
    }
    function forLabel(l) {
        if (!l) return "";
        if (l.shape === "situation") return l.situation || "";
        if (l.shape === "date") return "Opens on " + (l.date || "");
        if (l.shape === "time") return "Opens at " + (l.time || "");
        return "Every " + (l.bday || "") + ", every year";
    }
    // The seam for a future trigger. Nothing switches this on today: the page
    // cannot know when a couple is fighting, so it does not pretend to.
    // One value, one place. Days of nothing between them before the branch is
    // treated as wilted and the situation letters surface on it.
    var LETTER_QUIET_DAYS = 3;
    function strainActive() {
        try {
            if (window.ZKLettersStrain) return !!window.ZKLettersStrain();
            var st = window.vaultState || {};
            var last = st.lastActivityAt || st.updatedAt || null;
            if (!last) return false;
            return (Date.now() - new Date(last).getTime()) >= LETTER_QUIET_DAYS * 86400000;
        } catch (e) { return false; }
    }
    window.ZKLettersStrainActive = strainActive;
    function render() {
        shapes();
        var list = document.getElementById("zk-ow-shelf-list");
        var plantList = document.getElementById("zk-letter-plant-list");
        var plantBox = document.getElementById("zk-letter-plant");
        if (!list) return;
        var all = bag() || [];
        var me = side();
        var html = "";
        var isSituation = function (l) { return l && l.shape === "situation"; };
        // The one place that decides which situation letters are open to them right
        // now: gated by the wilt, and only the ones this side has not opened yet.
        var eligibleSituation = function () {
            if (!strainActive()) return [];
            return all.filter(isSituation).filter(function (l) { return l && !(l.from !== me && l.opened); });
        };
        // Published by the same pass that renders the letters, so the count and what
        // is on the branch cannot drift. Only their unopened ones are unresolved.
        // sit has to exist before it is counted: it was counted one line above
        // its own declaration, so the count threw, and everything after it in
        // this render pass - the letter list included - never ran
        var sit = eligibleSituation();
        /* Opening a letter used to take it off the branch and show nothing:
           the list only ever held unopened ones, so the words the button
           promised never appeared anywhere. A letter this side has opened
           stays, with its text. */
        var sitShown = all.filter(isSituation);
        window.ZKLettersWaitingCount = sit.filter(function (l) { return l.from !== me && !l.opened; }).length;
        if (plantList && plantBox) {
            plantBox.style.display = (sit.length || sitShown.length) ? "block" : "none";
            plantList.innerHTML = sitShown.map(function (l) {
                var mine = l.from === me;
                return "<div class=\"zk-ow-item\" data-ow-id=\"" + esc(l.id) + "\"><b>" + esc(l.situation || "") + "</b>" + (mine ? "Sealed. Waiting for its moment." : (l.opened ? esc(l.text) : "<button type=\"button\" class=\"zk-ow-open\" data-ow-open=\"" + esc(l.id) + "\">Open the letter</button>")) + "</div>";
            }).join("");
        }
        all.filter(function (l) { return l && !isSituation(l); }).filter(function (l) { return l && l.from && l.from !== me; }).forEach(function (l) {
            html += l.opened
                ? "<div class=\"zk-ow-item\" data-ow-id=\"" + esc(l.id) + "\"><b>" + esc(forLabel(l)) + "</b>" + esc(l.text) + "</div>"
                : "<div class=\"zk-ow-item\" data-ow-id=\"" + esc(l.id) + "\"><b>" + esc(forLabel(l)) + "</b><button type=\"button\" class=\"zk-ow-open\" data-ow-open=\"" + esc(l.id) + "\">Open the letter</button></div>";
        });
        all.filter(function (l) { return l && !isSituation(l); }).filter(function (l) { return l && l.from === me; }).forEach(function (l) {
            html += "<div class=\"zk-ow-item\" data-ow-id=\"" + esc(l.id) + "\"><b>" + esc(forLabel(l)) + "</b>Sealed. Waiting for its moment.</div>";
        });
        list.innerHTML = html;
    }
    document.addEventListener("click", function (e) {
        var t = e.target; if (!t) return;
        if (t.id === "zk-ow-btn" || (t.parentElement && t.parentElement.id === "zk-ow-btn")) {
            var p = document.getElementById("zk-ow-panel");
            if (p) {
                // The button lives in the plant room, but the panel is written inside the
                // sketchbook sheet, so opening it there put it behind a screen he was not
                // looking at. Mount it on the page itself, over whichever room is open.
                if (p.parentElement !== document.body) document.body.appendChild(p);
                p.style.position = "fixed";
                // the sketchbook sheet sits at 100000, so the letters sheet must clear it
                p.style.zIndex = "100050";
                p.style.display = "block";
                render();
            }
            return;
        }
        if (t.id === "zk-ow-close") { var q = document.getElementById("zk-ow-panel"); if (q) q.style.display = "none"; return; }
        var sk = t.getAttribute && t.getAttribute("data-ow-shape");
        if (sk) { shape = sk; render(); return; }
        if (t.id === "zk-ow-seal") {
            var text = String((document.getElementById("zk-ow-text") || {}).value || "").trim();
            var rec = { id: "ow" + Date.now().toString(36), from: side(), shape: shape, text: text, at: Date.now(), opened: false };
            if (shape === "situation") rec.situation = (document.getElementById("zk-ow-sit") || {}).value || SITUATIONS[0];
            if (shape === "date") rec.date = (document.getElementById("zk-ow-date") || {}).value || "";
            if (shape === "time") rec.time = (document.getElementById("zk-ow-time") || {}).value || "";
            if (shape === "birthday") rec.bday = (document.getElementById("zk-ow-bday") || {}).value || "";
            if (!text) { var st = document.getElementById("zk-ow-state"); if (st) st.textContent = "Write the letter first."; return; }
            if ((shape === "date" && !rec.date) || (shape === "time" && !rec.time) || (shape === "birthday" && !rec.bday)) { var st2 = document.getElementById("zk-ow-state"); if (st2) st2.textContent = "Choose when it opens."; return; }
            var all = bag(); if (!all) return;
            all.push(rec);
            var tx = document.getElementById("zk-ow-text"); if (tx) tx.value = "";
            var s3 = document.getElementById("zk-ow-state"); if (s3) s3.textContent = "Sealed.";
            try { if (typeof window.svDB === "function") window.svDB(); } catch (err) {}
            render();
            return;
        }
        var oid = t.getAttribute && t.getAttribute("data-ow-open");
        if (oid) {
            var bl = bag() || [];
            var gate = null;
            bl.forEach(function (l) { if (l && l.id === oid) gate = l; });
            if (gate && gate.shape === "date" && gate.date && Date.now() < new Date(gate.date + "T00:00:00").getTime()) { var gs1 = document.getElementById("zk-ow-state"); if (gs1) gs1.textContent = "Sealed until " + gate.date + "."; return; }
            if (gate && gate.shape === "time" && gate.time && new Date().toTimeString().slice(0, 5) < gate.time) { var gs2 = document.getElementById("zk-ow-state"); if (gs2) gs2.textContent = "Sealed until " + gate.time + "."; return; }
            bl.forEach(function (l) { if (l && l.id === oid) l.opened = true; });
            try { if (typeof window.svDB === "function") window.svDB(); } catch (err) {}
            render();
        }
    });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
})();
