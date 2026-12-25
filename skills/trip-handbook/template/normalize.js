const fs=require('fs'),path=require('path'),src=f=>path.join(path.resolve(process.argv[2]||'.'),f),eng=f=>fs.readFileSync(path.join(__dirname,'src',f),'utf8'),own=f=>fs.existsSync(src(f))?fs.readFileSync(src(f),'utf8'):'';
const D=require(src('data.js')),meta=JSON.parse(fs.readFileSync(src('meta.json'),'utf8')),err=[];
const need=(ok,m)=>{if(!ok)err.push(m)};
const nil=()=>'',stickers=()=>{const k=[...eng('art.js').matchAll(/^'([^']+)':/gm)].map(m=>m[1]),STK={};new Function('STK','O','O2','N','INKC','at2','face','pin','svg',own('stickers.js'))(STK,'','','','',nil,nil,nil,nil);return [...k,...Object.keys(STK)]};
const STICKER=stickers(),ICONS=new Function(eng('icons.js')+';return ICONS')(),RIDES=['plane','car','taxi','bus','train','tram','ferry','bike','walk','sailboat'],FX=['petal','pink','leaf','glint','bit','star','firework','lantern','mote','bubble','snow'];
const T=D.trip,find=(list,key,v,where)=>{const i=list.findIndex(x=>x[key]===v);need(i>=0,`${where} 找不到「${v}」`);return i};
need(/^\d{4}-\d\d-\d\d$/.test(T.start),'trip.start 要寫成 2028-10-30');need(['amap','google'].includes(T.map),'trip.map 只能是 amap 或 google');need(Number.isFinite(T.tz),'trip.tz 要是數字');need(!T.taxi||T.taxi.hi&&T.taxi.lang,'trip.taxi 要有 hi 和 lang，不坐計程車就寫 null');
for(const k of ['flights','booking','todo','luggage','food','spots','costs'])need(Array.isArray(D[k]),`${k} 沒有內容也要寫 []`);if(err.length){console.error('資料有問題：\n- '+err.join('\n- '));process.exit(1)}
need(/^[a-z0-9.-]+$/.test(T.key),'trip.key 只用小寫英數、點和連字號');
need(!(T.hans!=null),'trip.hans 已經拿掉：去中國時 q 直接寫簡體地名');
T.hotels.forEach((h,i)=>{need(h.in>=0&&h.out>h.in&&h.out<D.days.length,`第 ${i+1} 間飯店的 in/out 不對`)});
const refs={},t0=[],cities=[],mins=(s,w)=>{const m=/^(\d\d):(\d\d)$/.exec(s||'');need(m,`${w} 的 at 要寫成 09:00`);return m?m[1]*60+ +m[2]:0};
const face=(x,w)=>{need(Array.isArray(x.colors)&&x.colors.length===3,`${w} 的 colors 要 3 色：主色、深色、按鈕色`);need(STICKER.includes(x.sticker),`${w} 的 sticker 沒有「${x.sticker}」`);need(RIDES.includes(x.ride),`${w} 的 ride 沒有「${x.ride}」`);need(FX.includes(x.fx),`${w} 的 fx 沒有「${x.fx}」`);for(const t of x.toss||[])need(STICKER.includes(t),`${w} 的 toss 沒有「${t}」`);return x};
const faces=[face(T.cover,'封面'),...D.days.map((x,d)=>face(x,`第 ${d+1} 天`))];
const days=D.days.map((x,d)=>{
  const w=`第 ${d+1} 天`;need(x.stops.length,`${w} 沒有站`);t0.push(x.stops.map((s,k)=>mins(s.at,`${w}第 ${k+1} 站`)));need(t0[d].every((v,k)=>!k||v>t0[d][k-1]),`${w} 的 at 沒有由早到晚`);
  cities.push(x.stops.map(s=>s.city||x.city));
  x.stops.forEach((s,k)=>{const at=`${w}「${s.n}」`,r={};need(ICONS[s.i],`${at} 的圖示 i 沒有「${s.i}」，可用的在 template/src/icons.js`);
    if(s.food)r.f=s.food.map(n=>find(D.food,'n',n,at));if(s.book)r.b=s.book.map(n=>find(D.booking,'id',n,at));if(s.spot)r.m=s.spot.map(n=>find(D.spots,'n',n,at));if(s.flight)r.p=find(D.flights,'id',s.flight,at);
    if(Object.keys(r).length)refs[d+'-'+k]=r});
  return [x.title,x.sub,,,,x.note,x.stops.map(s=>[s.t,s.n,s.d,s.i,s.q])]});
D.booking.forEach(b=>{need(/^\d{4}-\d\d-\d\d$/.test(b.t),`預約「${b.n}」的 t 要是日期`);need(b.d>=0&&b.d<days.length,`預約「${b.n}」的 d 超出天數`)});
need(new Set(D.booking.map(b=>b.id)).size===D.booking.length,'booking 的 id 重複');
D.costs.forEach(c=>need(c[0]>=0&&c[0]<days.length,`花費「${c[2]}」的天數不對`));
need(['flat','picture'].includes(T.look),'trip.look 要寫 flat（粗黑線 2D）或 picture（繪本）');
const im=()=>'',pos=(f,s=1,dx=0,dy=0)=>({f,s,dx,dy}),code=fs.readFileSync(src('scenes.js'),'utf8');const CH=[...own('character.js').matchAll(/^const (\w+)=/gm)].map(m=>m[1]);
const [SC,MADE]=new Function('at','L','R','wheel','im','box','u','M','strip','puppet','motion',...CH,code+';return [SC,typeof MADE==="undefined"?{}:MADE]')(pos,pos,pos,im,im,im,im,meta,nil,nil,()=>nil,...CH.map(()=>nil));
need(SC.length===days.length+1,`scenes.js 有 ${SC.length} 景，要 ${days.length+1} 景（封面＋每天）`);
const A=T.album||{},N=D.days.length,AS=A.size||[1000,Math.max(700,Math.ceil(N/2)*300+140)],kind=A.kind||(!A.pins&&!A.art&&N<3?'book':'map'),one=new Set(D.days.map(x=>x.city)).size===1;
need(['map','picture','book'].includes(kind),'trip.album.kind 要寫 map、picture 或 book');need(kind!=='picture'||A.art,'trip.album.kind 是 picture 時，art 要指定一張大圖');
const label=(x,d)=>x.area||(D.days.filter(y=>y.city===x.city).length<2?x.city:[...x.stops.filter(s=>s.spot).map(s=>s.n),x.title].find(n=>n.length<=6)||`第 ${d+1} 天`);
D.days.forEach((x,d)=>need(!x.area||x.area.length<=6,`第 ${d+1} 天的 area 最多 6 個字`));
const album={kind,title:A.title||{map:one?`${D.days[0].city}散步地圖`:'旅行地圖',picture:'旅途的一張畫',book:'旅行集章本'}[kind],size:AS,art:kind==='book'?null:A.art||null,pins:A.pins||D.days.map((x,d)=>{const r=d>>1,right=(d+r)%2;return [Math.round(AS[0]*(right?.74:.26)+(d%3-1)*30),Math.round(90+(AS[1]-215)*(N>1?d/(N-1):.5)),label(x,d)]})};
need(album.pins.length===N,`trip.album.pins 有 ${album.pins.length} 個，要 ${N} 個（一天一個）`);need(kind!=='map'||!A.pins===!A.size,'trip.album 的 pins 和 size 要一起寫');
album.pins.forEach(([x,y,n],i)=>{need(n&&x>=80&&y>=70&&x<=AS[0]-80&&y<=AS[1]-110,`trip.album 第 ${i+1} 個點太靠邊，或沒寫名稱`);album.pins.forEach(([a,b],j)=>need(j<=i||Math.hypot(a-x,b-y)>=150,`trip.album 第 ${i+1} 和第 ${j+1} 個點太近，至少隔 150`))});
const names=new Set;if(album.art){need(meta[album.art],`trip.album.art 的圖層 ${album.art} 不在 meta.json`);names.add(album.art)}
SC.forEach((s,i)=>{need(s.layers.includes('#'),`第 ${i} 景少了大數字 '#'`);s.layers.forEach(l=>{if(l==='#'||MADE[l[0]])return;need(meta[l[0]],`第 ${i} 景的圖層 ${l[0]} 不在 meta.json`);names.add(l[0])})});
for(const m of (code+own('character.js')).matchAll(/'(\w+)'(\s*\+)?/g))for(const n in meta)if(m[2]?n.startsWith(m[1])&&/^\d+$/.test(n.slice(m[1].length)):n===m[1])names.add(n);
for(const n of [...names])if(meta['o_'+n])names.add('o_'+n);
if(err.length){console.error('資料有 '+err.length+' 個問題：\n- '+err.join('\n- '));process.exit(1)}
const thumb=SC.map(s=>s.thumb||s.layers.filter(l=>l!=='#'&&!MADE[l[0]]).map(l=>l[0]));
process.stdout.write(JSON.stringify({names:[...names].sort(),thumb,data:{trip:T,album,days,flights:D.flights.map(f=>[f.d,f.from,f.fromName,f.to,f.toName,f.title,f.note]),luggage:D.luggage,
  source:{food:D.food,maps:D.spots.map(s=>[s.n,s.n,s.to,s.why,s.when,s.city]),booking:D.booking,todo:D.todo,costs:D.costs},
  cfg:{pal:faces.map(x=>x.colors),ride:faces.map(x=>x.ride),fx:faces.map(x=>x.fx),sticker:faces.map(x=>x.sticker),toss:faces.map(x=>x.toss||[x.sticker,x.sticker]),t0,refs,cities}}}));
