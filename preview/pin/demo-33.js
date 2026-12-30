/* the corner follows the language already stored for this person and side;
   nothing on the page set one before, so absent a choice it stays Arabic */
(function(){try{
  var id='';try{var s=JSON.parse(localStorage.getItem('zekra_session_id')||'{}');id=s.id||'';}catch(e){}
  var side=((window.currentSide||localStorage.getItem('zk_side')||'A')==='B')?'B':'A';
  var l=null;try{l=localStorage.getItem('zk_lang_'+(id||'vault')+'_'+side);}catch(e){}
  document.documentElement.setAttribute('data-zk-lang',(l==='en')?'en':'ar');
}catch(e){}})();
