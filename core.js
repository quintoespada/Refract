(() => {
  'use strict';
  const defaults = Object.freeze({enabled:true, mode:'track', accent:'#b9ff70', blur:14, shade:55, opacity:80, saturation:105, lite:false, dock:'top-right', wallpaper:null});
  const fields = {blur:[0,30],shade:[0,95],opacity:[0,100],saturation:[0,160]};
  const maxBytes = 5 * 1024 * 1024;
  const imageMime = /^image\/(?:png|jpeg|gif|webp|avif|bmp)$/i;
  function normalize(v={}) {
    v=v||{};
    const o={...defaults};
    for (const k of ['enabled','lite']) if (typeof v[k]==='boolean') o[k]=v[k];
    if (['track','wall','none'].includes(v.mode)) o.mode=v.mode;
    if (['top-right','top-left','bottom-left','popup'].includes(v.dock)) o.dock=v.dock;
    if (typeof v.accent==='string' && /^#[\da-f]{6}$/i.test(v.accent)) o.accent=v.accent;
    for(const [k,[min,max]] of Object.entries(fields)) if(typeof v[k]==='number' && Number.isFinite(v[k])) o[k]=Math.round(Math.max(min,Math.min(max,v[k])));
    if(typeof v.wallpaper?.data==='string' && v.wallpaper.data.length<=Math.ceil(maxBytes/3)*4+64 && /^data:image\/(?:png|jpeg|gif|webp|avif|bmp);base64,/i.test(v.wallpaper.data)) 
      o.wallpaper={data:v.wallpaper.data,name:typeof v.wallpaper.name==='string'?v.wallpaper.name.slice(0,120):'Обои'};
    return o;
  }
  const key='immortal', wallKey='immortal-wallpaper';
  let queue=Promise.resolve(), initial, state=defaults;
  const subs=new Set();
  const snapshot=()=>({...state});
  function read(){
    initial??=chrome.storage.local.get([key,wallKey]).then(items=>{
      state=normalize({...items[key],wallpaper:items[wallKey]});
    }).catch(e=>{initial=undefined;throw e;});
    return initial.then(snapshot);
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local'||(!changes[key]&&!changes[wallKey]))return;
    state=normalize({
      ...(changes[key]?(changes[key].newValue||{}):state),
      wallpaper:changes[wallKey]?changes[wallKey].newValue:state.wallpaper
    });
    for(const fn of subs) fn(snapshot());
  });
  function subscribe(fn){subs.add(fn);return ()=>subs.delete(fn);}
  function save(patch) {
    const next=queue.then(async()=>{
      await read();
      const stored=(await chrome.storage.local.get(key))[key];
      const value=normalize({...stored,wallpaper:state.wallpaper,...patch});
      const {wallpaper,...prefs}=value, items={};
      if(Object.keys(patch).some(k=>k!=='wallpaper'))items[key]=prefs;
      if(Object.hasOwn(patch,'wallpaper'))items[wallKey]=wallpaper;
      if(Object.keys(items).length)await chrome.storage.local.set(items);
      state=normalize({...state,...(items[key]||{}),...(Object.hasOwn(items,wallKey)?{wallpaper}: {})});
      return snapshot();
    });
    queue=next.catch(()=>{});
    return next;
  }
  function artUrl(value) {
    if(!value || typeof value!=='string') return '';
    const m=value.trim().match(/^url\(\s*["']?(.*?)["']?\s*\)$/i);
    try{
      const u=new URL(m?m[1]:value.trim(), 'https://soundcloud.com');
      if(u.protocol!=='https:' || !/(^|\.)sndcdn\.com$/i.test(u.hostname) || !/\/artworks-/i.test(u.pathname)) return '';
      u.pathname=u.pathname.replace(/-(?:tiny|mini|small|badge|large|crop|t\d+x\d+)(?=\.[a-z0-9]+$)/i,'-t500x500');
      return u.href;
    }catch{return '';}
  }
  globalThis.Immortal={defaults,key,normalize,read,save,subscribe,artUrl,maxBytes,imageMime,fields};
})();
