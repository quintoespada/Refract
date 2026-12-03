(() => {
'use strict';
const H=ImmortalHome, html=document.documentElement;
const doc=document, frameSelector='iframe[src*="/n/embeds/home-sdui"]';
const rails='.l-sidebar-right,.l-sidebar';
const structural='.sidebarModule,.artistToolsModule,.artistTools,.artistToolsContainer,.sidebarContent__module,.userSidebar__railOnly';
const selector='.mixedModularHome__item,.discoverModule,.mixedSelectionModule';
let opts={},theme=false,initial=false,timer=0,root=null,scope=null,outer=null,shell=null,rail=null,hero=null,frame=null;
let marked=new Set();
const watch=new MutationObserver(()=>schedule());
function setFlag(el,name,value=''){if(el&&el.getAttribute(name)!==value)el.setAttribute(name,value);}
function setHidden(el,hide){if(el.hasAttribute('data-si13-hidden')!==hide)el.toggleAttribute('data-si13-hidden',hide);}
function classify(el,k,next){
 if(!el||!k||next.has(el))return;
 next.add(el);setFlag(el,'data-si13-block',k);setHidden(el,opts[k]===false);
}
function nativeHeading(el){
 const h=el.querySelector('.sidebarHeader__title,.mixedSelectionModule__titleText,[role="heading"],h1,h2,h3,h4');
 return h?.textContent||'';
}
function clear(){
 if(!scope&&!hero)return;
 html.removeAttribute('data-si13-home');
 outer?.removeAttribute('data-si13-page');
 scope?.removeAttribute('data-si13-body');
 shell?.removeAttribute('data-si13-shell');
 shell?.removeAttribute('data-si13-no-rail');
 rail?.removeAttribute('data-si13-rail');
 for(const x of marked){x.removeAttribute('data-si13-block');x.removeAttribute('data-si13-hidden');}
 marked.clear();hero?.si13DisposeMenu?.();hero?.remove();hero=null;scope=outer=shell=rail=frame=null;
}
const shortcuts=[
 ['recommendations','Рекомендации','#si13-discover','M4 12h4l3-7 4 14 3-7h2'],
 ['history','История','/you/history','M12 7v5l3 2m-9 4a8 8 0 1 0-1-10m-2-4v5h5'],
 ['likes','Лайки','/you/likes','M12 20 4.5 13a4.5 4.5 0 0 1 6.4-6.4L12 8l1.1-1.4a4.5 4.5 0 0 1 6.4 6.4Z'],
 ['library','Коллекция','/you/library','M5 6v12m4-12v12m4-12v12m4-11 3 10']
];
function makeHero(){
 const el=doc.createElement('section');el.id='si13-home-hero';el.setAttribute('aria-label','Refract Home');
 el.innerHTML='<div class="si13-hero-copy"><span class="si13-kicker"><i aria-hidden="true"></i> REFRACT &nbsp;/&nbsp; HOME</span><h1>Твоя музыка</h1><p>Здесь начинается прослушивание.</p></div><div class="si13-orbits" aria-hidden="true"></div><nav class="si13-shortcuts" aria-label="Быстрые переходы">'+shortcuts.map(([k,label,href,path])=>'<a data-si13-go="'+k+'" href="'+href+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label+'<span aria-hidden="true">↗</span></a>').join('')+'</nav><details class="si13-controls"><summary>Настроить главную</summary><div class="si13-controlbox"><strong>Показывать на главной</strong>'+Object.entries(H.names).filter(([k])=>k!=='artistTools').map(([k,v])=>'<label><input type="checkbox" value="'+k+'"><span>'+v+'</span></label>').join('')+'<p role="status"></p></div></details>';
 el.querySelector('[data-si13-go="recommendations"]').addEventListener('click',ev=>{
    if(ev.button||ev.ctrlKey||ev.altKey||ev.metaKey||ev.shiftKey)return;
    const n=scope?.querySelector('[data-si13-block="recommendations"]:not([data-si13-hidden])')||frame||shell;
    if(!n)return;ev.preventDefault();
    try{
      const inside=frame?.contentDocument?.querySelector('[data-si13-shelf="recommendations"]:not([data-si13-hidden])');
      if(n===frame&&inside){window.scrollBy({top:frame.getBoundingClientRect().top+inside.getBoundingClientRect().top-65,behavior:'instant'});return;}
    }catch{}
    n.scrollIntoView({block:'start',behavior:'instant'});
 });
 const details=el.querySelector('.si13-controls');
 const anchor=details.querySelector('summary');
 const panel=details.querySelector('.si13-controlbox');
 if(typeof panel.showPopover==='function'){
   panel.setAttribute('popover','auto');
   const lifecycle=new AbortController();
   const signal=lifecycle.signal;
   let positionListeners=null;
   function place(){
     if(!details.open)return;
     const a=anchor.getBoundingClientRect(), vp=window.visualViewport;
     const left=(vp?.offsetLeft||0)+8, top=(vp?.offsetTop||0)+8;
     const right=left+(vp?.width||doc.documentElement.clientWidth)-16;
     const bottom=top+(vp?.height||doc.documentElement.clientHeight)-16;
     if(a.bottom<top||a.top>bottom){details.open=false;return;}
     const w=Math.min(panel.offsetWidth,right-left);
     const down=bottom-a.bottom-8, up=a.top-top-8;
     const above=panel.scrollHeight>down&&up>down;
     const max=Math.max(60,above?up:down);
     panel.style.setProperty('--si13-menu-max',max+'px');
     const x=matchMedia('(max-width: 780px)').matches?a.left:a.right-w;
     const y=above?a.top-8-panel.offsetHeight:a.bottom+8;
     panel.style.setProperty('--si13-menu-x',Math.max(left,Math.min(x,right-w))+'px');
     panel.style.setProperty('--si13-menu-y',Math.max(top,Math.min(y,bottom-panel.offsetHeight))+'px');
   }
   function close(){
     positionListeners?.abort();positionListeners=null;
     if(panel.matches(':popover-open'))panel.hidePopover();
   }
   details.addEventListener('toggle',()=>{
     if(!details.open||!el.isConnected){close();return;}
     if(!panel.matches(':popover-open'))panel.showPopover();
     if(!positionListeners){
       positionListeners=new AbortController();
       const config={passive:true,signal:positionListeners.signal};
       window.addEventListener('scroll',place,config);
       window.addEventListener('resize',place,config);
       window.visualViewport?.addEventListener('resize',place,config);
     }
     place();
   },{signal});
   panel.addEventListener('toggle',()=>{
     if(!panel.matches(':popover-open')&&details.open){details.open=false;close();}
   },{signal});
   el.si13DisposeMenu=()=>{lifecycle.abort();close();};
 }
 el.addEventListener('change',e=>{
    if(!e.target.matches('input[type="checkbox"]'))return;
    const box=e.target,k=box.value;box.disabled=true;
    H.set(k,box.checked).then(()=>{el.querySelector('[role="status"]').textContent='';},()=>{box.checked=opts[k]!==false;el.querySelector('[role="status"]').textContent='Не удалось сохранить настройку.';}).finally(()=>box.disabled=false);
 });
 el.addEventListener('keydown',e=>{if(e.key==='Escape'){const d=el.querySelector('details');d.open=false;d.querySelector('summary').focus();}});
 return el;
}
function drawHero(){
 if(hero)for(const t of hero.querySelectorAll('input[type="checkbox"]'))t.checked=opts[t.value]!==false;
}
function scan(){
 clearTimeout(timer);timer=0;
 const onRoute=/^\/(?:discover(?:\/)?|home(?:\/)?)?$/.test(location.pathname);
 const isLibrary=/^\/you\/(?:library|likes|sets|playlists|albums|stations|history|following)(?:\/|$)/.test(location.pathname);
 html.toggleAttribute('data-rf-library',theme&&isLibrary);
 if(!theme||!onRoute){watch.disconnect();root=null;clear();return;}
 const app=doc.querySelector('#app');const content=app?.querySelector('#content')||app?.querySelector('.l-container.l-content')||app?.querySelector('.l-container');const target=content||app||doc.body;
 if(root!==target){watch.disconnect();root=target;if(root)watch.observe(root,{childList:true,subtree:true});}
 const layout=content?.querySelector('.l-fluid-fixed:has(> .l-main):has(> :is(.l-sidebar-right,.l-sidebar))');
 if(!layout){clear();return;}
 const f=layout.querySelector(frameSelector);
 const native=layout.querySelector('.mixedModularHome,.mixedModularHome__item,.homeSduiEmbed,.discoverModule,.modularHomeHeading__title');
 if(!f&&!native){clear();return;}
 if(scope!==content||shell!==layout||!hero?.isConnected){
   clear();scope=content;outer=content.closest('.l-container.l-content')||content;shell=layout;hero=makeHero();layout.before(hero);
 }
 const currentRail=layout.querySelector(':scope > :is(.l-sidebar-right,.l-sidebar)');
 if(rail!==currentRail)rail?.removeAttribute('data-si13-rail');
 rail=currentRail;frame=f;
 setFlag(html,'data-si13-home');setFlag(outer,'data-si13-page');setFlag(scope,'data-si13-body');setFlag(shell,'data-si13-shell');setFlag(rail,'data-si13-rail');
 shell.toggleAttribute('data-si13-no-rail',opts.rail===false);
 const next=new Set();
 for(const x of layout.querySelectorAll(selector)){
   if(x.parentElement?.closest(selector))continue;
   classify(x,H.kind(nativeHeading(x))||'recommendations',next);
 }
 if(rail){
   for(const x of rail.querySelectorAll(structural))classify(x,H.kind(nativeHeading(x))||(/artistTools/i.test(x.className)?'artistTools':''),next);
   for(const x of rail.querySelectorAll('.sidebarHeader__title,[role="heading"],h2,h3,h4,button[aria-expanded],summary')){
     const k=H.kind(x.getAttribute('aria-label')||x.textContent);
     if(!['artistTools','newTracks','suggestedArtists','likes','history'].includes(k))continue;
     const region=x.closest(structural)||x.closest('.sidebarHeader')?.parentElement||
     (k==='artistTools'?x.closest('article,section,details'):null);
     if(region!==rail&&region!==layout)classify(region,k,next);
   }
   for(const f of rail.querySelectorAll('iframe[src*="artist-tools" i],iframe[title*="artist tools" i]'))classify(f.closest('.sidebarModule')||f.parentElement,'artistTools',next);
   for(const el of rail.querySelectorAll('[class*="artistTool"], [data-testid*="artist-tools"]')){
     const unit=el.closest('.sidebarModule,.artistToolsModule,.artistToolsContainer')||el;
     if(unit!==rail)classify(unit,'artistTools',next);
   }
 }
 for(const x of marked)if(!next.has(x)){x.removeAttribute('data-si13-block');x.removeAttribute('data-si13-hidden');}
 marked=next;drawHero();
}
function schedule(){if(!timer)timer=setTimeout(scan,145);}
window.navigation?.addEventListener('navigatesuccess',schedule);
window.addEventListener('popstate',schedule);
doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)schedule();});
const anchorScope=new MutationObserver(()=>{if(theme&&(!root?.isConnected||!shell?.isConnected))schedule();});
if(doc.body)anchorScope.observe(doc.body,{childList:true});
Immortal.subscribe(s=>{if(!initial||theme!==s.enabled){theme=s.enabled;initial=true;scan();}});
H.subscribe(o=>{opts=o;if(theme)schedule();});
Promise.all([Immortal.read(),H.read()]).then(([s,o])=>{opts=o;theme=s.enabled;initial=true;scan();}).catch(()=>{});
})();
