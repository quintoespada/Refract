(() => {
'use strict';
const key='immortal-home-v1';
const names=Object.freeze({recommendations:'Рекомендации',history:'Недавно слушал',likes:'Лайки',albums:'Альбомы',reposts:'Репосты',artistTools:'Artist Tools',newTracks:'Новые треки в сайдбаре',suggestedArtists:'Рекомендации артистов в сайдбаре',rail:'Вся боковая панель'});
const values=o=>Object.fromEntries(Object.keys(names).map(k=>[k,o?.[k]!==false]));
let current=values(),pending=Promise.resolve(),initial;
const listeners=new Set();
const snapshot=()=>({...current});
const apply=o=>{current=values(o);for(const send of listeners)send(snapshot());};
function read(){
 initial??=chrome.storage.local.get(key).then(o=>{apply(o[key]);return snapshot();}).catch(e=>{initial=null;throw e;});
 return initial.then(snapshot);
}
function set(k,v){
 if(!Object.hasOwn(names,k))return Promise.resolve();
 const run=pending.then(async()=>{
  const latest=(await chrome.storage.local.get(key))[key];
  const next={...values(latest),[k]:!!v};
  await chrome.storage.local.set({[key]:next});apply(next);return next;
 });
 pending=run.catch(()=>{});return run;
}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[key])apply(changes[key].newValue);});
function kind(label){
 const t=(label||'').replace(/\s+/g,' ').trim().toLowerCase();
 if(/^(artist tools|инструменты артиста|інструменти артиста)\b/i.test(t))return 'artistTools';
 if(/^(?:new tracks|new releases|новые треки|нові треки)$/.test(t))return 'newTracks';
 if(/^(?:artists you should follow|suggested artists|who to follow|рекомендуемые артисты|артисти, за якими варто стежити)/.test(t))return 'suggestedArtists';
 if(/^(?:your likes|liked tracks|твои лайки|ваши лайки|ваші вподобання|твої вподобання|понравившиеся треки|улюблені треки)$/.test(t))return 'likes';
 if(/recently (?:played|listened)|listening history|pick up where|недавно прослуш|история прослуш|нещодавно прослух/.test(t))return 'history';
 if(/\balbums?\b|альбом/.test(t))return 'albums';
 if(/^reposts? (?:by|from)|^репост/.test(t))return 'reposts';
 if(/recommended|recommendation|for you|based on|liked by people|mixes for|discover|рекомендац|для тебя|для вас|для тебе/.test(t))return 'recommendations';
 return '';
}
globalThis.ImmortalHome={names,read,set,kind,subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn);}};
})();
