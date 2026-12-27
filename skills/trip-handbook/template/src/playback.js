// 翻頁、鏡頭和粒子共用同一個時鐘。旅程只提供場景、姿勢與演出。
const thm=(e,p)=>['--main','--deep','--pop'].forEach((k,i)=>e.style.setProperty(k,p[i]));
let TH;
const playback=(()=>{
 const pager=$('#pager'),page=i=>pager.children[i],strip=$('#strip .hs');
 const sizes=new Map(),mounted=new Set();
 let views=[],centers=[],width=1,left=0,cam=0,raf=0,lastT=0,settle=0,arrived=-1;
 let needsFit=true;
 // 量測時在載入前設 window.__tripMeasure=(區段,毫秒)=>{...}。一般播放不建立時間記錄。
 const begin=()=>globalThis.__tripMeasure?performance.now():null;
 const end=(name,t)=>{if(t!==null)globalThis.__tripMeasure?.(name,performance.now()-t)};

 function size(c){
  const cached=sizes.get(c);if(cached)return cached;
  const r=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;
  if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
  c.getContext('2d').setTransform(r,0,0,r,0,0);
  const box=[w,h];if(w&&h)sizes.set(c,box);return box;
 }
 function pagesChanged(){
  mounted.clear();needsFit=true;
  views=Array.from(pager.children,(p,i)=>{
   // 頁首的 --q 已預設為 0，首次橫滑不用讓場景子樹再繼承一次。
   const v={i,p,hero:$('.hero',p),q:'0.000',cap:{el:$('.cap',p)},scene:$('.scene',p),layers:[]};
   const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pre');io.unobserve(e.target)}}),{root:p,rootMargin:'0px 9999px -7% 9999px'});
   $$('.pre',p).forEach(e=>io.observe(e));
   p.addEventListener('scroll',()=>onY(v,p.scrollTop),{passive:true});
   return v;
  });
 }
 function stripChanged(){centers=[]}
 function readStrip(){
  const half=strip.clientWidth/2;
  centers=Array.from(strip.children,b=>b.offsetLeft-half+b.offsetWidth/2);
 }
 function fit(){
  const t=begin();
  width=pager.clientWidth||width;
  const height=parseFloat(getComputedStyle(views[0].hero).height);
  for(const v of views){
   v.max=-parseFloat(getComputedStyle(v.hero).top);v.height=v.p.clientHeight;v.track=null;
  }
  readStrip();needsFit=false;end('layout',t);
  const start=begin();fitMotion(height);end('motion',start);
 }
 function sheetChanged(i){
  const t=begin(),v=views[i],line=$('.line',v.p),rail=$('.rail',v.p);
  v.track=line?{rail,top:line.offsetTop+22,h:rail.offsetHeight,icon:$('i',rail)}:null;
  end('track',t);
 }
 function onY(v,top){
  const q=clamp(top/v.max,0,1).toFixed(3);
  if(v.q!==q){v.hero.style.setProperty('--q',q);v.q=q}
  const g=v.track;if(!g)return;
  const y=clamp(top+v.height*.56-g.top,0,g.h);
  if(g.y!==y){g.rail.style.setProperty('--y',y+'px');g.icon.classList.toggle('hid',y>=g.h);g.y=y}
 }

 // 只讓目前頁和相鄰頁持有圖層。換圖不留舊網址，預解碼也不阻塞換頁或接管 WebP 備援。
 function load(i){
  const v=views[i];if(!v||mounted.has(i))return;
  const t=begin(),s=v.scene;
  s.innerHTML=sceneHTML(i);
  for(const img of $$('img[data-layer]',s)){
   img.src=DATA.img[img.dataset.layer];
   if(i!==cur&&img.decode){
    const start=begin();
    img.decode().then(()=>end('decode',start),()=>end('decode-cancel',start));
   }
  }
  v.layers=$$('.L',v.p).map(el=>({el,z:+el.dataset.z}));
  mounted.add(i);end('mount',t);
 }
 function trim(){
  for(const i of mounted)if(Math.abs(i-cur)>1){
   const v=views[i];v.scene.innerHTML='';v.layers=[];mounted.delete(i);
  }
 }
 function mount(){
  if(needsFit&&tab==='trip')fit();
  trim();load(cur);load(cur-1);load(cur+1);
  for(const {p,hero,i} of views){
   p.classList.toggle('zz',i!==cur);hero.classList.toggle('off',i!==cur||tab!=='trip');
  }
 }
 function theme(p){
  const t=begin();TH=p;
  $$('.th').forEach(e=>thm(e,p));
  $('#back').style.setProperty('--bg',p[1]);$('#paper').style.setProperty('--bg',p[0]);
  $('meta[name=theme-color]').content=p[1];end('theme',t);
 }
 function select(n){
  if(!centers.length)readStrip();
  const before=cur,v=views[n],top=v.p.scrollTop;
  cur=n;if(tab==='trip')theme(PAL[cur]);
  if(before!==cur){
   strip.children[before].removeAttribute('aria-current');
   views[before].p.classList.remove('near');
  }
  strip.children[cur].setAttribute('aria-current','date');
  strip.scrollTo({left:centers[cur],behavior:'smooth'});
  onY(v,top);v.p.classList.add('near');
 }
 function move(item,px){
  const x=px.toFixed(1);if(x===item.x)return;
  item.x=x;item.el.style.transform='translate3d('+x+'px,0,0)';
 }
 function paint(v,dx){for(const l of v.layers)move(l,dx*l.z)}
 function position(from,withCamera){
  const x=left/width;
  // 整頁對齊時備好左右兩景，滑動中只更新露出的頁面。
  for(let i=Math.max(0,Math.ceil(x-1));i<=Math.min(ND,x+1);i++){
   const v=views[i],dx=(i-x)*width;
   // 橫滑時目前頁交給同一格的鏡頭寫一次，其他頁維持原本的視差。
   if(withCamera||i!==cur)paint(v,dx+(i===from?cam:0));
   move(v.cap,dx*.45);
  }
 }
 function camera(t){
  cam=Math.sin(t/2600)*60;
  paint(views[cur],(cur-left/width)*width+cam);
 }
 function loop(t){
  raf=0;if(document.hidden)return;
  const dt=Math.min(.05,(t-lastT)/1000||.016);lastT=t;
  const live=tab==='trip'&&fx.isConnected;
  if(live){
   const start=begin();camera(t);end('camera',start);
   const draw=begin();drawParticles(dt);end('particles',draw);
  }
  drawParty(dt);
  if(live||Q.length)raf=requestAnimationFrame(loop);
 }
 function run(){if(!raf){lastT=performance.now();raf=requestAnimationFrame(loop)}}

 function onX(){
  if(tab!=='trip')return;
  const t=begin(),before=cur;
  left=pager.scrollLeft;
  const x=left/width,n=clamp(Math.round(x),0,ND);
  if(n!==cur)select(n);
  // 連滑跨過原本的相鄰頁時，只補已經露出的場景。一般相鄰滑動不掛載。
  const a=Math.floor(x),b=Math.ceil(x);
  if(!mounted.has(a)||!mounted.has(b)){trim();load(a);load(b)}
  position(before,!raf||!fx.isConnected);
  clearTimeout(settle);settle=setTimeout(arrive,110);
  end('scroll',t);
 }
 function arrive(pop){
  clearTimeout(settle);settle=0;
  if(tab!=='trip')return;
  const t=begin(),v=views[cur],h=v.hero;
  if(arrived===cur&&!pop){mount();position(cur,true);end('arrive',t);return}
  // 只有重播要強制分開移除和加回。先讀完尺寸，避免新掛的圖片也一起重排。
  if(h.classList.contains('go')){
   const start=begin();h.classList.remove('go','pop');void h.offsetWidth;end('restart',start);
  }
  const top=v.p.scrollTop;sheetChanged(cur);
  mount();position(cur,true);
  arrived=cur;resetParticles(cur);h.append(fx);onY(v,top);
  h.classList.add('go');if(pop)h.classList.add('pop');run();
  end('arrive',t);
 }
 function align(){
  left=cur*width;pager.scrollLeft=left;position(cur,true);
 }
 function openDay(i,from){
  closeSheet();if(tab!=='trip')showTab('trip');
  if(i===cur){page(i).scrollTo({top:0,behavior:'smooth'});return}
  page(i).scrollTop=0;
  if(Math.abs(i-cur)===1){pager.scrollTo({left:i*width,behavior:'smooth'});return}
  const go=pop=>{
   select(i);pager.style.scrollSnapType='none';left=i*width;pager.scrollLeft=left;
   pager.style.scrollSnapType='';arrive(pop);
  };
  const app=$('#app').getBoundingClientRect(),r=(from||$('#strip')).getBoundingClientRect(),x=r.left+r.width/2-app.left,y=clamp(r.top+r.height/2,0,app.height),I=$('#iris');
  I.style.setProperty('--ic',PAL[i][0]);
  I.animate([{clipPath:`circle(0px at ${x}px ${y}px)`},{clipPath:`circle(${app.height*1.25}px at ${x}px ${y}px)`}],{duration:380,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'}).finished.then(()=>{go(true);I.animate([{clipPath:`circle(${app.height*1.25}px at 50% 0px)`},{clipPath:'circle(0px at 50% 0px)'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'})});
 }
 function start(initial){
  fit();select(initial);mount();align();
 }
 function tabChanged(col){
  if(tab==='trip'){
   // 隱藏時寬高會是零，延到行程重新可見才套用這次旋轉。
   const resized=needsFit;
   if(resized)fit();
   align();rebuild(cur);if(cur)rebuild(0);
   if(resized)onY(views[cur],page(cur).scrollTop);
   if(arrived!==cur&&!settle)arrive();else mount();
   run();
  }else mount();
  void $('#'+tab).offsetWidth;theme(col);
 }
 pager.addEventListener('scroll',onX,{passive:true});
 addEventListener('resize',()=>{
  sizes.clear();needsFit=true;if(tab!=='trip')return;
  fit();sheetChanged(cur);const top=page(cur).scrollTop;align();onY(views[cur],top);
 });
 document.addEventListener('visibilitychange',()=>{
  run();
  if(!document.hidden&&tab==='trip'&&!dlg.open&&document.activeElement?.tagName!=='TEXTAREA'){
   buildStrip();select(cur);rebuild(cur);
  }
 });
 return {pager,page,run,size,start,pagesChanged,sheetChanged,stripChanged,mount,arrive,openDay,theme,tabChanged};
})();
