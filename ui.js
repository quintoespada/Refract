(() => {
'use strict';
const M=Immortal;
const icon='<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 18v-4m4 7V11m4 13V8m4 18V6m4 17V9m4 12V11m4 7v-4" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>';
const sliders=[['blur','Размытие',' px'],['shade','Затемнение','%'],['opacity','Прозрачность обоев','%'],['saturation','Насыщенность','%']];
const presets=['#b9ff70','#ff7950','#b5a0ff','#82d7ff','#ff88b0'];
function make(root,{popup=false}={}) {
 const doc=root.ownerDocument;
 const style=doc.createElement('link');style.rel='stylesheet';style.href=chrome.runtime.getURL('ui.css');
 const frame=doc.createElement('div');frame.className=popup?'si-ui popup':'si-ui';
 frame.innerHTML=(popup?'':'<button class="launcher" type="button" aria-label="Настройки Refract" title="Refract" aria-expanded="false">'+icon+'</button>')+
 '<section class="panel" aria-label="Настройки Refract" '+(popup?'':'hidden')+'><header class="mast"><span class="brand">'+icon+'</span><div><span class="eyebrow">SOUNDCLOUD / CUSTOM THEME</span><h1>Refract<span>.</span></h1></div>'+(popup?'':'<button class="close" aria-label="Закрыть настройки" type="button">×</button>')+'</header>'+
 '<label class="row toggle"><span><strong>Тема Refract</strong><small>Выключи, чтобы вернуть исходный сайт</small></span><input data-k="enabled" type="checkbox" role="switch"><i aria-hidden="true"></i></label>'+
 '<fieldset class="group"><legend>01 / ФОН</legend><div class="modes">'+[['track','Обложка'],['wall','Свои обои'],['none','Без обоев']].map(([v,t])=>'<label><input type="radio" name="si-mode" value="'+v+'"><span>'+t+'</span></label>').join('')+'</div><div class="filebox"><input type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif,image/bmp" id="si-file" class="sr"><label for="si-file" class="file-btn">＋ Изображение / GIF</label><button type="button" class="remove" hidden>Удалить</button></div><p class="filename"></p><div class="preview" aria-hidden="true" hidden></div><div class="sliders">'+sliders.map(([k,t])=>'<label><span>'+t+' <output></output></span><input type="range" data-k="'+k+'" min="'+M.fields[k][0]+'" max="'+M.fields[k][1]+'"></label>').join('')+'</div></fieldset>'+
 '<fieldset class="group"><legend>02 / АКЦЕНТ</legend><div class="swatches">'+presets.map(c=>'<button type="button" title="'+c+'" aria-label="Акцент '+c+'" data-color="'+c+'"></button>').join('')+'<label class="picker"><input type="color" data-k="accent" aria-label="Свой акцентный цвет"></label><output class="hex"></output></div></fieldset>'+
 '<label class="row toggle lite"><span><strong>Лёгкий режим</strong><small>Без размытия, анимаций и движения GIF</small></span><input data-k="lite" type="checkbox" role="switch"><i aria-hidden="true"></i></label>'+
 '<label class="row dock"><span><strong>Кнопка настроек</strong><small>Значок Chrome работает в любом положении</small></span><select data-k="dock"><option value="top-right">Справа сверху</option><option value="top-left">Слева сверху</option><option value="bottom-left">Слева снизу</option><option value="popup">Только значок Chrome</option></select></label>'+
 '<p class="status" role="status"></p><footer><span>REFRACT / v1.3</span><button type="button" class="reset">Сбросить стиль</button></footer></section>';
 if(!popup)root.append(style);root.append(frame);
 const panel=frame.querySelector('.panel'), open=frame.querySelector('.launcher'), close=frame.querySelector('.close'), status=frame.querySelector('.status'), file=frame.querySelector('#si-file'), remove=frame.querySelector('.remove'), preview=frame.querySelector('.preview');
 if(open) open.hidden=true;
 let saved=M.defaults, pending={}, timer=0, uploadSequence=0, previewData='';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const controls=[...frame.querySelectorAll('[data-k]')], modes=[...frame.querySelectorAll('[name=si-mode]')];
 const swatches=[...frame.querySelectorAll('[data-color]')];
 swatches.forEach(b=>b.style.setProperty('--swatch',b.dataset.color));
 function draw(){
   const s={...saved,...pending};frame.style.setProperty('--accent',s.accent);frame.dataset.dock=s.dock;
   for(const input of controls){
     const k=input.dataset.k;
     if(input.type==='checkbox') input.checked=s[k]; else input.value=k==='opacity'?100-s[k]:s[k];
     const item=sliders.find(a=>a[0]===k);
     if(item) input.previousElementSibling.querySelector('output').value=(k==='opacity'?100-s[k]:s[k])+item[2];
   }
   modes.forEach(r=>r.checked=r.value===s.mode);
   swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color.toLowerCase()===s.accent.toLowerCase())));
   frame.querySelector('.hex').value=s.accent.toUpperCase();
   frame.querySelector('.filename').textContent=s.wallpaper?.name || (s.mode==='track'?'Свои обои можно использовать как запасной фон.':'PNG, JPG, WebP, AVIF, BMP или GIF · до 5 МБ');
   remove.hidden=!s.wallpaper;
   const showPreview=!!s.wallpaper && !panel.hidden && !s.lite && !motion.matches && !doc.hidden && s.enabled;
   const data=showPreview?s.wallpaper.data:'';
   if(data!==previewData){previewData=data;preview.style.backgroundImage=data?'url("'+data+'")':'';}
   preview.hidden=!showPreview;
   if(open){
     open.hidden=!s.enabled||s.dock==='popup';
     if(open.hidden&&!panel.hidden){panel.hidden=true;open.setAttribute('aria-expanded','false');preview.hidden=true;preview.style.backgroundImage='';previewData='';}
   }
 }
 function tell(s,isError=false){status.textContent=s;status.classList.toggle('error',isError);}
 function flush(){
   clearTimeout(timer);
   if(!Object.keys(pending).length)return Promise.resolve();
   const patch=pending;pending={};
   return M.save(patch).then(s=>{saved=s;draw();},()=>{draw();tell('Не удалось сохранить настройки.',true);});
 }
 function change(patch,immediate=true){Object.assign(pending,patch);draw();clearTimeout(timer);if(immediate) return flush();timer=setTimeout(flush,130);}
 function show(showing){
   if(popup)return;
   panel.hidden=!showing;open.setAttribute('aria-expanded',String(showing));draw();
   if(showing)close.focus();else if(!open.hidden)open.focus();
 }
 open?.addEventListener('click',()=>show(panel.hidden));
 close?.addEventListener('click',()=>show(false));
 doc.addEventListener('pointerdown',e=>{if(!popup&&!panel.hidden&&!e.composedPath().includes(root.host??frame)) {panel.hidden=true;open.setAttribute('aria-expanded','false');draw();}});
 // Keep keys from leaking through to the site's playback shortcuts while editing.
 frame.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'&&!popup){e.preventDefault();show(false);}});
 frame.addEventListener('keyup',e=>e.stopPropagation());
 doc.addEventListener('visibilitychange',draw);motion.addEventListener('change',draw);
 for(const input of controls){
   const k=input.dataset.k;
   const get=()=>input.type==='checkbox'?input.checked:input.type==='range'?(k==='opacity'?100-Number(input.value):Number(input.value)):input.value;
   if(input.type==='range'||input.type==='color'){
     input.addEventListener('input',()=>change({[k]:get()},false));
     input.addEventListener('change',()=>change({[k]:get()}));
   } else input.addEventListener('change',()=>{change({[k]:get()});if(k==='enabled'&&!input.checked&&!popup)show(false);});
 }
 modes.forEach(r=>r.addEventListener('change',()=>{if(r.checked)change({mode:r.value});}));
 swatches.forEach(b=>b.addEventListener('click',()=>change({accent:b.dataset.color})));
 remove.addEventListener('click',async()=>{uploadSequence++;await change({wallpaper:null});tell('');});
 frame.querySelector('.reset').addEventListener('click',()=>{const {wallpaper,enabled,...rest}=M.defaults;change(rest);tell('Стиль сброшен. Файл обоев сохранён.');});
 file.addEventListener('change',async()=>{
   const f=file.files?.[0], seq=++uploadSequence;file.value='';
   if(!f)return;
   if(!M.imageMime.test(f.type))return tell('Неподдерживаемый формат изображения.',true);
   if(!f.size||f.size>M.maxBytes)return tell('Выбери непустой файл до 5 МБ.',true);
   tell('Проверяем изображение…');
   try{
     const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f);});
     const img=new Image();img.src=data;await img.decode();
     if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>20000000)throw Error('dimensions');
     if(seq!==uploadSequence)return;
     await change({wallpaper:{data,name:f.name},mode:'wall'});
     if((saved.wallpaper?.data===data) && seq===uploadSequence)tell('Обои сохранены на этом устройстве.');
   }catch{if(seq===uploadSequence)tell('Не удалось открыть файл. Максимум: 20 мегапикселей.',true);}
 });
 M.subscribe(s=>{saved=s;if(!saved.enabled&&!popup&&!panel.hidden)show(false);draw();});
 M.read().then(s=>{saved=s;draw();},()=>{draw();tell('Настройки недоступны.',true);});
 // The panel and popup use the same component without editing native SoundCloud controls.
}
globalThis.ImmortalUI={make};
})();
