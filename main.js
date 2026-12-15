'use strict';
const $ = (s,parent=document)=>parent.querySelector(s);
const $$ = (s,parent=document)=>[...parent.querySelectorAll(s)];
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const formatTime = n => [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
const bar=$('#topbar'), menu=$('.menu'), nav=$$('#routes a');
const sections=nav.map(link=>$(link.hash));
function toggleNav(open){
 bar.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',open);
 menu.setAttribute('aria-label',open?'收起导航':'展开导航');
}
menu.onclick=()=>toggleNav(!bar.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleNav(false)});
let updateTravel=()=>{};
const watchScroll=()=>{
 updateTravel();
 bar.classList.toggle('floating',scrollY>28);
 const atEnd=window.innerHeight+scrollY>=document.documentElement.scrollHeight-3;
 let current=sections.length-1;
 if(!atEnd)while(current>0&&sections[current].getBoundingClientRect().top>=innerHeight*.34)current--;
 nav.forEach((link,i)=>i===current?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
};
window.addEventListener('scroll',watchScroll,{passive:true});

const player=$('#player'), viewer=$('#viewer'), space=$('#space');
const movie=$('#movie'),photo=$('#photo');
let active=null,queue=[],position=0;
const model=$('#model'),heroPanel=$('.hero');
let orbit=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const playback=$('#playback'), statusMsg=$('#statusMsg'), retry=$('#retry'), direct=$('#direct');
let slowTimer=0,playAttempt=0;
function clearMessage(){
 clearTimeout(slowTimer);
 slowTimer=0;
 playback.hidden=true;
}
function message(text,action='重新加载'){
 clearTimeout(slowTimer);
 slowTimer=0;
 statusMsg.textContent=text;
 retry.textContent=action;
 playback.hidden=false;
}
function watchPlayback(){
 if(!player.open||slowTimer||!playback.hidden)return;
 slowTimer=setTimeout(()=>{
  slowTimer=0;
  if(player.open&&!movie.ended&&movie.readyState<3){
   const film=queue[position];
   if(film.alternate && movie.src!==new URL(film.alternate,document.baseURI).href)
    message('视频缓冲较慢，可切换线路继续播放。','切换线路');
   else message('视频缓冲较慢，可以重试或单独打开。');
  }
 },7000);
}
function tryPlay(){
 const attempt=++playAttempt;
 clearMessage();
 watchPlayback();
 const rejected=error=>{
  if(attempt!==playAttempt||!player.open||error.name==='AbortError')return;
  if(error.name==='NotAllowedError'){
   message('浏览器已暂停播放，请轻点播放按钮。','点击播放');
  }else if(!movie.error){
   message('浏览器暂时无法播放这段视频。');
  }
 };
 try{
  const promise=movie.play();
  if(promise&&typeof promise.catch==='function')promise.catch(rejected);
 }catch(error){rejected(error)}
}
function loadMovie(item,src=item.src){
 direct.href=src;
 const resume=item.alternate && src===item.alternate && Number.isFinite(movie.currentTime) ? movie.currentTime : 0;
 movie.src=src;
 movie.onloadedmetadata=resume>0 ? ()=>{movie.currentTime=resume} : null;
 tryPlay();
}
movie.addEventListener('playing',clearMessage);
movie.addEventListener('ended',clearMessage);
movie.addEventListener('waiting',watchPlayback);
movie.addEventListener('stalled',watchPlayback);
movie.addEventListener('error',()=>{
 if(!player.open||!movie.hasAttribute('src')||!movie.error)return;
 const item=queue[position];
 if(item.lite && movie.src!==new URL(item.lite,document.baseURI).href){
   loadMovie(item,item.lite);
   return;
 }
 if(item.alternate && movie.src!==new URL(item.alternate,document.baseURI).href){
   loadMovie(item,item.alternate);
   return;
 }
 message('视频暂时无法加载，请检查网络后重试。');
});
retry.onclick=()=>{
 if(retry.textContent==='切换线路')loadMovie(queue[position],queue[position].alternate);
 else if(movie.paused&&!movie.error)tryPlay();
 else loadMovie(queue[position],movie.src);
};

// Keep inline video controls usable in webviews without native modal dialogs.
function present(d){
 if(d.open)return;
 if(typeof d.showModal==='function'&&typeof d.close==='function'){
  d.showModal();
 }else{
  d.returnFocus=document.activeElement;
  d.classList.add('legacy');
  d.setAttribute('role','dialog');
  d.setAttribute('aria-modal','true');
  d.setAttribute('open','');
  d.open=true;
  $('.exit',d).focus();
 }
 active=d;
 document.body.classList.add('locked');
}
function dismiss(d){
 if(!d.classList.contains('legacy'))return d.close();
 d.open=false;
 d.removeAttribute('open');
 if(d.returnFocus)d.returnFocus.focus();
 d.dispatchEvent(new Event('close'));
}
for(const d of $$('dialog')){
 $('.exit',d).onclick=()=>dismiss(d);
 d.addEventListener('click',e=>{
   if(e.target!==d||d===space)return;
   const r=d.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss(d);
 });
 d.addEventListener('close',()=>{
   if(d.open)return;
   if(d===player){playAttempt++;clearMessage();movie.pause();movie.removeAttribute('src');movie.removeAttribute('poster');movie.load()}
   if(d===space){$('.intro').before(model);orbit.setExpanded(false);orbit.reset()}
   // The making-of player can open above the interactive 3D view.
   active=$('dialog[open]');
   document.body.classList.toggle('locked',!!active);
   if(d===player&&orbit)orbit.setPaused(paused);
   watchScroll();
 });
 for(const btn of $$('[data-step]',d))btn.onclick=()=>move(Number(btn.dataset.step));
}
function move(step){
 if(!active||active===space||queue.length<2)return;
 position=(position+step+queue.length)%queue.length;
 showContent(active);
}
function showContent(d){
 const item=queue[position];
 $('.under',d).hidden=queue.length<2;
 $('.counter',d).textContent=(position+1)+' / '+queue.length;
 if(d===player){
  $('#genre').textContent=item.category+'　·　'+formatTime(item.seconds);
  $('#filmTitle').textContent=item.title;
  $('#filmNote').textContent=item.note||'';
  $('#filmNote').hidden=!item.note;
  movie.classList.toggle('reel',item===highlights);
  choices.hidden=!item.edition;
  movie.classList.toggle('scope',!!item.edition);
  for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.id===item.id));
  movie.poster=item.poster;
  movie.setAttribute('aria-label',item.title);
  present(d);
  if(orbit)orbit.setPaused(true);
  loadMovie(item);
 }else{
  $('#caption').textContent=item.category+' · '+item.title;
  photo.alt=item.title;
  photo.src=item.src;
  present(d);
 }
}
function play(list,i,d){queue=list;position=i;showContent(d)}
$('#reel').onclick=()=>play([highlights],0,player);
const editions=['tianshu-build','tianshu-film','tianshu-full'].map(id=>films.find(f=>f.id===id));
const choices=$('#versions');
for(const item of editions){
 const b=document.createElement('button');
 b.dataset.id=item.id;
 b.textContent=item.edition;
 const length=document.createElement('span');
 length.textContent=formatTime(item.seconds);
 b.append(length);
 b.onclick=()=>{
  if(queue[position]===item)return;
  // Keep next/previous in the user's current category.
  const next=queue.indexOf(item);
  if(next!==-1)position=next;
  else{queue=queue.slice();queue[position]=item}
  showContent(player);
 };
 choices.append(b);
}
for(const button of $$('.making'))button.onclick=()=>play([editions[2]],0,player);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  toggleNav(false);
  if(active&&active.classList.contains('legacy'))dismiss(active);
  return;
 }
 if(!active||active===space||e.target===movie)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();move(e.key==='ArrowRight'?1:-1);
 }
});
let swipe;
photo.addEventListener('touchstart',e=>{swipe=e.touches.length===1?e.touches[0]:null},{passive:true});
photo.addEventListener('touchend',e=>{
 const t=e.changedTouches[0];
 if(!swipe||e.touches.length)return;
 const dx=t.clientX-swipe.clientX;
 if(Math.abs(dx)>55&&Math.abs(t.clientY-swipe.clientY)<Math.abs(dx)*.65)move(dx<0?1:-1);
 swipe=null;
},{passive:true});

