(() => {
'use strict';
const html=document.documentElement, doc=document;
const menuSelector='.moreActions,.MuiPopover-paper:has([role="menu"]),.MuiMenu-paper';
const triggerSelector='.sc-button-more,.sc-button-moreactions,.playableTile__actionButton[aria-haspopup],button[aria-haspopup="menu"],button[aria-label="More" i],button[aria-label^="More actions" i],button[aria-label="More options" i],button[title="More" i],button[title="More actions" i]';
const player='.playControls,.playbackSoundBadge';
const nativeTip='.tooltip[role="tooltip"],.MuiTooltip-tooltip';
const allowedTipAnchor='.playControls :is(button,[role="button"],a[title],[title])';
const actionPattern=/^(?:unrepost|repost|share|copy link|add to (?:next up|playlist)|start (?:track |artist )?station|station|remove from playlist)$/i;
let theme=false, menuButton=null, menu=null, menuCard=null, menuTimer=0, menuObserver=null, menuWait=0;
let tipAnchor=null, tipSource=null, tipObserver=null, tipTimer=0, tipAuto=0, tip=null, savedTitle=null, pendingCaption='', draw=0;
const isVisible=e=>e.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
function unmenu(){
 menu?.removeAttribute('data-rf-context');menu?.style.removeProperty('--rf-menu-x');menu?.style.removeProperty('--rf-menu-y');
 menu?.style.removeProperty('--rf-menu-max-height');
 menu=null;menuCard?.removeAttribute('data-rf-open-menu-card');menuCard=null;
}
function bounds(){
 const vp=window.visualViewport, w=doc.documentElement.clientWidth,h=doc.documentElement.clientHeight;
 return {left:(vp?.offsetLeft||0)+8,top:(vp?.offsetTop||0)+8,right:Math.min(w,(vp?.offsetLeft||0)+(vp?.width||w))-8,bottom:Math.min(h,(vp?.offsetTop||0)+(vp?.height||h))-8};
}
function placeMenu(){
 if(!menu)return;
 if(!isVisible(menu)||!menuButton?.isConnected){unmenu();return;}
 const b=bounds(), r=menu.getBoundingClientRect();
 const bar=doc.querySelector('.playControls__bg');
 const y0=bar?.getBoundingClientRect().top;
 if(Number.isFinite(y0)&&y0>b.top+150&&y0<b.bottom&&isVisible(bar))b.bottom=y0-6;
 const oldX=parseFloat(menu.style.getPropertyValue('--rf-menu-x'))||0, oldY=parseFloat(menu.style.getPropertyValue('--rf-menu-y'))||0;
 const l=r.left-oldX,t=r.top-oldY,w=r.width,h=Math.min(r.height,b.bottom-b.top);
 const x=Math.max(b.left,Math.min(l,b.right-w))-l,y=Math.max(b.top,Math.min(t,b.bottom-h))-t;
 menu.style.setProperty('--rf-menu-x',x+'px');menu.style.setProperty('--rf-menu-y',y+'px');
 menu.style.setProperty('--rf-menu-max-height',Math.max(45,b.bottom-b.top)+'px');
}
function scanMenu(){
 if(!theme||!menuButton?.isConnected)return;
 const candidates=[...doc.querySelectorAll(menuSelector)].filter(e=>
  isVisible(e)&&!e.closest(player+',.header,.headerMenu')&&
  (e.matches('.moreActions')||[...e.querySelectorAll('[role=menuitem]')].some(n=>actionPattern.test((n.getAttribute('aria-label')||n.textContent).trim()))));
 const target=candidates.at(-1)||null;
 if(target!==menu){
  unmenu();menu=target;menu?.setAttribute('data-rf-context','');
  menuCard=menu?.closest('.playableTile,.libraryPlaylistTile,[data-refract-card]')||null;
  menuCard?.setAttribute('data-rf-open-menu-card','');
 }
 placeMenu();
}
function queueMenu(){if(!menuTimer)menuTimer=requestAnimationFrame(()=>{menuTimer=0;scanMenu();});}
function watchMenu(target){
 menuObserver?.disconnect();clearTimeout(menuWait);
 menuButton=target;
 if(!target){unmenu();return;}
 menuObserver=new MutationObserver(queueMenu);
 menuObserver.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden','hidden']});
 menuWait=setTimeout(()=>{menuObserver?.disconnect();if(!menu)menuButton=null;},900);
 queueMenu();
}
function hideTip(){
 tipSource?.removeAttribute('data-rf-tip-source');tipSource=null;
 if(tip)tip.hidden=true;
}
function endTip(){
 hideTip();
 if(savedTitle&&tipAnchor?.getAttribute('title')==='')tipAnchor.setAttribute('title',savedTitle);
 savedTitle=null;pendingCaption='';tipAnchor=null;tipObserver?.disconnect();tipObserver=null;
 clearTimeout(tipTimer);clearTimeout(tipAuto);tipAuto=0;
}
function placeTip(){
 if(!tipAnchor?.isConnected||(tipSource&&!tipSource.isConnected)||!tip||tip.hidden){hideTip();return;}
 const r=tipAnchor.getBoundingClientRect(),b=bounds(),w=tip.offsetWidth,h=tip.offsetHeight;
 tip.style.left=Math.max(b.left,Math.min(r.left+(r.width-w)/2,b.right-w))+'px';
 tip.style.top=Math.max(b.top,r.top-h-9)+'px';
}
function scanTip(){
 if(!theme||!tipAnchor?.isConnected){endTip();return;}
 const ids=[...(tipAnchor.getAttribute('aria-describedby')||'').split(/\s+/)].filter(Boolean);
 const authored=ids.map(id=>doc.getElementById(id)).find(e=>e?.matches(nativeTip)||e?.querySelector(nativeTip));
 const ar=tipAnchor.getBoundingClientRect();
 const list=[...doc.querySelectorAll(nativeTip)].filter(e=>{
  if(!isVisible(e)||!e.textContent.trim())return false;
  if(tipAnchor.contains(e))return true;
  const r=e.getBoundingClientRect();
  return Math.abs((r.left+r.right-ar.left-ar.right)/2)<Math.max(42,r.width/2)&&
    Math.min(Math.abs(r.top-ar.bottom),Math.abs(ar.top-r.bottom))<46;
 });
 const source=(authored?.matches(nativeTip)?authored:authored?.querySelector(nativeTip))||
  list.reverse().find(e=>e.matches('.tooltip.m-is-visible[role="tooltip"]'));
 if(!source||!isVisible(source)||(source.matches('.tooltip')&&!source.classList.contains('m-is-visible'))){
  if(tipSource)hideTip();
  if(tipAuto===0&&pendingCaption)showTip(pendingCaption,null);
  return;
 }
 const caption=source.textContent.trim();
 if(!caption){hideTip();return;}
 showTip(caption,source);
}
function showTip(caption,source){
 if(!tip){tip=doc.createElement('div');tip.id='rf-player-tip';tip.setAttribute('aria-hidden','true');html.append(tip);}
 if(tipSource!==source){hideTip();tipSource=source;tipSource?.setAttribute('data-rf-tip-source','');}
 if(!source&&!savedTitle&&tipAnchor.title){savedTitle=tipAnchor.title;tipAnchor.setAttribute('title','');}
 tip.textContent=caption;tip.hidden=false;placeTip();
}
function beginTip(target){
 if(!theme||target===tipAnchor)return;
 endTip();if(!target)return;tipAnchor=target;
 pendingCaption=(target.getAttribute('title')||(target.hasAttribute('aria-describedby')?target.getAttribute('aria-label'):'')||'').trim();
 tipAuto=setTimeout(()=>{tipAuto=0;if(target===tipAnchor)scanTip();},560);
 const update=()=>{clearTimeout(tipTimer);tipTimer=setTimeout(scanTip,45);};
 tipObserver=new MutationObserver(records=>{
  if(records.some(rec=>rec.target===tipAnchor||rec.target.closest?.(nativeTip)||
     [...rec.addedNodes,...rec.removedNodes].some(n=>n.nodeType===1&&(n.matches(nativeTip)||n.querySelector(nativeTip)))))update();
 });
 tipObserver.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-describedby']});
 scanTip();
}
doc.addEventListener('click',ev=>{
 if(!theme||!(ev.target instanceof Element))return;
 const target=ev.target.closest(triggerSelector);
 if(target&&!target.closest(player+',.header,.headerMenu')) watchMenu(target);
 else if(menu&&!menu.contains(ev.target))watchMenu(null);
 else if(menu&&menu.contains(ev.target))queueMenu();
},true);
doc.addEventListener('keydown',ev=>{
 if(!theme||!(ev.target instanceof Element))return;
 if(ev.key==='Escape'){endTip();if(menu) setTimeout(()=>{if(menu&&!isVisible(menu))watchMenu(null);},40);}
 if(['Enter',' ','ArrowDown'].includes(ev.key)){
  const target=ev.target.closest(triggerSelector);
  if(target&&!target.closest(player+',.header,.headerMenu'))watchMenu(target);
 }
},true);
doc.addEventListener('pointerover',ev=>{if(ev.pointerType!=='touch')beginTip(ev.target.closest?.(allowedTipAnchor)||null);},true);
doc.addEventListener('pointerout',ev=>{if(tipAnchor&&!tipAnchor.contains(ev.relatedTarget instanceof Node?ev.relatedTarget:null)&&!tipAnchor.matches(':focus-visible'))endTip();},true);
doc.addEventListener('focusin',ev=>{if(ev.target.matches?.(':focus-visible'))beginTip(ev.target.closest(allowedTipAnchor));},true);
doc.addEventListener('focusout',ev=>{if(tipAnchor===ev.target&&!tipAnchor.matches(':hover'))endTip();},true);
function reposition(){if((menu||tipAnchor)&&!draw)draw=requestAnimationFrame(()=>{draw=0;placeMenu();placeTip();});}
window.addEventListener('resize',reposition,{passive:true});
window.addEventListener('scroll',reposition,{passive:true});
window.visualViewport?.addEventListener('resize',reposition,{passive:true});
window.navigation?.addEventListener('navigatesuccess',()=>{endTip();watchMenu(null);});
function apply(s){
 theme=s?.enabled!==false;html.toggleAttribute('data-rf-overlays',theme);
 html.toggleAttribute('data-rf-overlays-lite',theme&&s?.lite===true);
 if(/^#[a-f0-9]{6}$/i.test(s?.accent||''))html.style.setProperty('--rf-overlay-accent',s.accent);
 else html.style.removeProperty('--rf-overlay-accent');
 if(!theme){endTip();watchMenu(null);}
}
chrome.storage.local.get('immortal').then(r=>apply(r.immortal)).catch(()=>{});
chrome.storage.onChanged.addListener((change,area)=>{if(area==='local'&&change.immortal)apply(change.immortal.newValue);});
})();
