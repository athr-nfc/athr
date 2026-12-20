(function(){try{
  if (!/([?&])sheet=1/.test(location.search)) return;
  var m = location.search.match(/[?&]tab=(plant|today|moments)/);
  var want = m ? m[1] : "plant";
  var wantId = want === "today" ? "zk-tab-btn-rituals" : (want === "moments" ? "zk-tab-btn-moments" : "zk-tab-btn-space");
  var tries = 0, lastClick = -99;
  (function go(){
    var modal = document.getElementById("zk-corner-modal");
    var open = !!(modal && modal.hidden === false);
    if (!open && tries - lastClick > 40) {
      lastClick = tries;
      var pet = document.getElementById("zk-floating-pet");
      if (pet) {
        pet.dispatchEvent(new PointerEvent("pointerdown", {bubbles:true, clientX:350, clientY:120, pointerId:1}));
        pet.dispatchEvent(new PointerEvent("pointerup", {bubbles:true, clientX:350, clientY:120, pointerId:1}));
      }
    } else if (open) {
      var b = document.getElementById(wantId);
      if (b && !b.classList.contains("is-active")) b.click();
    }
    if (++tries < 900) requestAnimationFrame(go);
  })();
}catch(e){}})();
