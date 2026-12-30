(function () {
    var QUESTIONS = [
        "What is one thing you are grateful for in the other today?",
        "What made today better than yesterday?",
        "What is one small thing you want, without saying it?",
        "Where is your favourite place to go together?",
        "What is on your mind right now?",
        "What is the sweetest thing the other has said to you?",
        "What do you want the two of you to do this month?",
        "What calms you down when you are upset?",
        "What is one thing you want to learn together?",
        "What makes you laugh from your heart?",
        "If today repeated itself, would you want it to?",
        "What do you need from the other that you never say?",
        "Which memory brings you back to each other?",
        "What is one simple thing you could do today that would make the other happy?"
    ];
    function dayKey() {
        var d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
    function questionOfTheDay() {
        /* the plant's own bank, when it is loaded: same question for the two
           of them, swapped by either of them, never repeated for months */
        try { if (window.ATHAR_DAILY && window.ATHAR_DAILY.today) { var _pd = window.ATHAR_DAILY.today(); if (_pd) return _pd; } } catch (e) { }
        var d = new Date();
        var n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
        return QUESTIONS[n % QUESTIONS.length];
    }
    function mySide() { return (window.currentSide === "B") ? "B" : "A"; }
    function store() {
        // Legacy home of the answers: inside the shared vault document, which
        // both partners can read. Kept only so answers saved before the move
        // still show. Nothing new is written here.
        if (!window.vaultState) return null;
        if (!window.vaultState.dq || typeof window.vaultState.dq !== "object") window.vaultState.dq = {};
        return window.vaultState.dq;
    }

    // The answers live at dq/<vaultId>/<day>/<side>, outside the shared
    // document, where the database rules only let the other side read yours
    // once they have written their own. Until then the read is refused, which
    // simply reads here as "not answered yet".
    var dqRemote = { A: "", B: "" };
    var dqWatching = false;
    var dqTries = 0;
    var dqRetry = null;

    function dqVaultId() {
        var vid = (typeof SanctuaryEngine !== "undefined" && SanctuaryEngine.getActiveUID) ? SanctuaryEngine.getActiveUID() : null;
        if (!vid) vid = window.currentUser || null;
        if (!vid || vid === "undefined" || vid === "null") return null;
        return String(vid);
    }

    function dqBase() {
        var vid = dqVaultId();
        return vid ? ("dq/" + vid + "/" + dayKey()) : null;
    }

    function dqDb() {
        try {
            if (typeof firebase === "undefined" || !firebase.apps || !firebase.apps.length) return null;
            return firebase.database();
        } catch (e) { return null; }
    }

    function dqWatch(force) {
        if (dqWatching && !force) return;
        var base = dqBase(), db = dqDb();
        if (!base || !db) { if (dqTries++ < 20) setTimeout(function () { dqWatch(); }, 1500); return; }
        var me = mySide(), other = (me === "A") ? "B" : "A";
        if (dqWatching) {
            // Re-subscribing: the earlier attempt on the other side was refused,
            // so drop it and ask again now that something may have changed.
            try { db.ref(base + "/" + me).off(); db.ref(base + "/" + other).off(); } catch (e) { }
        }
        dqWatching = true;
        db.ref(base + "/" + me).on("value", function (snap) {
            var v = snap.val();
            if (v && typeof v.t === "string") { dqRemote[me] = v.t; render(); }
        }, function () { /* not readable: keep what we already have */ });
        db.ref(base + "/" + other).on("value", function (snap) {
            var v = snap.val();
            dqRemote[other] = (v && typeof v.t === "string") ? v.t : "";
            if (dqRetry) { clearTimeout(dqRetry); dqRetry = null; }
            render();
        }, function () {
            // permission_denied is the rule doing its job: they have not
            // answered yet, so there is nothing to show. Ask again in a minute,
            // in case they answer while this page is open.
            dqRemote[other] = "";
            render();
            if (dqRetry) clearTimeout(dqRetry);
            dqRetry = setTimeout(function () { dqWatch(true); }, 60000);
        });
    }
    function render() {
        var qEl = document.getElementById("zk-dq-text");
        if (!qEl) return;
        qEl.textContent = questionOfTheDay();
        var s = store() || {};
        var rec = s[dayKey()] || {};
        var me = mySide(), other = (me === "A") ? "B" : "A";
        // Prefer the private path; the shared document is only a fallback for
        // answers saved before the move.
        var mine = dqRemote[me] || rec[me] || "", theirs = dqRemote[other] || rec[other] || "";
        // The question is one of the five daily check-ins, so the room has to be
        // able to see whether it is done: it reads these two flags when it counts
        // the day and when it works out the light.
        window.ZKQuestionDone = !!(mine || theirs);
        window.ZKQuestionMine = !!mine;
        var ta = document.getElementById("zk-dq-answer");
        if (ta && document.activeElement !== ta) ta.value = mine;
        if (ta) {
            if (mine) { ta.setAttribute("readonly", "readonly"); } else { ta.removeAttribute("readonly"); }
        }
        var btn = document.getElementById("zk-dq-save");
        if (btn) btn.style.display = mine ? "none" : "";
        var state = document.getElementById("zk-dq-state");
        if (state) {
            state.textContent = mine ? (theirs ? "Both answers are in." : "Saved. Waiting for the other side.")
                : (theirs ? "The other side has answered. Answer too to see it." : "Nobody has answered today yet.");
        }
        var out = document.getElementById("zk-dq-other");
        if (out) {
            if (mine && theirs) { out.style.display = "block"; out.textContent = "The other side's answer: " + theirs; var wh = document.getElementById("zk-dq-when"); if (wh) { wh.style.display = "block"; wh.textContent = "Answered " + (rec[other + "At"] ? new Date(rec[other + "At"]).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "today"); } }
            else { out.style.display = "none"; out.textContent = ""; var wh2 = document.getElementById("zk-dq-when"); if (wh2) wh2.style.display = "none"; }
        }
        var row = document.getElementById("zk-status-question");
        if (row) {
            var nm = (window.ZekraCompanionNames && window.ZekraCompanionNames()) || { A: "You", B: "The other side" };
            var pill = function (done, label) {
                return "<span class=\"zk-check-pill " + (done ? "done" : "is-pending") + "\"><i class=\"" + (done ? "ri-check-line" : "ri-heart-3-line") + "\"></i>" + label + "</span>";
            };
            var hint = (mine && theirs) ? "Both answers shared" : ((mine || theirs) ? "One side left" : "Open to both");
            row.innerHTML = pill(!!mine, nm.A) + pill(!!theirs, nm.B) + "<span class=\"zk-ritual-soft-status\">" + hint + "</span>";
        }
    }
    function dqLegacySave(text) {
        // Fallback only: the rules for the private path are not deployed yet,
        // or the write was refused. Keeps the answer instead of losing it, in
        // the same place it has always been.
        var s = store();
        if (!s) return;
        var key = dayKey(), me = mySide();
        var rec = s[key] || {};
        rec[me] = text; rec[me + "At"] = Date.now();
        s[key] = rec;
        try { if (typeof window.svDB === "function") window.svDB(); } catch (e) { /* the page saves on its own too */ }
        render();
    }

    function save() {
        var ta = document.getElementById("zk-dq-answer");
        if (!ta) return;
        var text = String(ta.value || "").trim();
        if (!text) return;
        var me = mySide();
        var base = dqBase(), db = dqDb();
        dqRemote[me] = text;
        render();
        try { if (window.ZekraCompanion && window.ZekraCompanion.refresh) window.ZekraCompanion.refresh(); } catch (e) { /* the room repaints on its own too */ }
        if (!base || !db) { dqLegacySave(text); return; }
        db.ref(base + "/" + me).set({ t: text, at: Date.now() }).then(function () {
            // Our own answer is in, so the other side is readable now.
            dqWatch(true);
        }).catch(function (e) {
            console.warn("ZEKRA: daily answer kept in the shared document:", e && e.message);
            dqLegacySave(text);
        });
    }
    document.addEventListener("click", function (e) {
        var t = e.target;
        if (t && t.id === "zk-dq-save") { e.preventDefault(); save(); }
    });
    document.addEventListener("visibilitychange", function () {
        if (!document.hidden) dqWatch(true);
    });
    setInterval(render, 4000);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { render(); dqWatch(); });
    else { render(); dqWatch(); }
})();
