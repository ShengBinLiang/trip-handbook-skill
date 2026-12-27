// node --test test/playback.test.js。用合成的捲動、時鐘與尺寸對照實際手冊程式，畫格時間另由 swipe.py 量。
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const source=name=>readFileSync(join(__dirname,'../src',name+'.js'),'utf8');

function book(days=5,example=false){
 const timers=new Map(),anims=[],events={},counts={width:0,style:0,query:0,transform:0};
 const properties={};
 let width=400,height=500,frame,serial=0,fx;
 const listen=(k,f)=>(events[k]??=[]).push(f),fire=k=>events[k].forEach(f=>f());
 const nodes={},pages=[],buttons=[];
 function element(name){
  const classes=new Set(),attrs={},parts={},listeners={};
  return {name,parts,attrs,dataset:{},children:[],scrollLeft:0,scrollTop:0,isConnected:true,
   classList:{add:(...a)=>a.forEach(k=>classes.add(k)),remove:(...a)=>a.forEach(k=>classes.delete(k)),
    contains:k=>classes.has(k),toggle:(k,on=!classes.has(k))=>on?classes.add(k):classes.delete(k)},
   style:{setProperty(k,v){properties[k]=(properties[k]||0)+1;this[k]=v},set transform(v){counts.transform++;this.value=v},get transform(){return this.value}},
   get clientWidth(){if(name==='#pager')counts.width++;return width},get clientHeight(){return height},
   offsetHeight:700,offsetWidth:46,offsetTop:200,offsetLeft:0,
   setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],
   getBoundingClientRect:()=>({top:10,left:20,width,height}),getContext:()=>ctx,
   addEventListener:(k,f)=>listeners[k]=f,scroll:()=>listeners.scroll(),
   scrollTo(o){this.target=o},animate(frames,options){anims.push({frames,...options});return {finished:Promise.resolve()}},
   getAnimations:()=>[],contains:()=>false,matches:()=>false,replaceWith(){},
   cloneNode(){return Object.assign(element(name),{dataset:{...this.dataset}})},
   before(o){const a=this.parent.children;a.splice(a.indexOf(this),0,o);o.parent=this.parent},
   remove(){const a=this.parent?.children;if(a){a.splice(a.indexOf(this),1);this.isConnected=false}},append(child){if(child===fx)fx.parentNode=this;else if(typeof child==='string')this.textContent+=child;else this.children.push(child)},
   get firstChild(){return this.children[0]},get childNodes(){return this.children},
   querySelector(s){return parts[s]??=element(s)},
   querySelectorAll(s){
    if(s==='.L'){counts.query++;return parts['.scene'].children}
    if(s==='img'||s.startsWith('img['))return parts.images||[];
    return [];
   },
   set innerHTML(html){
    if(name!=='.scene')return;
    this.children=Array.from(html.matchAll(/class="L" data-z="([^"]+)"/g),m=>Object.assign(element('L'),{dataset:{z:m[1]},parent:this}));
    parts.images=Array.from(html.matchAll(/<img [^>]*>/g),([tag])=>Object.assign(element('img'),{
     src:tag.match(/src="([^"]*)"/)?.[1],dataset:{layer:tag.match(/data-layer="([^"]*)"/)?.[1]},decode:()=>Promise.resolve()}));
   }};
 }
 const ctx={setTransform(){},clearRect(){},beginPath(){},arc(){},fill(){}};
 const get=s=>nodes[s]??=element(s),pager=get('#pager'),strip=get('#strip .hs');
 for(let i=0;i<=days;i++){
  const p=element('day'),b=element('button');p.dataset.i=b.dataset.page=String(i);b.offsetLeft=14+i*52;
  p.parts['.hero']=element('hero');p.parts['.scene']=element('.scene');p.parts['.cap']=element('cap');
  if(!i)p.querySelector=s=>s==='.line'?null:p.parts[s]??=element(s);
  pages.push(p);buttons.push(b);
 }
 pager.children=pages;strip.children=buttons;
 const doc={body:get('body'),head:element('head'),addEventListener:listen,
  querySelector:s=>s==='.hero'?pages[0].parts[s]:get(s),
  querySelectorAll:s=>({'.day':pages,'#strip button':buttons,'.th':['#strip','#dock','#toast','#dlg','#prep','#food','#book','#cash'].map(get)})[s]||[],
  createElement:s=>s==='canvas'?(fx=element('fx')):element(s)};
 const pal=pages.map((_,i)=>['#12345'+i,'#23456'+i,'#34567'+i]);
 const DATA={trip:{start:'2000-01-01',hero:'島',key:'synthetic',tz:8,hotels:[]},
  source:{food:[],maps:[],booking:[],todo:[],costs:[]},flights:[],luggage:[],
  days:pages.slice(1).map(()=>['島','塔',0,0,0,'風',[['早','船','','船']]]),
  cfg:{pal,refs:{},ride:[],fx:pages.map(()=>'mote')},meta:{sky:[0,0,1920,1080]},img:{sky:'data:image/png;base64,AA=='}};
 const context=vm.createContext({DATA,document:doc,navigator:{},performance:{now:()=>0},devicePixelRatio:3,
  localStorage:{getItem:()=>'{"hi":1}'},addEventListener:listen,IntersectionObserver:class{observe(){}},
  getComputedStyle(){counts.style++;return {height:height+'px',top:'-300px'}},
  requestAnimationFrame(f){frame=f;return 1},clearTimeout:id=>timers.delete(id),
  setTimeout(f,ms){timers.set(++serial,{f,ms});return serial},
  ic:()=>'',rider:()=>'',stk:()=>'',pieceHTML:()=>'',albumHTML:()=>'',BOOTPL:'',DISH:'',SPR:{}});
 const evaluate=code=>vm.runInContext(code,context);
 function tick(ms){
  const matches=[...timers].filter(([,t])=>t.ms===ms);
  assert.equal(matches.length,1);const [id,t]=matches[0];timers.delete(id);t.f();
 }
 // 五日示範只取合成場景的圖層順序與尺寸，圖片仍是記憶體內的空白測資。
 const demo=name=>readFileSync(join(__dirname,'../../../../examples/setouchi-closeup',name),'utf8');
 if(example)DATA.meta=JSON.parse(demo('meta.json'));
 const scenes=source('motion') + '\n' + (example?demo('character.js')+'\n'+demo('scenes.js'):[
  'const MADE={},SC=Array.from({length:ND+1},()=>({layers:[["sky",at(960),-.4],"#"]}));',
  'POSE.walk={sec:2.25,n:12,f:t=>({foot:legWalk(t,{A:25,S:[[-20,85],[38,87]],len:89,lift:15})})};'
 ].join('\n'));
 let code=source('app').replace('/*SCENES*/',()=>scenes).replace('/*ALBUM*/',()=>source('progress'));
 if(code.includes('/*PLAYBACK*/'))code=code.replace('/*PLAYBACK*/',()=>source('playback'));
 evaluate(code);tick(1050);frame(0);
 function check(i){
  assert.equal(buttons.findIndex(b=>b.attrs['aria-current']==='date'),i);
  assert.equal(fx.parentNode,pages[i].parts['.hero']);
  assert.equal(get('meta[name=theme-color]').content,pal[i][1]);
  pages.forEach((p,j)=>{
   assert.equal(p.classList.contains('near'),i===j);
   assert.equal(p.parts['.hero'].classList.contains('off'),i!==j);
   // 當頁和相鄰頁一定有圖。更遠的放好後會留著，但要併成平面圖，不然手機圖層記憶體放不下。
   const n=p.parts['.scene'].children.length;
   if(Math.abs(j-i)<=1)assert.equal(n,2);
   else{assert.ok(n===0||n===2);if(n)assert.ok(p.classList.contains('flat'))}
   if(i===j)assert.equal(p.classList.contains('flat'),false);
  });
 }
 return {pages,buttons,pager,anims,fx,counts,properties,evaluate,check,tick,fire,doc,frame:t=>frame(t),wait:()=>[...timers.values()].map(t=>t.ms).filter(ms=>ms<=180&&ms!==110).at(-1),
  resize(w,h){width=w;height=h;fire('resize');frame(100)},
  scroll(x,t=100){pager.scrollLeft=x*width;pager.scroll();frame(t)}};
}