// Keep adjacent photographs aligned at their native aspect ratios.
const compactGallery=matchMedia('(max-width:900px)');
function layoutPictures(){
 const gallery=$('#gallery'),tiles=$$('.tile',gallery),rows=document.createDocumentFragment();
 let row;
 for(let i=0;i<tiles.length;){
  const portrait=tiles[i].classList.contains('portrait');
  let end=i+1;
  while(end<tiles.length&&tiles[end].classList.contains('portrait')===portrait)end++;
  const limit=compactGallery.matches?2:portrait?4:3;
  while(i<end){
   const size=end-i===4&&limit===3?2:Math.min(end-i,limit);
   row=document.createElement('div');
   row.className='photo-row';
   row.append(...tiles.slice(i,i+size));
   rows.append(row);
   i+=size;
  }
 }
 gallery.textContent='';
 gallery.appendChild(rows);
}
function onMediaChange(query,handler){
 if(query.addEventListener)query.addEventListener('change',handler);
 else query.addListener(handler);
}
onMediaChange(compactGallery,layoutPictures);
function render(list,video){
 const grid=$(video?'#grid':'#gallery');
 grid.textContent='';
 list.forEach((item,i)=>{
  const b=document.createElement('button');
  b.className='tile';
  b.style.animationDelay=Math.min(i,5)*.045+'s';
  b.setAttribute('aria-label',(video?'播放':'放大')+item.title);
  b.setAttribute('aria-haspopup','dialog');
  const overlay=video?'<span class="screen">'+icon('play')+'</span><span class="runtime">'+formatTime(item.seconds)+'</span>':'<span class="picture">'+item.title+'</span>';
  b.innerHTML='<span class="frame"><img loading="lazy" decoding="async" alt="">'+overlay+'</span>';
  $('img',b).src=video?item.poster:'stills/thumb/'+item.id+'.webp';
  if(video){
   b.dataset.id=item.id;
   const title=document.createElement('b'),label=document.createElement('small');
   title.textContent=item.title;
   label.textContent=item.edition==='完整版'?'空间站 · 完整版':item.category;
   b.append(title,label);
  }else{
   b.style.setProperty('--ratio',item.ratio);
   b.classList.toggle('portrait',item.ratio<1);
   $('img',b).alt=item.title;
  }
  b.onclick=()=>play(list,i,video?player:viewer);
  grid.append(b);
 });
 if(!video)layoutPictures();
}
function filters(selector,data,groups){
 const holder=$(selector+' .filters'),video=selector==='#films';
 const select=group=>{
  for(const button of $$('button',holder))button.setAttribute('aria-pressed',button.dataset.group===group);
  const list=group==='精选'?data.slice(0,6):group==='全部'?data:data.filter(p=>p.category===group);
  if(video)$('#more').hidden=group!=='精选';

  render(list,video);
  watchScroll();
 };
 for(const name of groups){
  const b=document.createElement('button');
  b.textContent=name;
  b.dataset.group=name;
  b.onclick=()=>{
   select(name);
   if(video&&(name==='空间站'||location.hash==='#tianshu')&&location.protocol!=='file:'){
    try{history.replaceState(null,'',name==='空间站'?'#tianshu':'#films')}catch{}
   }
  };
  holder.append(b);
 }
 select(groups[0]);
 return select;
}
const chooseFilms=filters('#films',films,['精选','空间站','全部','文旅','剧情','纪实与栏目','练习']);
function stationRoute(){
 if(location.hash==='#tianshu'){
  chooseFilms('空间站');
  $('#tianshu').scrollIntoView({block:'start',behavior:'instant'});
 }
}
stationRoute();
window.addEventListener('hashchange',stationRoute);
filters('#photos',photos,['全部','天际','城市','香港','河曲','途中']);
$('#more').lastChild.textContent='查看全部 '+films.length+' 支视频';
$('#more').onclick=()=>{
 chooseFilms('全部');
 const start=$$('#grid .tile')[6];
 start.focus({preventScroll:true});
 start.scrollIntoView({block:'start'});
};

