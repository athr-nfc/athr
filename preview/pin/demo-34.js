/* The stages are driven here rather than by a keyframe animation, so the plant
   is on screen at every moment of the cover instead of only between handovers.
   Under reduced motion it is the full plant, still. */
(function(){
  function start(){
    var box=document.querySelector('#global-loading .zk-plant-load');
    if(!box) return;
    var imgs=[].slice.call(box.querySelectorAll('img'));
    if(!imgs.length) return;
    var still=false;
    try{ still=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
    imgs.forEach(function(im){
      im.style.transition='opacity .26s ease, transform .26s ease';
      im.style.opacity='0';
    });
    function paint(i){
      imgs.forEach(function(im,k){
        im.style.opacity = (k===i) ? '1' : '0';
        im.style.transform = 'translateX(-50%) scale(' + ((k===i)?1:0.96) + ')';
      });
    }
    /* the line follows the reader, the same key the rest of the page uses */
    var lang='';
    try{
      lang=document.documentElement.getAttribute('data-zk-lang')||'';
      if(!lang){
        var id=''; try{ var sess=JSON.parse(localStorage.getItem('zekra_session_id')||'{}'); id=sess.id||''; }catch(e){}
        var side=((window.currentSide||localStorage.getItem('zk_side')||'A')==='B')?'B':'A';
        lang=localStorage.getItem('zk_lang_'+(id||'vault')+'_'+side)||'ar';
      }
    }catch(e){ lang='ar'; }
    var line=document.querySelector('#global-loading .zk-load-line');
    if(line) line.textContent = (lang==='en') ? 'Opening your page...' : 'بنجهّز صفحتك...';
    if(still){ paint(imgs.length-1); return; }
    var i=0; paint(0);
    setInterval(function(){ i=(i+1)%imgs.length; paint(i); }, 700);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