test('連續換日、折返與停滑，日期先換，粒子等最後一次 110 ms 才換頁',()=>{
 const b=book();b.check(0);
 b.scroll(.49);assert.equal(b.buttons[0].attrs['aria-current'],'date');
 b.scroll(.5);assert.equal(b.buttons[1].attrs['aria-current'],'date');
 assert.equal(b.fx.parentNode,b.pages[0].parts['.hero']);
 b.scroll(.3);b.scroll(1);b.scroll(1.8);b.scroll(2);b.tick(110);b.check(2);
 assert.equal(b.pages[2].parts['.hero'].classList.contains('pop'),false);
 b.scroll(1);b.tick(110);b.check(1);
 b.evaluate('openDay(0)');assert.equal(b.pager.target.behavior,'smooth');assert.equal(b.pager.target.left,0);
});
test('跨頁圓形轉場和彈出時序，切換分頁後回到同一天',async()=>{
 const b=book();b.evaluate('openDay(4)');await Promise.resolve();
 assert.deepEqual(b.anims.map(a=>[a.duration,a.easing]),[[380,'cubic-bezier(.5,0,.6,1)'],[480,'cubic-bezier(.2,.8,.2,1)']]);
 b.check(4);assert.equal(b.pager.scrollLeft,1600);
 assert.ok(b.pages[4].parts['.hero'].classList.contains('pop'));
 b.evaluate("showTab('food')");assert.ok(b.pages[4].parts['.hero'].classList.contains('off'));
 b.evaluate("showTab('trip')");b.check(4);
 b.doc.hidden=true;b.fire('visibilitychange');b.doc.hidden=false;b.fire('visibilitychange');b.check(4);
});
test('旋轉重算頁寬、粒子畫布與軌道，保留動作週期、腳底及 px 精度',()=>{
 const b=book(1);b.scroll(1);b.tick(110);b.resize(360,420);b.check(1);
 assert.deepEqual([b.pager.scrollLeft,b.fx.width,b.fx.height],[360,720,840]);
 const p=b.pages[1];p.scrollTop=150;p.scroll();
 assert.equal(p.parts['.hero'].style['--q'],'0.500');assert.equal(p.parts['.rail'].style['--y'],(150+420*.56-222)+'px');
 assert.equal(b.evaluate('motion("walk")("foot")'),'animation:walk-foot 2.25s linear infinite');
 const frames=b.doc.head.firstChild.textContent.split('@keyframes walk-foot{')[1].split('}}')[0];
 const points=[...frames.matchAll(/translate\(0.0000px,([-\d.]+)px\) rotate\(([-\d.]+)deg\)/g)];
 assert.equal(points.length,13);
 for(const [,y,r] of points.slice(0,7)){
  const rad=r*Math.PI/180,sole=Math.max(-20*Math.sin(rad)+85*Math.cos(rad),38*Math.sin(rad)+87*Math.cos(rad));
  assert.ok(Math.abs(+y*1080/420+sole-89)<.01);
 }
});
test('四十格橫滑的鏡頭、前後景視差和標題位移',t=>{
 const b=book();for(const k in b.counts)b.counts[k]=0;
 for(let i=1;i<=40;i++){
  const x=i/40,time=i*16;b.scroll(x,time);
  const cur=Math.round(x),p=b.pages[cur],o=(cur-x)*400;
  assert.equal(p.parts['.cap'].style.transform,'translate3d('+(o*.45).toFixed(1)+'px,0,0)');
  for(const l of p.parts['.scene'].children)
   assert.equal(l.style.transform,'translate3d('+((o+Math.sin(time/2600)*60)*l.dataset.z).toFixed(1)+'px,0,0)');
 }
 t.diagnostic(JSON.stringify(b.counts));
});
test('未停滑就露出的場景須有圖，來回多次最多只有當頁與相鄰頁分層',()=>{
 const b=book(),layered=()=>b.pages.filter(p=>p.parts['.scene'].firstChild&&!p.classList.contains('flat'));
 for(const x of [1.2,2.2,3.8,4.4,3.1,1.8,.3]){
  b.scroll(x);
  assert.ok(layered().length<=3);
  for(const i of [Math.floor(x),Math.ceil(x)]){
   const s=b.pages[i].parts['.scene'];
   assert.equal(s.parts.images[0].src,'data:image/png;base64,AA==');
  }
 }
 b.scroll(0);b.tick(110);b.check(0);
});
test('五日示範來回十段，逐格比對可見圖層、標題與停滑時序',t=>{
 const b=book(5,true),layers=[],motions=[];
 let from=0,time=0;
 for(const k in b.properties)b.properties[k]=0;
 b.counts.transform=0;
 for(const to of [1,2,3,4,5,4,3,2,1,0]){
  if(from===layers.length){
   const html=b.evaluate('sceneHTML('+from+')');
   layers.push(b.pages[from].parts['.scene'].children.length);
   motions.push((html.match(/class="(?:sail|shim|swell|sway|breathe|row)"|animation:spin /g)||[]).length);
  }
  for(let j=1;j<=40;j++){
   const x=from+(to-from)*j/40,before=Math.round(from+(to-from)*(j-1)/40);
   b.scroll(x,time+=16);
   const cur=Math.round(x);
   assert.equal(b.buttons[cur].attrs['aria-current'],'date');
   assert.equal(b.fx.parentNode,b.pages[from].parts['.hero']);
   for(const i of new Set([Math.floor(x),Math.ceil(x)])){
    const p=b.pages[i].parts,dx=(i-x)*400;
    assert.equal(p['.cap'].style.transform,'translate3d('+(dx*.45).toFixed(1)+'px,0,0)');
    for(const layer of p['.scene'].children){
     const camera=i===cur?Math.sin(time/2600)*60:i===before?Math.sin((time-16)/2600)*60:0;
     assert.equal(layer.style.transform,'translate3d('+((dx+camera)*layer.dataset.z).toFixed(1)+'px,0,0)');
    }
   }
  }
  b.tick(110);
  assert.equal(b.fx.parentNode,b.pages[to].parts['.hero']);
  assert.equal(b.pages[to].parts['.hero'].classList.contains('off'),false);
  from=to;
 }
 t.diagnostic(JSON.stringify({layers,motions,transform:b.counts.transform,properties:b.properties}));
});
test('隱藏行程時改尺寸，回來保留捲動位置及軌道，維持動作取樣',()=>{
 const b=book();b.scroll(1);b.tick(110);
 const p=b.pages[1];p.scrollTop=150;p.scroll();
 b.evaluate("showTab('food')");b.resize(360,420);b.evaluate("showTab('trip')");b.frame(140);
 b.check(1);assert.deepEqual([p.scrollTop,b.pager.scrollLeft,b.fx.width,b.fx.height],[150,360,720,840]);
 assert.equal(p.parts['.rail'].style['--y'],(150+420*.56-222)+'px');
 assert.ok(b.doc.head.firstChild.textContent.includes('@keyframes walk-foot'));
});
test('停下後相鄰兩天併回平面，再橫滑立刻還原視差，當天始終分層',()=>{
 const b=book();b.scroll(2);b.tick(110);b.tick(160);
 const style=i=>b.pages[i].parts['.scene'].children[0].style.transform;
 const flat=i=>b.pages[i].classList.contains('flat');
 b.tick(60);b.tick(50);   // 再隔一天的也先放好
 assert.deepEqual([1,2,3].map(flat),[true,false,true]);
 assert.match(style(1),/^translate\(/);assert.match(style(3),/^translate\(/);assert.match(style(2),/^translate3d\(/);
 b.scroll(2.2);
 assert.deepEqual([0,1,2,3,4].map(flat),[true,false,false,false,true]);
 for(const i of [2,3])assert.match(style(i),/^translate3d\(/);
});
test('停到位就放再下一天，閒著時把每天都放好',()=>{
 const b=book(),has=i=>!!b.pages[i].parts['.scene'].firstChild;
 assert.deepEqual([0,1,2].map(has),[true,true,false]);
 b.scroll(.6);assert.equal(has(2),false);b.scroll(.998);b.tick(40);assert.ok(has(2));
 b.scroll(1);b.tick(110);b.tick(160);assert.ok(has(3));
 for(let i=0;i<20&&b.wait();i++)b.tick(b.wait());
 assert.ok(b.pages.every((_,j)=>has(j)));b.check(1);
});
test('換新圖層時，新的先墊好才拿掉舊的，被滑動打斷就留舊的',()=>{
 const b=book();b.scroll(2);b.tick(110);b.tick(160);b.tick(60);b.tick(50);
 const s=b.pages[2].parts['.scene'],old=[...s.children];
 b.tick(50);
 assert.equal(s.children.length,3);assert.equal(s.children[1],old[0]);assert.equal(s.children[0].style.opacity,'.01');
 b.scroll(2.1);
 assert.deepEqual(s.children,old);
 b.scroll(2);b.tick(110);b.tick(160);b.tick(50);b.tick(90);
 assert.equal(s.children.length,2);assert.notEqual(s.children[0],old[0]);
 assert.equal(s.children[0].style.opacity,'');assert.equal(s.children[1],old[1]);
 b.frame(200);assert.match(s.children[0].style.transform,/^translate3d\(/);
});
test('場景換完，下方行程與選單也重畫，沒停穩就不做',()=>{
 const b=book(),on=e=>e.classList.contains('redraw');
 b.scroll(2);b.tick(110);b.tick(160);b.tick(60);b.tick(50);
 assert.ok(!on(b.pages[2]));
 b.scroll(2.1);b.scroll(2);b.tick(110);b.tick(160);b.tick(50);
 for(let i=0;i<9&&!on(b.pages[2]);i++){b.tick(90);b.tick(34)}
 assert.ok(on(b.pages[2]));assert.ok(!on(b.pages[1]));
});
