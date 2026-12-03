(() => {
 'use strict';
 // The Discover home shortcut is rendered by SoundCloud in a same-origin Webi frame.
 if (location.pathname.replace(/\/$/,'') !== '/n/embeds/home-sdui') return;
 const doc=document, mark='data-immortal-likes-banner', enabled='data-immortal-likes-theme';
 const labels=/^(?:your likes|ваши лайки|твои лайки|ваші вподобання|твої вподобання|vos j’aime|deine likes|tus me gusta)$/iu;
 const originalOrange=/(?:#c5451d|rgb\(\s*197[\s,]+\s*69[\s,]+\s*29\s*\))/i;
 let marked=null,timer=0,active=false;
 const obs=new MutationObserver(()=>{if(!marked?.isConnected||!isLabel(marked.querySelector(':scope > p')?.textContent))schedule();});
 function isLabel(text){return labels.test((text||'').trim().replace(/\s+/g,' ').replace(/[’']/g,'’'));}
 function scan(){
   timer=0;if(!active||doc.hidden)return;
   let next=null;
   for(const title of doc.querySelectorAll('p')){
     if(!isLabel(title.textContent))continue;
     const card=title.parentElement;
     if(card===marked){next=card;break;}
     if(card.querySelector(':scope > [aria-hidden="true"]') &&
       (card.classList.contains('MuiPaper-root')||originalOrange.test(getComputedStyle(card).backgroundImage))){
       next=card;break;
     }
   }
   if(marked!==next){marked?.removeAttribute(mark);marked=next;marked?.setAttribute(mark,'');}
 }
 function schedule(){if(active&&!timer)timer=setTimeout(scan,125);}
 function apply(s){
   active=s.enabled;
   doc.documentElement.toggleAttribute(enabled,active);
   if(active){
     doc.documentElement.style.setProperty('--si-likes-accent',s.accent);
     obs.observe(doc.body||doc.documentElement,{childList:true,subtree:true});
     scan();
   }else{
     obs.disconnect();clearTimeout(timer);timer=0;
     doc.documentElement.style.removeProperty('--si-likes-accent');
     marked?.removeAttribute(mark);marked=null;
   }
 }
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)schedule();});
 Immortal.subscribe(apply);Immortal.read().then(apply).catch(()=>{});
})();
