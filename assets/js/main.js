(function(){
  var KEY='nl-portfolio-lang';
  function setLang(l){
    document.documentElement.lang=l;
    try{localStorage.setItem(KEY,l);}catch(e){}
    document.querySelectorAll('.lang button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.set===l?'true':'false');});
    var t=document.documentElement.getAttribute('data-title-'+l); if(t) document.title=t;
    document.dispatchEvent(new CustomEvent('langchange',{detail:l}));
  }
  var saved=null; try{saved=localStorage.getItem(KEY);}catch(e){}
  if(!saved){saved=(navigator.language||'en').toLowerCase().indexOf('fr')===0?'fr':'en';}
  document.addEventListener('DOMContentLoaded',function(){
    document.querySelectorAll('.lang button').forEach(function(b){b.addEventListener('click',function(){setLang(b.dataset.set);});});
    setLang(saved);
  });
  window.NL={lang:function(){return document.documentElement.lang||'en';}};
})();
