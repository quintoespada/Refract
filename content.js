(() => {
 'use strict';
 const M=Immortal, html=document.documentElement;
 const makeHost=(name)=>{const n=document.createElement('div');n.id=name;document.body.append(n);return n;};
 const bg=makeHost('si-immortal-bg'), ui=makeHost('si-immortal-ui');
 bg.setAttribute('aria-hidden','true');
 const visual=bg.attachShadow({mode:'open'}), sh=ui.attachShadow({mode:'open'});
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=chrome.runtime.getURL('ui.css');
 const planes=[document.createElement('div'),document.createElement('div')];
 planes.forEach(p=>p.className='si-plane');visual.append(sheet,...planes);
 ImmortalUI.make(sh);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let settings=M.defaults, now='', showing=-1, job=0, clearTimer=0, scanTimer=0, heartbeat=0, player=null, badArt='', lastArt='', wallData='', still='';
 let watchedBadge=null;
 const artObserver=new MutationObserver(delayScan);
 const playerSelector='.playControls, .playbackSoundBadge, [data-testid="play-controls"]';
 const observer=new MutationObserver(delayScan);
 function delayScan(){if(!scanTimer)scanTimer=setTimeout(scan,170);}
 function attachHosts(){
   if(!document.body) return;
   if(!bg.isConnected)document.body.append(bg);
   if(!ui.isConnected)document.body.append(ui);
 }
 function stopObserve(){
   observer.disconnect();artObserver.disconnect();player=null;watchedBadge=null;clearInterval(heartbeat);heartbeat=0;
   clearTimeout(scanTimer);scanTimer=0;
 }
 function scan(){
   scanTimer=0;
   if(!settings.enabled||settings.mode!=='track'||document.hidden)return;
   attachHosts();
   const next=document.querySelector(playerSelector);
   if(player!==next){
     observer.disconnect();player=next;
     if(player)observer.observe(player,{subtree:true,childList:true});
   }
   const badge=(player?.matches('.playbackSoundBadge')?player:player?.querySelector('.playbackSoundBadge'))??player;
   if(badge!==watchedBadge){
     artObserver.disconnect();watchedBadge=badge;
     if(badge?.matches('.playbackSoundBadge'))artObserver.observe(badge,{subtree:true,attributes:true,attributeFilter:['style','src','srcset','data-src','href','class']});
   }
   const imageEls=badge?.querySelectorAll('.playbackSoundBadge__avatar img,.playbackSoundBadge__avatar [style],.playbackSoundBadge__avatar[style],.playbackSoundBadge__artwork img, .sc-artwork, img')??[];
   const candidates=[];
   for(const e of imageEls){const raw=(e.style.backgroundImage||e.currentSrc||e.src||e.getAttribute('data-src')||getComputedStyle(e).backgroundImage);const u=M.artUrl(raw);if(u&&!candidates.includes(u))candidates.push(u);}
   const wanted=candidates[0]||'';
   if(wanted!==lastArt){lastArt=wanted;badArt='';}
   render();
 }
 function clear(){
   job++;now='';showing=-1;clearTimeout(clearTimer);
   for(const p of planes){p.classList.remove('on');p.style.backgroundImage='';}
 }
 function setImage(url, fallback=''){
   if(now===url) return;
   if(!url){clear();return;}
   now=url;const seq=++job,img=new Image();
   img.onload=()=>{
     if(seq!==job)return;
     const next=showing===0?1:0, prior=showing;
     clearTimeout(clearTimer);
     const plane=planes[next];
     plane.style.backgroundImage='url("'+url+'")';
     plane.classList.add('on');
     if(prior>=0){
       planes[prior].classList.remove('on');
       if(settings.lite||reduce.matches)planes[prior].style.backgroundImage='';
       else clearTimer=setTimeout(()=>{if(showing!==prior)planes[prior].style.backgroundImage='';},420);
     }
     showing=next;
   };
   img.onerror=()=>{
     if(seq!==job)return;
     if(url===lastArt)badArt=url;
     now='';
     if(fallback&&fallback!==url)setImage(fallback);else clear();
   };
   img.src=url;
 }
 function wall(){
   const data=settings.wallpaper?.data||'';
   if(!data){wallData='';still='';return '';}
   if(!(settings.lite||reduce.matches)||!/^data:image\/(?:gif|webp|png|avif);/i.test(data))return data;
   if(data!==wallData){
     wallData=data;still='';
     const im=new Image();
     im.onload=()=>{
       if(wallData!==data)return;
       try{const c=document.createElement('canvas'), ratio=Math.min(1,1200/Math.max(im.naturalHeight,im.naturalWidth));
         c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));
         c.getContext('2d').drawImage(im,0,0,c.width,c.height);still=c.toDataURL('image/webp',0.84);
       }catch{}
       render();
     };
     im.src=data;
   }
   return still;
 }
 function render(){
   if(!settings.enabled||settings.mode==='none'||document.hidden||!settings.opacity){if(now||showing>=0)clear();return;}
   const backup=wall(), cover=settings.mode==='track'&&lastArt&&lastArt!==badArt?lastArt:'';
   setImage(cover||backup,cover?backup:'');
 }
 function apply(s){
   const resume=!settings.enabled||settings.mode!=='track';
   settings=s;attachHosts();
   html.toggleAttribute('data-immortal',s.enabled);
   html.toggleAttribute('data-immortal-lite',s.lite&&s.enabled);
   bg.toggleAttribute('data-si-lite',s.lite);ui.toggleAttribute('data-si-lite',s.lite);
   if(!s.enabled){
     for(const k of ['--si-accent','--si-link','--si-accent-rgb','--si-accent-ink','--si-blur','--si-shade','--si-opacity','--si-saturation'])html.style.removeProperty(k);
     stopObserve();clear();return;
   }
   const channels=s.accent.slice(1).match(/../g).map(h=>parseInt(h,16));
   const luma=rgb=>rgb.map(v=>v/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
   const dark=luma([42,48,51]);
   let link=channels;
   for(let t=0;(luma(link)+.05)/(dark+.05)<4.5&&t<10;){
     t++;link=channels.map(c=>Math.round(c+(255-c)*t/10));
   }
   const light=luma(channels)>=.18;
   for(const [k,v] of Object.entries({accent:s.accent,'accent-rgb':channels.join(','),link:'rgb('+link.join(',')+')','accent-ink':light?'#111411':'#fff',blur:(s.lite?0:s.blur)+'px',shade:s.shade/100,opacity:s.opacity/100,saturation:s.saturation/100}))html.style.setProperty('--si-'+k,String(v));
   if(s.mode==='track'&&!document.hidden){
     if(resume||!heartbeat){scan();if(!heartbeat)heartbeat=setInterval(scan,2500);}else render();
   }else{stopObserve();render();}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopObserve();clear();}else apply(settings);});
 reduce.addEventListener('change',()=>{clear();render();});
 M.subscribe(apply);
 M.read().then(apply).catch(()=>{});
})();
