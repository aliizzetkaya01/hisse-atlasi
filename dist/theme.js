// Açık / koyu gri tema. <head> içinde beklemeden çalışır; sayfa yanlış renkle açılıp değişmez.
(()=>{
 const KEY='hisse-atlasi-theme',root=document.documentElement;
 const read=()=>{try{return localStorage.getItem(KEY)==='dark'?'dark':'light'}catch{return 'light'}};
 const apply=t=>{root.dataset.theme=t;document.querySelectorAll('.theme-switch').forEach(b=>b.setAttribute('aria-pressed',String(t==='dark')))};
 const label=()=>document.querySelectorAll('.theme-switch').forEach(b=>b.setAttribute('aria-label',root.lang==='en'?'Dark theme':'Koyu tema'));
 new MutationObserver(label).observe(root,{attributes:true,attributeFilter:['lang']});
 apply(read());
 document.addEventListener('DOMContentLoaded',()=>{apply(root.dataset.theme);label()});
 document.addEventListener('click',e=>{if(!e.target.closest('.theme-switch'))return;const t=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem(KEY,t)}catch{}apply(t)});
 addEventListener('storage',e=>{if(e.key===KEY)apply(read())});
 addEventListener('pageshow',e=>{if(e.persisted)apply(read())});
})();
