// 翻頁、鏡頭和粒子共用同一個時鐘。旅程只提供場景、姿勢與演出。
const thm=(e,p)=>['--main','--deep','--pop'].forEach((k,i)=>e.style.setProperty(k,p[i]));
let TH;
/* 循環動作由播放時鐘逐格推，不交給瀏覽器自己跑。
   手機圖層記憶體放不下時，會動的圖只要缺一塊，瀏覽器就每 4 格只畫 1 格，而且不會自己好。 */
const moves=(()=>{
 let list=[],wait=0;
 const still=new WeakMap();
 const all=el=>el.getAnimations({subtree:true});
 const looping=a=>a.effect.getTiming().iterations===Infinity;
 const key=a=>a.animationName+(a.effect.pseudoElement||'');
 const drop=el=>{list=list.filter(m=>!el.contains(m.a.effect.target))};
 function times(as){
  const m=new Map();
  for(const a of as){const e=a.effect.target;if(!m.has(e))m.set(e,{});m.get(e)[key(a)]=a.currentTime}
  return m;
 }
 // 清單沒有的進場動作是早就做完的，直接停在結尾，不要再彈一次。
 function resume(el,m){
  for(const a of all(el)){
   const t=m.get(a.effect.target)?.[key(a)];
   if(t!=null)a.currentTime=t;else if(!looping(a))a.finish();
  }
 }
 // 接手 roots 裡正在跑的循環動作。別頁的也留在清單，滑回來才接得上。
 function grab(roots){
  wait=0;list=list.filter(m=>m.a.playState==='paused'&&m.a.effect.target.isConnected);
  for(const root of roots)for(const a of all(root)){
   if(a.playState!=='running'||!looping(a))continue;
   const t=a.currentTime;a.pause();a.currentTime=t;list.push({a,root});
   // 動作取消後還去推，會變成疊在上面、永遠停住的分身。
   a.oncancel=()=>{list=list.filter(m=>m.a!==a)};
  }
 }
 function drive(dt,roots){
  if((wait+=dt)>.5)grab(roots);
  for(const m of list)if(roots.includes(m.root))m.a.currentTime+=dt*1000;
 }
 // 定格成靜態畫面，零件不再各佔一層。輪到那天再接著動。
 function freeze(s){
  if(still.has(s)||!s.firstChild)return;
  const own=all(s).filter(a=>a.animationName&&!a.effect.pseudoElement&&!a.effect.target.matches('.L'));
  const moving=new Set(own.filter(looping).map(a=>a.effect.target)),as=own.filter(a=>moving.has(a.effect.target));
  const at=times(as),css=new Map([...moving].map(e=>[e,e.getAttribute('style')]));
  for(const a of as)a.commitStyles();
  drop(s);for(const e of moving)e.style.animation='none';
  still.set(s,{at,css});
 }
 function thaw(s){
  const v=still.get(s);if(!v)return;still.delete(s);
  for(const [e,css] of v.css)css===null?e.removeAttribute('style'):e.setAttribute('style',css);
  resume(s,v.at);
 }
 const frozen=s=>still.has(s);
 function forget(s){still.delete(s);drop(s)}
 // 卡住的圖不會自己補，換一份新的才會。先把新的墊在底下畫好，之後再拿掉舊的：
 // 直接拆掉重掛，手機上那一層會空白一格，看起來像閃爍。
 // 墊著時幾乎全透明，不然半透明的光和影子會疊成兩倍。進場動作還沒落定就回傳 null，晚點再來。
 function copy(el,roots){
  const as=all(el);if(as.some(a=>a.playState==='running'&&!looping(a)))return null;
  const from=[el,...$$('*',el)],at=times(as),c=el.cloneNode(true);
  c.style.opacity='.01';el.before(c);
  const to=[c,...$$('*',c)];
  resume(c,new Map([...at].map(([e,t])=>[to[from.indexOf(e)],t])));
  grab(roots);return c;
 }
 return {grab,drive,freeze,thaw,frozen,forget,copy};
})();
const playback=(()=>{
 const pager=$('#pager'),page=i=>pager.children[i],strip=$('#strip .hs');
 const sizes=new Map(),mounted=new Map();
 let views=[],centers=[],width=1,left=0,cam=0,raf=0,lastT=0,settle=0,arrived=-1;
 let needsFit=true,flat=false,calm=0,spare=null,due=false;
 const roots=()=>[views[cur].p,$('#strip')];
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

 /* 場景要趕在看到之前放好，不然連續快滑會先看到一片素色，停下才冒出來。
    相鄰頁馬上放，其他頁閒著時一次放一頁，放了就留著。只有相鄰頁在橫滑時分層，
    其他頁併成一張平面圖，很省記憶體，快滑過去時也先有它可看。
    換圖不留舊網址，預解碼也不阻塞換頁或接管 WebP 備援。 */
 function load(i){
  const v=views[i];if(!v||mounted.has(i))return;
  const t=begin(),s=v.scene;
  s.innerHTML=sceneHTML(i);
  for(const img of $$('img[data-layer]',s)){
   img.src=DATA.img[img.dataset.layer];
   if(Math.abs(i-cur)===1&&img.decode){
    const start=begin();
    img.decode().then(()=>end('decode',start),()=>end('decode-cancel',start));
   }
  }
  v.layers=$$('.L',v.p).map(el=>({el,z:+el.dataset.z}));
  mounted.set(i,numText(i));
  if(i!==cur){v.p.classList.add('zz');fold(v,true);moves.freeze(v.scene)}
  end('mount',t);
 }
 // 有放新的一頁就回傳 true。封面的倒數過了一天要換。
 function loadNext(far){
  for(const [i,text] of mounted)if(i!==cur&&text!==numText(i)){
   const v=views[i];moves.forget(v.scene);v.scene.innerHTML='';v.layers=[];mounted.delete(i);
  }
  for(let d=1;d<=far;d++)for(const i of [cur+d,cur-d])if(views[i]&&!mounted.has(i)){load(i);return true}
  return false;
 }
 // 再下一天等這頁停到位、或手指又碰到螢幕才放。滑到一半就放，第一次經過那天會頓一下。
 function more(ms){if(due){due=false;setTimeout(()=>{if(tab==='trip')loadNext(1)},ms)}}
 function fold(v,again){
  const o=v.i-cur,f=o!==0&&(flat||Math.abs(o)>1);
  if(v.flat===f&&!again)return;
  v.flat=f;v.p.classList.toggle('flat',f);paint(v,Math.sign(o)*width);
 }
 function mount(){
  if(needsFit&&tab==='trip')fit();
  load(cur);load(cur-1);load(cur+1);views.forEach(v=>fold(v));moves.thaw(views[cur].scene);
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
  item.x=x;item.el.style.transform=item.flat?'translate('+x+'px)':'translate3d('+x+'px,0,0)';
 }
 function paint(v,dx){
  const f=!!v.flat;
  for(const l of v.layers){if(l.flat!==f){l.flat=f;l.x=null}move(l,dx*l.z)}
 }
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
 // 換到一半就被打斷：丟掉新的那份，舊的還在。
 function dropSpare(){
  if(!spare)return;
  const {v,el}=spare;spare=null;moves.forget(el);el.remove();v.layers=v.layers.filter(l=>l.el!==el);
 }
 /* 停下後分批做，擠在同一格會頓一下：其他天逐一定格，視差分層併起來，當天場景再逐層換新。
    一次一層，因為整景一起換時新舊兩份圖同時佔記憶體，又會卡住。都做完還閒著，就把剩下的天放好。 */
 // 場景以外也會缺圖，重掛又會閃。切換一個看不見的外框，瀏覽器就會原地重畫，畫好前舊的還在。
 // 前後天一併起來就先做，排在場景後面的話，手機上下方會空白快兩秒。場景的圖層不能這樣補，記憶體緊時整排會不見。
 // 只挑看得到的幾塊：下方內容有好幾個螢幕高，整條一起重畫會搶光記憶體，場景反而掉一格。
 const redraw=p=>{
  const sheet=$('.sheet',p),h=p.clientHeight;
  const blocks=[...sheet.children].flatMap(e=>e.matches('.line')?[...e.children]:[e]).filter(e=>{
   if(e.matches('.rail,.ride'))return false;
   const r=e.getBoundingClientRect();return r.bottom>0&&r.top<h;
  });
  for(const e of [$('.hero',p),...blocks,$('#strip'),$('#dock')])e.classList.toggle('redraw');
 };
 function rest(){
  clearTimeout(calm);dropSpare();
  const near=[...mounted.keys()].filter(i=>i!==cur&&!moves.frozen(views[i].scene));
  const next=()=>{
   if(tab!=='trip')return;
   if(loadNext(2)){calm=setTimeout(next,60);return}
   if(near.length){const i=near.shift();if(mounted.has(i))moves.freeze(views[i].scene);calm=setTimeout(next,50);return}
   flat=true;views.forEach(v=>fold(v));redraw(views[cur].p);
   const v=views[cur],layers=[...v.scene.children],on=()=>tab==='trip'&&flat&&v===views[cur];
   const ahead=()=>{if(on()&&loadNext(ND))calm=setTimeout(ahead,180)};
   const heal=()=>{
    if(!on())return;
    const l=layers.shift(),item=l&&v.layers.find(x=>x.el===l);
    if(!l){redraw(v.p);calm=setTimeout(ahead,180);return}
    if(!item){heal();return}
    const c=moves.copy(l,roots());
    if(!c){layers.push(l);calm=setTimeout(heal,34);return}
    spare={v,el:c};v.layers.push({el:c,z:item.z});
    calm=setTimeout(()=>{
     if(!on())return;
     spare=null;c.style.opacity='';moves.forget(l);l.remove();v.layers=v.layers.filter(x=>x!==item);
     calm=setTimeout(heal,34);
    },90);
   };
   calm=setTimeout(heal,50);
  };
  calm=setTimeout(next,160);
 }
 // 橫滑一開始就把分層還回去，視差和原本一樣。
 function wake(){
  clearTimeout(calm);dropSpare();if(!flat)return;
  flat=false;views.forEach(v=>fold(v));position(cur,true);
 }
 function loop(t){
  raf=0;if(document.hidden)return;
  const dt=Math.min(.05,(t-lastT)/1000||.016);lastT=t;
  const live=tab==='trip'&&fx.isConnected;
  if(live){
   const start=begin();moves.drive(dt,roots());camera(t);end('camera',start);
   const draw=begin();drawParticles(dt);end('particles',draw);
  }
  drawParty(dt);
  if(live||Q.length)raf=requestAnimationFrame(loop);
 }
 function run(){if(!raf){lastT=performance.now();raf=requestAnimationFrame(loop)}}

 function onX(){
  if(tab!=='trip')return;
  const t=begin(),before=cur;
  left=pager.scrollLeft;wake();
  const x=left/width,n=clamp(Math.round(x),0,ND);
  if(n!==cur){select(n);views.forEach(v=>fold(v));due=true}
  if(Math.abs(x-n)*width<=1)more(40);
  // 還沒輪到放就露出的，馬上補。
  load(Math.floor(x));load(Math.ceil(x));
  position(before,!raf||!fx.isConnected);
  clearTimeout(settle);settle=setTimeout(arrive,110);
  end('scroll',t);
 }
 function arrive(pop){
  clearTimeout(settle);settle=0;
  if(tab!=='trip')return;
  const t=begin(),v=views[cur],h=v.hero;
  if(arrived===cur&&!pop){mount();position(cur,true);rest();end('arrive',t);return}
  // 只有重播要強制分開移除和加回。先讀完尺寸，避免新掛的圖片也一起重排。
  if(h.classList.contains('go')){
   const start=begin();h.classList.remove('go','pop');void h.offsetWidth;end('restart',start);
  }
  const top=v.p.scrollTop;sheetChanged(cur);
  mount();position(cur,true);
  arrived=cur;resetParticles(cur);h.append(fx);onY(v,top);
  h.classList.add('go');if(pop)h.classList.add('pop');moves.grab(roots());rest();run();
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
   if(arrived!==cur&&!settle)arrive();else{mount();rest()}
   run();
  }else mount();
  void $('#'+tab).offsetWidth;theme(col);
 }
 pager.addEventListener('scroll',onX,{passive:true});
 let touch=null;
 pager.addEventListener('touchstart',e=>{touch=e.touches[0];more(0)},{passive:true});
 pager.addEventListener('touchmove',e=>{
  const x=Math.abs(e.touches[0].clientX-touch.clientX);
  if(x>4&&x>Math.abs(e.touches[0].clientY-touch.clientY))wake();
 },{passive:true});
 addEventListener('resize',()=>{
  sizes.clear();needsFit=true;if(tab!=='trip')return;
  fit();sheetChanged(cur);const top=page(cur).scrollTop;align();onY(views[cur],top);
  // 定格位置是照原本的畫面大小算的，轉向後重來。
  for(const i of mounted.keys())moves.thaw(views[i].scene);
  rest();
 });
 document.addEventListener('visibilitychange',()=>{
  run();
  if(!document.hidden&&tab==='trip'&&!dlg.open&&document.activeElement?.tagName!=='TEXTAREA'){
   buildStrip();select(cur);rebuild(cur);
  }
 });
 return {pager,page,run,size,start,pagesChanged,sheetChanged,stripChanged,mount,arrive,openDay,theme,tabChanged};
})();
