(() => {
'use strict';
if(location.pathname.replace(/\/$/,'')!=='/n/embeds/home-sdui')return;
const root=document.documentElement,H=ImmortalHome;
const shelfAttr='data-refract-shelf', gridAttr='data-refract-grid';
let enabled=false,prefs={},timer=0,previous=new Map();
const watch=new MutationObserver(queue);
const label=e=>e?.textContent?.trim().replace(/\s+/g,' ')||'';
function queue(){if(enabled&&!timer)timer=setTimeout(scan,155);}
function scan(){
 clearTimeout(timer);timer=0;if(!enabled||document.hidden)return;
 const next=new Map();
 function mark(node,key,val=''){
   if(!node)return;
   if(!next.has(node)) next.set(node,new Set());
   next.get(node).add(key);if(node.getAttribute(key)!==val)node.setAttribute(key,val);
 }
 for(const section of document.querySelectorAll('section')){
   const h=[...section.querySelectorAll('h2,h3,[role=heading]')].find(x=>x.closest('section')===section);
   const likes=[...section.querySelectorAll('.MuiPaper-root > p,[data-immortal-likes-banner] > p')].find(x=>x.closest('section')===section&&H.kind(label(x))==='likes');
   const title=label(h);
   const follower=/liked by people|людям, на которых|яких ти читаєш/i.test(title);
   const kind=likes?'likes':follower?'following':H.kind(title);
   if(!kind||section.querySelector(':scope > section'))continue;
   mark(section,shelfAttr,kind);
   if(kind==='artistTools'){
     mark(section,'data-refract-hidden');
     continue;
   }
   // Webi applies a solid theme surface to unnamed MUI wrappers around the
   // feed. Only touch ancestors of known feed shelves, never the cards.
   for(let parent=section.parentElement;parent&&parent!==document.body&&parent!==root;parent=parent.parentElement){
     if(!parent.matches('div,main,section,article')||parent.closest('[role="dialog"],[role="menu"],[role="listitem"],li'))break;
     mark(parent,'data-rf-home-feed-wrap');
   }
   if(prefs[kind==='following'?'recommendations':kind]===false)mark(section,'data-refract-hidden');
   if(likes){
     const banner=likes.parentElement;
     mark(banner,'data-refract-likes-title');
     mark(banner.closest('li'),'data-refract-wide-item');
   }
   if(!['likes','following','reposts'].includes(kind))continue;
   const lists=[...section.querySelectorAll('ul,ol,[role="list"]')].filter(n=>n.closest('section')===section);
   const list=lists.find(n=>{
     const elements=[...n.children].filter(x=>x.matches('li,[role="listitem"]'));
     return elements.length>=2&&elements.some(x=>x.querySelector('img,picture,[class*="Artwork"]')||x.classList.contains('MuiBox-root'));
   });
   if(!list)continue;
   mark(list,gridAttr,kind);
   for(const item of list.children){
      if(!item.matches('li,[role="listitem"]')||item.hasAttribute('data-refract-wide-item'))continue;
      mark(item,'data-refract-tile');
      const card=item.firstElementChild;
      if(card&&card.matches('div,article'))mark(card,'data-refract-card');
      if(kind==='reposts'){
        for(const nested of item.querySelectorAll('.MuiPaper-root'))if(nested!==card)mark(nested,'data-refract-subcard');
      }
   }
 }
 for(const [node,keys] of previous)for(const k of keys)if(!next.get(node)?.has(k))node.removeAttribute(k);
 previous=next;
}
function apply(s){
 const old=enabled;enabled=s.enabled;
 root.toggleAttribute('data-refract-frame',enabled);
 if(enabled){
   root.style.setProperty('--refract-frame-accent',s.accent);
   if(!old&&document.body)watch.observe(document.body,{childList:true,subtree:true});
   queue();
 }else{
   watch.disconnect();clearTimeout(timer);timer=0;
   root.style.removeProperty('--refract-frame-accent');
   for(const [n,keys] of previous)for(const k of keys)n.removeAttribute(k);previous.clear();
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue();});
Immortal.subscribe(apply);H.subscribe(p=>{prefs=p;queue();});
Promise.all([Immortal.read(),H.read()]).then(([s,p])=>{prefs=p;apply(s);}).catch(()=>{});
})();