const copy=$('#copyEmail'),address=$('.email a');
let toast;
copy.onclick=async()=>{
 let ok=false;
 try{await navigator.clipboard.writeText(address.textContent);ok=true}
 catch{
  const r=document.createRange();
  r.selectNodeContents(address);
  const s=getSelection();
  s.removeAllRanges();s.addRange(r);
  try{ok=document.execCommand('copy')}catch{}
  if(ok)s.removeAllRanges();
 }
 $('#copied').textContent=ok?'邮箱已复制':'已选中邮箱，请手动复制';
 if(ok)copy.innerHTML=icon('check');
 clearTimeout(toast);
 toast=setTimeout(()=>{copy.innerHTML=icon('copy');$('#copied').textContent=''},2500);
};
const starfield=$('.stars');
function paintSky(){
 const ratio=Math.min(2,devicePixelRatio||1),w=starfield.clientWidth,h=starfield.clientHeight;
 starfield.width=ratio*w;starfield.height=ratio*h;
 const ctx=starfield.getContext('2d');
 if(!ctx)return;
 ctx.scale(ratio,ratio);
 let seed=326;
 const next=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<w*h/1300;i++){
  const x=next()*w,y=next()*h;
  const r=next()**4*.75+.24;
  ctx.fillStyle='rgba(211,228,255,'+(.18+next()*.63)+')';
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
 }
}
paintSky();
window.addEventListener('resize',()=>{paintSky();watchScroll();if(innerWidth>760)toggleNav(false)});
function motionState(){
 orbit.setPaused(paused||player.open);
 for(const b of $$('.motion')){
  b.title=paused?'继续旋转':'暂停旋转';
  b.setAttribute('aria-label',b.title);
  b.innerHTML=icon(paused?'play':'pause');
 }
}
function fallback(){
 heroPanel.classList.remove('model-pending');
 heroPanel.classList.add('fallback');
}
function activateModel(){
 orbit=window.createOrbit(model,{transparent:true,hero:true});
 motionState();
 for(const b of $$('.motion'))b.onclick=()=>{paused=!paused;motionState()};
 $('#view3d').onclick=()=>{
  present(space);space.append(model);orbit.setExpanded(true);
 };
 $('#reset').onclick=()=>orbit.reset();
 const c=$('canvas',model);
 c.addEventListener('webglcontextlost',()=>{
  if(space.open)dismiss(space);
  fallback();
 });
 c.addEventListener('webglcontextrestored',()=>heroPanel.classList.remove('fallback'));
 heroPanel.classList.remove('model-pending','fallback');
 if(window.ResizeObserver&&window.MutationObserver)bindTravel();
}

