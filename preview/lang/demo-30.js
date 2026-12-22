(function(){try{
  if (!/([?&])still=1/.test(location.search)) return;
  var put = function () {
    var box = document.getElementById("spotify-container"); if (!box) return;
    var fr = box.querySelector("iframe"); if (!fr) return;
    var img = document.createElement("img");
    img.src = "demo/song-still.webp"; img.alt = "Perfect by Ed Sheeran on Spotify";
    img.style.cssText = "width:100%;height:auto;display:block;border-radius:12px";
    img.dataset.zkStill = "1";
    fr.replaceWith(img);
  };
  put();
  if (window.MutationObserver) new MutationObserver(put).observe(document.body, {childList:true, subtree:true});
  var left = 240; (function again(){ put(); if (--left > 0) requestAnimationFrame(again); })();
}catch(e){}})();
