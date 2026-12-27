// 分享版從引擎讀圖示與貼紙。舊版的貼紙編號和特效清單由旅程決定。
const fs=require('fs'),path=require('path');
const read=file=>fs.readFileSync(file,'utf8'),nil=()=>'';

function sharedRules(own){
  const eng=file=>read(path.join(__dirname,'../src',file));
  const stickers=[...eng('art.js').matchAll(/^'([^']+)':/gm)].map(m=>m[1]),extra={};
  new Function('STK','O','O2','N','INKC','at2','face','pin','svg',own('stickers.js'))(extra,'','','','',nil,nil,nil,nil);
  return {
    stickers:[...stickers,...Object.keys(extra)],
    icons:new Function(eng('icons.js')+';return ICONS')(),
    rides:['plane','car','taxi','bus','train','tram','ferry','bike','walk','sailboat'],
    fx:['petal','pink','leaf','glint','bit','star','firework','lantern','mote','bubble','snow']
  };
}

function legacyRules(root){
  // 舊專案把對照表寫在 normalize.js。只取字串陣列，不執行另一份建置程式。
  const code=read(path.join(root,'normalize.js'));
  function table(name){
    const m=code.match(new RegExp('\\b'+name+'\\s*=\\s*(\\[[^\\]]*\\])'));
    if(!m)throw Error('舊版 normalize.js 找不到 '+name+' 對照表');
    return JSON.parse(m[1].replace(/'([^']*)'/g,(_,s)=>JSON.stringify(s)));
  }
  return {stickers:table('STICKER'),fx:table('FX'),
    rides:fs.existsSync(path.join(root,'src/parts.js'))?null:table('RIDES')};
}

function readInput(root){
  const legacy=!fs.existsSync(path.join(root,'data.js'))&&fs.existsSync(path.join(root,'src/data.js'));
  const src=file=>path.join(root,legacy?'src':'',file),own=file=>fs.existsSync(src(file))?read(src(file)):'';
  const data=require(src('data.js')),meta=JSON.parse(read(path.join(root,'meta.json')));
  return {legacy,data,meta,src,own,rules:legacy?legacyRules(root):sharedRules(own)};
}

function makeAlbum(D,need){
  const T=D.trip;
  const A=T.album||{},N=D.days.length,AS=A.size||[1000,Math.max(700,Math.ceil(N/2)*300+140)],kind=A.kind||(!A.pins&&!A.art&&N<3?'book':'map'),one=new Set(D.days.map(x=>x.city)).size===1;
  need(['map','picture','book'].includes(kind),'trip.album.kind 要寫 map、picture 或 book');need(kind!=='picture'||A.art,'trip.album.kind 是 picture 時，art 要指定一張大圖');
  const label=(x,d)=>x.area||(D.days.filter(y=>y.city===x.city).length<2?x.city:[...x.stops.filter(s=>s.spot).map(s=>s.n),x.title].find(n=>n.length<=6)||`第 ${d+1} 天`);
  D.days.forEach((x,d)=>need(!x.area||x.area.length<=6,`第 ${d+1} 天的 area 最多 6 個字`));
  const album={kind,title:A.title||{map:one?`${D.days[0].city}散步地圖`:'旅行地圖',picture:'旅途的一張畫',book:'旅行集章本'}[kind],size:AS,art:kind==='book'?null:A.art||null,pins:A.pins||D.days.map((x,d)=>{const r=d>>1,right=(d+r)%2;return [Math.round(AS[0]*(right?.74:.26)+(d%3-1)*30),Math.round(90+(AS[1]-215)*(N>1?d/(N-1):.5)),label(x,d)]})};
  need(album.pins.length===N,`trip.album.pins 有 ${album.pins.length} 個，要 ${N} 個（一天一個）`);need(kind!=='map'||!A.pins===!A.size,'trip.album 的 pins 和 size 要一起寫');
  album.pins.forEach(([x,y,n],i)=>{need(n&&x>=80&&y>=70&&x<=AS[0]-80&&y<=AS[1]-110,`trip.album 第 ${i+1} 個點太靠邊，或沒寫名稱`);album.pins.forEach(([a,b],j)=>need(j<=i||Math.hypot(a-x,b-y)>=150,`trip.album 第 ${i+1} 和第 ${j+1} 個點太近，至少隔 150`))});
  return album;
}

function sceneLayers(input,need){
  const {legacy,data,meta,src,own}=input;
  const code=read(src('scenes.js')),character=legacy?'':own('character.js');
  const pos=(f,s=1,dx=0,dy=0)=>({f,s,dx,dy});
  const args=['at','L','R','wheel','im','box','u','M'],values=[pos,pos,pos,nil,nil,nil,nil,meta];
  if(!legacy){
    const names=[...character.matchAll(/^const (\w+)=/gm)].map(m=>m[1]);
    args.push('strip','puppet','motion',...names);
    values.push(nil,nil,()=>nil,...names.map(()=>nil));
  }
  const made=legacy?'MADE':'typeof MADE==="undefined"?{}:MADE';
  const [SC,MADE]=new Function(...args,code+';return [SC,'+made+']')(...values);
  need(SC.length===data.days.length+1,`scenes.js 有 ${SC.length} 景，要 ${data.days.length+1} 景（封面＋每天）`);
  const album=legacy?undefined:makeAlbum(data,need),art=album?.art,names=new Set;
  if(art){
    need(meta[art],`trip.album.art 的圖層 ${art} 不在 meta.json`);
    names.add(art);
  }
  const layers=SC.map((s,i)=>{
    need(s.layers.includes('#'),`第 ${i} 景少了大數字 '#'`);
    const list=s.layers.filter(l=>l!=='#'&&!MADE[l[0]]).map(l=>l[0]);
    for(const n of list){
      need(meta[n],`第 ${i} 景的圖層 ${n} 不在 meta.json`);
      names.add(n);
    }
    return legacy?list:s.thumb||list;
  });
  // 角色與動態組件還會用到場景清單沒列出的零件，例如 'cab'+i。
  for(const m of (code+character).matchAll(/'(\w+)'(\s*\+)?/g))
    for(const n in meta)if(m[2]?n.startsWith(m[1])&&/^\d+$/.test(n.slice(m[1].length)):n===m[1])names.add(n);
  if(!legacy)for(const n of [...names])if(meta['o_'+n])names.add('o_'+n);
  return {album,layers:{names:[...names].sort(),[legacy?'scene':'thumb']:layers}};
}

module.exports={readInput,sceneLayers};
