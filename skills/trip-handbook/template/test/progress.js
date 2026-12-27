// 由 test/join.py 傳入兩份合成手冊。用可控制的時鐘比對實際內嵌程式，不等真實的 700 ms。
const assert=require('node:assert/strict'),vm=require('node:vm'),{readFileSync}=require('node:fs');
function script(path){
 const html=readFileSync(path,'utf8'),[data,app]=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 assert.ok(app.includes('let fMode='));
 return new vm.Script(data+'\n'+app.slice(0,app.indexOf('let fMode=')));
}
function open(src,raw){
 const log=[],timers=new Map(),awards=[];
 let now=0,id=0;
 const node={getContext(){},addEventListener(){},querySelector(){return null},remove(){},
  classList:{toggle:(name,on)=>log.push([name,on])},setAttribute:(key,v)=>log.push([key,v]),
  closest:()=>node,getBoundingClientRect:()=>({}),style:{setProperty(){}},
  insertAdjacentHTML:(where,html)=>log.push(html),set outerHTML(html){log.push(html)}};
 const strip={children:[node,node,node]},sheet={querySelector:()=>node};
 const nodes={'#pager':{...node,children:[sheet,sheet,sheet]},'#strip .hs':strip,
  '#album':node,'#app':{insertAdjacentHTML(where,html){awards.push(now);log.push(html)}}};
 const context=vm.createContext({node,log,Image:class{},Blob,atob,innerWidth:412,innerHeight:800,
  URL:{createObjectURL:()=>'blob:sky'},
  document:{...node,head:{append(){}},createElement:()=>node,querySelector:s=>nodes[s]||node},
  localStorage:{getItem:()=>raw,setItem(k,v){raw=v;log.push([k,v])}},addEventListener(){},
  setTimeout(f,ms){timers.set(++id,{f,at:now+ms});return id},clearTimeout:k=>timers.delete(k)});
 src.runInContext(context);
 const run=code=>vm.runInContext(code,context);
 run('TH=PAL[0];confetti=()=>{};rebuild=i=>log.push([i,albumHTML()]);buildStrip()');
 log.push(strip.innerHTML,run('albumHTML()'),run('stopHTML(0,0)'),run('pieceHTML(0)'));
 return {log,awards,raw:()=>raw,click:key=>run('toggleStop("'+key+'",node)'),
  advance(ms){
   const until=now+ms;
   for(;;){
    const next=[...timers].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];
    if(!next)break;
    const [key,t]=next;timers.delete(key);now=t.at;t.f();
   }
   now=until;
  }};
}
function normal(src){
 const b=open(src);
 for(const key of ['0_0','0_0','0_0','0_1','0_1','0_1','1_1','1_0']){
  b.click(key);b.advance(700);
 }
 assert.deepEqual(b.awards,[2800,4200,5600]);
 const reopened=open(src,b.raw());
 assert.match(reopened.log[0],/class="fin"/);
 assert.match(reopened.log[2],/aria-checked="true"/);
 // 不同 VM 的 Array 原型不同，只比較畫面、事件順序和實際寫入的字串。
 return structuredClone([...b.log,...reopened.log]);
}
function fast(src,redo){
 const b=open(src);
 b.click('0_0');b.click('0_1');b.advance(100);b.click('0_1');b.advance(100);
 if(redo)b.click('0_1');
 b.advance(700);
 return b.awards;
}
const [old,book]=process.argv.slice(2).map(script);
const baseline=normal(old);
console.log('舊版事件',baseline.length,'取消',fast(old,false),'重勾',fast(old,true));
const actual=normal(book);
assert.equal(actual.length,baseline.length);
actual.forEach((event,i)=>assert.deepEqual(event,baseline[i],'事件 '+i));
const cancel=fast(book,false),redo=fast(book,true);
console.log('候選版事件差異 0，取消',cancel,'重勾',redo);
assert.deepEqual(cancel,[]);
assert.deepEqual(redo,[900]);
const b=open(book);
b.click('0_0');b.click('0_1');b.advance(100);
b.click('1_0');b.click('1_1');b.advance(599);b.click('0_0');b.advance(101);
assert.deepEqual(b.awards,[800],'第 1 天在 699 ms 取消，不影響第 2 天');
