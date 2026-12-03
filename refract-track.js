(() => {
'use strict';
const doc=document, html=doc.documentElement, inFrame=window!==window.top;
if(/^\/n\/embeds\//.test(location.pathname))return;
const classicHero='.fullHero:not(.m-showTracksSummary)';
const trackStructure='.fullHero__waveform,.listenContent__waveform,[role="slider"][aria-valuemax]';
const nonTrack=new Set(['tracks','albums','sets','playlists','reposts','popular-tracks','likes','following','followers','comments','spotlight']);
let enabled=false, hero=null, timer=0,currentPath='', rootWatch=null, marked=new Map();
const watch=new MutationObserver(rs=>{
 if(!enabled||!trackPath(location.pathname))return;
 if(!hero?.isConnected||location.pathname!==currentPath||rs.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.fullHero,main,#content,.listenContent,section[aria-label="Track header" i],iframe')||n.querySelector('iframe,section[aria-label="Track header" i]')))))queue();
});
function queue(){if(!timer)timer=setTimeout(scan,85);}
function trackPath(s){
 const p=s.replace(/^\/n\//,'/').split('/').filter(Boolean);
 return p.length===2&&!['you','discover','search','pages','embeds','stations','charts','messages','settings','upload'].includes(p[0])&&!nonTrack.has(p[1]);
}
function visible(n){return !!n?.getClientRects().length&&!n.closest('[hidden],.sc-hidden');}
function scan(){
 timer=0;
 currentPath=location.pathname;
 const possible=enabled&&trackPath(currentPath);
 const scanRoot=doc.body;
 if(possible&&scanRoot&&rootWatch!==scanRoot){watch.disconnect();watch.observe(scanRoot,{childList:true,subtree:true});rootWatch=scanRoot;}
 if(!possible&&rootWatch){watch.disconnect();rootWatch=null;}
 const next=new Map();
 function note(n,attr,v=''){
  if(!n)return;
  if(!next.has(n))next.set(n,new Set());
  next.get(n).add(attr);if(n.getAttribute(attr)!==v)n.setAttribute(attr,v);
 }
 const page=doc.querySelector('#app #content,main#main,#app .l-container.l-content,main');
 const modern=possible?[...doc.querySelectorAll('section[aria-label="Track header" i]')].find(visible):null;
 const classic=possible&&page?[...page.querySelectorAll(classicHero)].find(n=>visible(n)&&!!n.querySelector(trackStructure)):null;
 hero=modern||classic||null;
 let embedded=null;
 if(possible&&!inFrame&&!hero){
  for(const i of doc.querySelectorAll('iframe[src]')){
   try{
    const u=new URL(i.getAttribute('src'), location.href);
    if(u.origin!==location.origin||!visible(i))continue;
    const child=i.contentDocument;
    const path=child?.location?.pathname||u.pathname;
    const expected=currentPath.replace(/^\/n\//,'/').replace(/\/$/,'');
    if(path.startsWith('/n/')&&path.slice(2).replace(/\/$/,'')===expected&&trackPath(path)){
      embedded=i;break;
    }
   }catch{}
  }
 }
 if(hero){
  const scope=hero.closest('#content,main,.l-container.l-content')||page||hero.parentElement;
  note(scope,'data-refract-track-page');
  // The modern renderer can be hosted inside a full-width, independently
  // scrolling shell. Clear ancestor backgrounds, not the hero or its children.
  if(modern){
    for(let n=scope.parentElement;n&&n!==doc.body&&n!==html;n=n.parentElement)note(n,'data-rf-track-view-shell');
    note(scope,'data-rf-track-surface','modern');
  }else{
    note(scope.closest('.l-container.l-content')||scope,'data-rf-track-surface','classic');
  }
  note(hero,'data-refract-hero',modern?'modern':'classic');
  for(let n=hero.parentElement;n&&n!==scope&&n!==doc.body&&n!==html;n=n.parentElement)note(n,'data-rf-track-shell');
  if(modern){
   const heading=modern.querySelector('h1,h2,[role=heading]');
   if(heading)note(heading,'data-rf-track-title');
   const layout=[...modern.children].find(n=>heading&&n.contains(heading)&&n.querySelector('[role="slider"]'));
   note(layout,'data-rf-track-layout');
  }
 }
 if(embedded){
  note(embedded,'data-rf-track-shell');
  for(let n=embedded.parentElement;n&&n!==doc.body&&n!==html;n=n.parentElement)note(n,'data-rf-track-shell');
 }
 html.toggleAttribute('data-refract-track',!!(hero||embedded));
 html.toggleAttribute('data-refract-track-embedded',!!hero&&inFrame);
 html.toggleAttribute('data-rf-track-modern',!!modern);
 html.toggleAttribute('data-rf-track-webi-host',!!embedded&&!!embedded.closest('body > .webiIframeV2Layout:not(.fullScreen):not(.sc-hidden)'));
 for(const [n,attrs] of marked)for(const attr of attrs)if(!next.get(n)?.has(attr))n.removeAttribute(attr);
 marked=next;
}
function prefs(o){
 enabled=o?.enabled!==false;
 if(typeof o?.accent==='string'&&/^#[0-9a-f]{6}$/i.test(o.accent)){
   html.style.setProperty('--refract-track-accent',o.accent);
   const [r,g,b]=o.accent.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
   const m=Math.max(r,g,b),n=Math.min(r,g,b),d=m-n;
   const h=!d?20:60*(m===r?(g-b)/d:m===g?(b-r)/d+2:(r-g)/d+4);
   html.style.setProperty('--refract-wave-hue',(h-20)+'deg');
 }else{html.style.removeProperty('--refract-track-accent');html.style.removeProperty('--refract-wave-hue');}
 html.toggleAttribute('data-refract-track-lite',o?.lite===true);
 queue();
}
chrome.storage.local.get('immortal').then(r=>prefs(r.immortal)).catch(()=>prefs({}));
chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.immortal)prefs(c.immortal.newValue);});
window.navigation?.addEventListener('navigatesuccess',queue);
window.addEventListener('popstate',queue);
doc.addEventListener('load',e=>{if(e.target.tagName==='IFRAME')queue();},true);
doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)queue();});
})();