// Initialising the fly-through adds scroll height. Only insert it at the top,
// never underneath an open film or after a visitor has navigated elsewhere.
function prepareOrbit(){
 const loader=$('#orbit-loader');
 let pending=false,started=false;
 const afterClose=()=>requestAnimationFrame(onTop);
 function onTop(){
  if(started||document.hidden||active||scrollY>2)return;
  started=true;
  window.removeEventListener('scroll',onTop);
  document.removeEventListener('visibilitychange',onTop);
  document.removeEventListener('close',afterClose,true);
  try{activateModel()}
  catch(error){
   fallback();
   console.warn('三维视图不可用，已显示静态封面。',error);
  }
 }
 function schedule(){
  if(pending)return;
  if(typeof window.createOrbit!=='function'){fallback();return}
  pending=true;
  window.addEventListener('scroll',onTop,{passive:true});
  document.addEventListener('visibilitychange',onTop);
  document.addEventListener('close',afterClose,true);
  requestAnimationFrame(onTop);
 }
 if(typeof window.createOrbit==='function')schedule();
 else if(!loader||document.readyState==='complete')fallback();
 else{
  loader.addEventListener('load',schedule,{once:true});
  loader.addEventListener('error',fallback,{once:true});
  window.addEventListener('load',schedule,{once:true});
 }
}

