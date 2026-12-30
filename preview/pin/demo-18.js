(function(){
  function tick(){
    var order = ["zk-ritual-card-question","zk-ritual-card-photo","zk-ritual-card-note","zk-ritual-card-doodle","zk-ritual-card-voice","zk-ritual-card-letters"];
    var chosen = null;
    // When the branch has wilted and a situation letter is waiting on it, that is
    // what the plant is saying, so that is what carries the frame.
    // The letter slot is not tied to the wilt. It fires when a new reason is written,
    // which is not built yet, so for now nothing forces the frame onto it.
    for (var i = 0; i < order.length && !chosen; i++) {
      var el = document.getElementById(order[i]);
      if (!el) continue;
      var due = false;
      if (el.id === "zk-ritual-card-question") { var st = document.getElementById("zk-dq-state"); due = !!(st && /Nobody has answered|Answer too/.test(st.textContent)); }
      else if (el.id === "zk-ritual-card-letters") { var lst = document.getElementById("zk-letter-plant-list"); due = !!(lst && /Open the letter/.test(lst.innerHTML)); }
      else { due = el.querySelectorAll(".zk-check-pill.done").length < 2; }
      if (due) chosen = el;
    }
    document.querySelectorAll(".zk-ritual-item").forEach(function (el) {
      el.classList.toggle("is-due", el === chosen);
      if (el === chosen) { el.setAttribute("data-zk-waiting", String(window.ZKLettersWaitingCount || 0)); } else { el.removeAttribute("data-zk-waiting"); }
    });
  }
  setInterval(tick, 3000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tick); else tick();
})();