// One native scroll range drives the camera, the sunrise and the film cover.
// At the end the overlaid frame matches the live first tile pixel for pixel.
function bindTravel(){
 const home=$('#home'), hero=$('.hero'),scene=$('.scene'),sky=$('.sky',scene);
 const intro=$('.intro'),dock=$('.dock'),sun=$('.sunlight'),cover=$('.arrival'),img=$('img',cover);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const largeEnough=matchMedia('(min-height: 550px) and (min-width: 310px)');
 const smooth=(a,b,p)=>{const f=Math.max(0,Math.min(1,(p-a)/(b-a)));return f*f*(3-2*f)};
 let last=-1,first,enabled=false;
 const filmsPanel=$('#films');
 const docked=.962;
 cover.onclick=()=>{if(first)first.closest('button').click()};
 function reset(){
  home.classList.remove('travel','arrived','in-flight','merging');
  for(const e of [scene,sky,starfield,intro,dock,sun,cover,img])e.removeAttribute('style');
  filmsPanel.style.removeProperty('--emerge');
  model.style.removeProperty('opacity');
  orbit.setFlight(0);last=-1;
 }
 function check(){
  const allow=!reduced.matches&&largeEnough.matches&&!hero.classList.contains('fallback')&&CSS.supports('height: 100dvh');
  if(allow===enabled)return;
  const before=$('#films').getBoundingClientRect().top;
  enabled=allow;
  if(enabled)home.classList.add('travel');else reset();
  if(before<innerHeight*.66){
   const delta=$('#films').getBoundingClientRect().top-before;
   if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:'instant'});
  }
  orbit.resize();
  updateTravel(true);
 }
 updateTravel=(force=false)=>{
  if(!enabled||space.open)return;
  const h=hero.offsetHeight,w=hero.offsetWidth;
  const range=home.offsetHeight-h;
  const p=Math.min(1,Math.max(0,-home.getBoundingClientRect().top/Math.max(1,range)));
  if(!force&&last===p)return;
  last=p;
  const target=$('#grid .frame');
  if(!target)return;
  if(first!==target){
    first=target;
    img.src=$('img',target).src;
  }
  const rect=p>.73&&p<docked?target.getBoundingClientRect():null;
  home.classList.toggle('in-flight',p>=.145);
  home.classList.toggle('arrived',p>=docked);
  home.classList.toggle('merging',p>.745&&p<docked);
  filmsPanel.style.setProperty('--emerge',String(smooth(.887,docked,p)));
  const introT=smooth(.005,.145,p);
  intro.style.opacity=String(1-introT);
  intro.style.transform='translate3d(0,'+(-introT*55)+'px,0)';
  dock.style.opacity=String(1-smooth(0,.075,p));
  dock.style.visibility=p>.075?'hidden':'';
  model.style.opacity=String(1-smooth(.58,.625,p));
  orbit.setFlight(Math.min(1,p/.63));
  const push=smooth(.05,.73,p),dawn=smooth(.43,.72,p);
  const portrait=w<=h&&w<=1100;
  const lift=portrait?-(6*push+3*dawn):10*push+4*dawn;
  sky.style.transform='translate3d('+(portrait?8*push:4*push)+'%,'+(-lift)+'%,0) scale('+(1+.48*push+.75*dawn)+')';
  starfield.style.transform='scale('+(1+.32*push)+')';
  starfield.style.opacity=String(1-smooth(.35,.59,p));
  sun.style.opacity=String(.75*smooth(.525,.65,p)*(1-smooth(.65,.74,p)));
  scene.style.opacity=String(1-smooth(.72,.767,p));
  scene.style.visibility=p>=.77?'hidden':'';
  const fit=smooth(.748,docked,p);
  img.style.transform='scale('+(1+.085*(1-smooth(.615,.84,p)))+')';
  const x=rect?rect.left*fit:0,y=rect?rect.top*fit:0;
  const width=rect?w+(rect.width-w)*fit:w,height=rect?h+(rect.height-h)*fit:h;
  cover.style.cssText='pointer-events:'+(p>.70&&p<docked?'auto':'none')+';opacity:'+smooth(.61,.72,p)+';transform:translate3d('+x+'px,'+y+'px,0);width:'+width+'px;height:'+height+'px;border-radius:'+(fit*(w<=580?11:14))+'px';
 };
 onMediaChange(reduced,()=>{paused=reduced.matches;motionState();check()});
 onMediaChange(largeEnough,check);
 new MutationObserver(check).observe(hero,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(()=>updateTravel(true)).observe(hero);
 new MutationObserver(()=>updateTravel(true)).observe($('#grid'),{childList:true});
 window.addEventListener('pageshow',()=>updateTravel(true));
 check();
}
prepareOrbit();
watchScroll();
