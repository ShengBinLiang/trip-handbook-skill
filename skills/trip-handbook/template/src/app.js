'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const TRIP=DATA.trip,ND=DATA.days.length,D0=Date.parse(TRIP.start+'T00:00:00Z'),dt=d=>new Date(D0+d*864e5);
const wk=d=>'日一二三四五六'[dt(d).getUTCDay()],md=d=>`${dt(d).getUTCMonth()+1}/${dt(d).getUTCDate()}`,dstr=d=>`${md(d)}（${wk(d)}）`;
const zh=n=>{const c='零一二三四五六七八九';return n===2?'兩':n<10?c[n]:(n<20?'':c[n/10|0])+'十'+(n%10?c[n%10]:'')};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=(a,b)=>a+Math.random()*(b-a);

const KEY=TRIP.key;
let S={},canSave=true;
try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{canSave=false}
if(!S.k){for(const old of TRIP.carryFrom||[])try{const o=JSON.parse(localStorage.getItem(old)||'{}');for(const k of ['exp','rate','people','hi'])if(o[k]!=null&&S[k]==null)S[k]=o[k]}catch{}S.k=KEY}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{if(canSave)toast('這個瀏覽器不能存檔，關掉後會消失');canSave=false}}
const {food:FOOD,maps:MAPS,booking:BOOK,todo:TODO,costs:COSTS0}=DATA.source,DAYS=DATA.days,FL=DATA.flights,PACK=DATA.luggage,HOTELS=TRIP.hotels,CUR=TRIP.currency;
const COSTS=[...COSTS0,...DAYS.map((_,d)=>[d,'餐飲',`${md(d)} 餐費`,''])],hOf=d=>HOTELS.findIndex(h=>d>=h.in&&d<h.out);
const bDone=i=>!!S['book'+i],bKey=i=>BOOK[i].k||'b'+i,bLeft=i=>Math.round((Date.parse(BOOK[i].t)-Math.floor(nowMs()/864e5)*864e5)/864e5);

/*ART*/
const {pal:PAL,ride:RIDE,fx:FXKIND,sticker:STKI,t0:T0,refs:X,cities:CITY}=DATA.cfg;
const TAB={food:['#ffc62e','#5a1d0a','#cf3521'],book:['#a99cff','#211757','#cc2f69'],prep:['#4bd6ab','#053b31','#cf3f17'],cash:['#ff9cc2','#4f0f35','#7a3cff']};
const cityOf=(d,k)=>CITY[d][k];

const nowMs=()=>Date.now()+TRIP.tz*3600e3,today=()=>Math.floor((nowMs()-D0)/864e5),minute=()=>Math.floor(nowMs()/6e4)%1440;
const inTrip=()=>today()>=0&&today()<ND;
function curStop(d){if(today()!==d)return -1;const m=minute();let k=-1;T0[d].forEach((t,i)=>{if(t<=m)k=i});return k}

const M=DATA.meta;
const at=(f,s=1,dx=0,dy=0)=>({f,s,dx,dy}),L=(x,s=1,dy=0,top)=>({a:'left',x,s,dy,top}),R=(x,s=1,dy=0,top)=>({a:'right',x,s,dy,top});
const u=v=>`calc(${v.toFixed(1)}*var(--u))`;
function box(n,o){
 const [x0,y0,w,h]=M[n],s=o.s,top=o.top??1080-(1080-y0)*s+(o.dy||0);
 const X=o.a?`${o.a}:${u(o.x)}`:`left:calc(50% + ${((x0-o.f)*s+(o.dx||0)).toFixed(1)}*var(--u))`;
 return `${X};${o.a==='right'?'left:auto;':o.a?'right:auto;':''}top:${u(top)};width:${u(w*s)};height:${u(h*s)};right-:0`.replace(/;right-:0/,'');
}
const im=n=>`<img alt="" draggable="false" src="${DATA.img[n]}" style="width:100%;height:100%">`;
function wheel(o,W){
 const s=o.s,[x,y,d]=M[W.rim],cx=(x+d/2-o.f)*s+o.dx,cy=1080-(1080-y-d/2)*s+o.dy,D=d*s,r=W.r*s,w=W.w*s,h=W.h*s,Z='width:0;height:0;right:auto;bottom:auto';
 let c='';for(let i=0;i<W.n;i++){const a=i*2*Math.PI/W.n;c+=`<i class="cab" style="left:${u(Math.cos(a)*r-w/2)};top:${u(Math.sin(a)*r-h/2)};width:${u(w)};height:${u(h)};right:auto;bottom:auto">${im(W.cab(i))}</i>`}
 return `<i style="left:calc(50% + ${cx.toFixed(1)}*var(--u));top:${u(cy)};${Z}"><i class="spin" style="inset:auto;left:0;top:0;${Z}"><i style="left:${u(-D/2)};top:${u(-D/2)};width:${u(D)};height:${u(D)};right:auto;bottom:auto">${im(W.rim)}</i>${c}</i></i><i style="${box(W.sup,o)}">${im(W.sup)}</i>`;
}
/*SCENES*/
const numText=i=>i?String(dt(i-1).getUTCDate()):today()<0&&today()>-1000?String(-today()):inTrip()?String(today()+1):String(ND);
const digit=c=>{const t=x=>`<text x="${x}" y="${380+x}" textLength="265" lengthAdjust="spacingAndGlyphs">${c}</text>`;return `<svg class="dg${c==='1'?' one':''}" viewBox="0 0 265 470"><g class="ex">${[20,16,12,8,4].map(t).join('')}</g>${t(0)}</svg>`};
function sceneHTML(i){
 let k=0;const {layers,nx=0,rise=99}=SC[i];
 return layers.map((l,o)=>{
  if(l==='#'){const t=numText(i);return `<div class="L" data-z="-.2" style="--o:1"><div class="num${t.length>2?' sm':''}" style="left:${u(nx*2)}">${[...t].map(c=>`<span style="--i:${k++}">${digit(c)}</span>`).join('')}</div></div>`}
  const [n,p,z,cls='',vars='',inner]=l;
  const body=MADE[n]?MADE[n](p):`<i class="${cls}" style="${box(n,p)};${vars||''}">${inner?`<i class="${inner}">${im(n)}</i>`:im(n)}</i>`;
  return `<div class="L" data-z="${z}" style="--o:${Math.min(o,rise)}">${body}</div>`}).join('');
}

const fx=document.createElement('canvas');fx.className='fx';const fc=fx.getContext('2d');
const party=$('#party'),pc=party.getContext('2d');
let P=[],Q=[],fxk='petal',raf=0,lastT=0,emit=0;
const CONF=()=>[...PAL[cur],'#fff','#ffd43b'];
const SZ=new Map();
function size(c){const z=SZ.get(c);if(z)return z;const r=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}c.getContext('2d').setTransform(r,0,0,r,0,0);if(w)SZ.set(c,[w,h]);return[w,h]}
function boom(x,y,n=46,cols){cols=cols||['#ffd43b','#ff5b9d','#54e1ff','#fff','#ff8a50','#a99cff'];const c=cols[Math.random()*cols.length|0],c2=cols[Math.random()*cols.length|0];
 for(let i=0;i<n;i++){const a=i/n*6.283,v=rnd(70,190);P.push({k:'spark',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:85,l:rnd(.8,1.5),t:0,s:rnd(1.6,3),c:i%3?c:c2,dr:.965})}}
function spawn(k,x,y,b){
 const [W,H]=size(fx),r=rnd;
 if(k==='bubble')P.push({k,x:x??r(0,W),y:y??H*.9,vx:r(-9,9)*(b?6:1),vy:-r(36,95),g:-14,l:r(3,6),t:0,s:b?r(4,15):r(2,8),w:r(0,6)});
 if(k==='petal'||k==='leaf'||k==='pink')P.push({k:k==='pink'?'petal':k,x:x??r(-20,W),y:y??-12,vx:b?r(-130,130):r(6,34),vy:b?r(-170,-20):r(26,54),g:b?95:0,l:b?r(2,3.4):9,t:0,s:r(5,10),w:r(0,6),i:(k==='leaf'?'l':k==='pink'?'q':'p')+(Math.random()*3|0),c:(k==='leaf'?['#d9a520','#8cb83f','#e8862c','#f2c94c']:k==='pink'?['#ff9ec4','#ffc7dd','#ff7eb0']:['#ff7b6b','#ffd0c2','#ff9d5c','#ffe08a'])[Math.random()*3|0]});
 if(k==='glint')P.push({k:b?'spark':'glint',x:x??r(0,W),y:y??r(H*.56,H*.82),vx:b?r(-140,140):0,vy:b?r(-190,20):0,g:b?170:0,l:b?1.2:r(.6,1.5),t:0,s:b?r(2,4):r(5,17),c:b?['#fff','#bff3ff','#ffe58a'][Math.random()*3|0]:'#fff'});
 if(k==='star')b?boom(x,y,12,['#fff','#ffe58a','#c9c1ff']):P.push(Math.random()<.16?{k:'meteor',x:r(W*.3,W*1.1),y:r(-10,H*.2),vx:-r(230,360),vy:r(110,170),g:0,l:1.2,t:0,s:2}:{k:'twk',x:r(0,W),y:r(0,H*.5),vx:0,vy:0,g:0,l:r(1,2.6),t:0,s:r(1,2.6)});
 if(k==='lantern')P.push({k,x:x??r(W*.05,W*.95),y:y??H*.72,vx:r(-12,12),vy:-r(26,58),g:-3,l:r(5,8),t:0,s:r(6,13),w:r(0,6)});
 if(k==='bit')P.push({k,x:x??r(0,W),y:y??H*.86,vx:b?r(-150,150):r(-6,6),vy:b?r(-220,-40):-r(40,90),g:b?120:0,l:b?r(1,1.8):r(3,6),t:0,s:r(4,9),w:r(0,6),c:['#fff','#ffd43b','#7cf3ff','#ff8f6b'][Math.random()*4|0]});
 if(k==='mote')P.push({k,x:x??r(0,W),y:y??r(H*.1,H*.8),vx:b?r(-110,110):r(-7,7),vy:b?r(-120,60):r(-10,4),g:0,l:r(1.6,4),t:0,s:r(1.2,3.6)});
 if(k==='snow')P.push({k,x:x??r(-20,W),y:y??-8,vx:b?r(-110,110):r(-14,10),vy:b?r(-150,-20):r(28,60),g:b?90:0,l:b?r(1.6,2.6):9,t:0,s:r(1.6,4.6),c:'#fff'});
 if(k==='firework')b?boom(x,y,54):boom(r(W*.12,W*.88),r(H*.16,H*.42),r(26,44)|0);
}
const RATE={snow:.13,bit:.16,petal:.36,pink:.36,leaf:.34,bubble:.13,glint:.07,star:.16,lantern:.55,mote:.1,firework:1.15};
function dot(g,x,y,r){g.beginPath();g.arc(x,y,Math.max(.1,r),0,6.283);g.fill()}
function step(arr,g,dt){
 for(const p of arr){p.t+=dt;p.vy+=p.g*dt;if(p.dr){p.vx*=p.dr;p.vy*=p.dr}p.x+=p.vx*dt;p.y+=p.vy*dt;const q=p.t/p.l,a=clamp(Math.min(p.t*5,(1-q)*2.4),0,1);if(q>=1)continue;
  g.globalAlpha=a;g.fillStyle=p.c||'#fff';
  if(p.k==='bubble'){const x=p.x+Math.sin(p.t*3+p.w)*5;if(SPR.bubble){const z=p.s*2.5;g.drawImage(SPR.bubble,x-z/2,p.y-z/2,z,z);continue}g.lineWidth=1.4;g.strokeStyle='#e9ffff';g.beginPath();g.arc(x,p.y,p.s,0,6.283);g.stroke();dot(g,x-p.s*.34,p.y-p.s*.36,p.s*.2)}
  else if(p.k==='petal'||p.k==='leaf'){g.save();g.translate(p.x+Math.sin(p.t*2+p.w)*16,p.y);g.rotate(p.t*2+p.w);g.scale(1,.35+.65*Math.abs(Math.sin(p.t*2.6+p.w)));if(SPR[p.i]){const z=p.s*2.7;g.drawImage(SPR[p.i],-z/2,-z/2,z,z);g.restore();continue}g.beginPath();g.ellipse(0,0,p.s,p.s*(p.k==='leaf'?.5:.62),0,0,6.283);g.fill();g.restore()}
  else if(p.k==='glint'){g.fillRect(p.x-p.s/2,p.y,p.s,1.8)}
  else if(p.k==='meteor'){const e=g.createLinearGradient(p.x,p.y,p.x-p.vx*.28,p.y-p.vy*.28);e.addColorStop(0,'#fff');e.addColorStop(1,'#fff0');g.strokeStyle=e;g.lineWidth=2.4;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.28,p.y-p.vy*.28);g.stroke();dot(g,p.x,p.y,2)}
  else if(p.k==='twk'){const s=p.s*(1+Math.sin(p.t*7));if(SPR.star){const z=s*6;if(z>.5)g.drawImage(SPR.star,p.x-z/2,p.y-z/2,z,z);continue}dot(g,p.x,p.y,s*.7);g.fillRect(p.x-s*2,p.y-.4,s*4,.8);g.fillRect(p.x-.4,p.y-s*2,.8,s*4)}
  else if(p.k==='lantern'){const x=p.x+Math.sin(p.t+p.w)*9,s=p.s;if(SPR.lantern){const z=s*4;g.drawImage(SPR.lantern,x-z/2,p.y-z/2,z,z);continue}g.fillStyle='#ffb03b44';dot(g,x,p.y,s*2.3);g.fillStyle='#ff6a3a';g.beginPath();g.ellipse(x,p.y,s*.82,s,0,0,6.283);g.fill();g.fillStyle='#ffe08a';g.beginPath();g.ellipse(x,p.y+s*.3,s*.4,s*.5,0,0,6.283);g.fill()}
  else if(p.k==='stk'){const c=SPR['toss-'+p.i];if(!c)continue;const z=p.s*Math.min(1,.3+p.t*5);g.save();g.translate(p.x,p.y);g.rotate(Math.sin(p.t*4+p.w)*.35);g.drawImage(c,-z/2,-z/2,z,z);g.restore()}
  else if(p.k==='bit'){const s=p.s*(.8+.2*Math.sin(p.t*6+p.w));g.fillRect(p.x-s/2,p.y-s/2,s,s);g.globalAlpha=a*.45;g.fillRect(p.x-1,p.y+s*.8,2,s*1.8)}
  else if(p.k==='mote'){g.fillStyle='#fff3c4';dot(g,p.x,p.y,p.s)}
  else if(p.k==='conf'){g.save();g.translate(p.x,p.y);g.rotate(p.t*p.w);g.scale(1,Math.cos(p.t*p.w*1.3));g.fillRect(-p.s/2,-p.s*.34,p.s,p.s*.68);g.restore()}
  else dot(g,p.x,p.y,p.s);
 }
 g.globalAlpha=1;return arr.filter(p=>p.t<p.l);
}
let partyOn=false;
function loop(t){
 raf=0;if(document.hidden)return;
 const dt=Math.min(.05,(t-lastT)/1000||.016);lastT=t;
 const live=tab==='trip'&&fx.isConnected;
 if(live){camera(t);const [w,h]=size(fx);fc.clearRect(0,0,w,h);emit+=dt;const r=RATE[fxk];while(emit>r){emit-=r;if(P.length<170)spawn(fxk)}P=step(P,fc,dt)}
 if(Q.length){partyOn=true;const [w,h]=size(party);pc.clearRect(0,0,w,h);Q=step(Q,pc,dt)}else if(partyOn){partyOn=false;pc.clearRect(0,0,party.width,party.height)}
 if(live||Q.length)raf=requestAnimationFrame(loop);
}
const run=()=>{if(!raf){lastT=performance.now();raf=requestAnimationFrame(loop)}};
document.addEventListener('visibilitychange',run);
function confetti(x,y,n=40,pow=1){
 try{navigator.vibrate?.(pow>1?[20,40,30]:14)}catch{}
 const c=CONF();
 for(let i=0;i<n;i++){const a=rnd(-2.9,-.24),v=rnd(150,520)*pow;Q.push({k:'conf',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:820,l:rnd(1.1,2),t:0,s:rnd(7,13),w:rnd(-9,9),c:c[i%c.length],dr:.985})}run()}
const burst=(el,n,p)=>{const r=el.getBoundingClientRect();confetti(r.left+r.width/2,r.top+r.height/2,n,p)};

let cur=0,tab='trip';
const mapUrl=(city,kw)=>TRIP.map==='amap'?`https://uri.amap.com/search?keyword=${encodeURIComponent(kw)}&city=${encodeURIComponent(city)}&src=trip&callnative=1`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(kw.includes(city)?kw:city+' '+kw)}`;
const navBtn=(city,kw,c='go1')=>`<a class="btn ${c}" target="_blank" rel="noopener noreferrer" href="${esc(mapUrl(city,kw))}">${ic('map-pin')}導航</a>`;
const taxiBtn=(name,addr='')=>!TRIP.taxi?'':`<button class="btn" data-taxi="${esc(name)}" data-addr="${esc(addr)}">${ic('car')}給司機看</button>`;
const foodNav=i=>FOOD[i].q||FOOD[i].n,hasAddr=i=>/\d/.test(FOOD[i].a||'');
const mapPoint=i=>MAPS[i][2].split(/[（／]/)[0];
const bState=i=>bDone(i)?'辦好了':BOOK[i].l;
const pillF=i=>`<button class="pill" data-food="${i}">${ic(S['eat'+i]?'check':'bowl-chopsticks')}<span>${esc(FOOD[i].n)}${FOOD[i].i===FOOD[i].n?'':`<small>${esc(FOOD[i].i)}</small>`}</span>${ic('chevron-right')}</button>`;
const pillB=i=>`<button class="pill ${bDone(i)?'ok':'need'}" data-bk="${i}">${ic(bDone(i)?'check':'ticket')}<span>${esc(BOOK[i].n)}<small>${bState(i)}${S['slot'+i]?'，'+esc(S['slot'+i]):''}</small></span>${ic('chevron-right')}</button>`;
const pillM=i=>`<button class="pill" data-mp="${i}">${ic('target')}<span>${esc(MAPS[i][0])}從這裡下車<small>${esc(MAPS[i][2])}</small></span>${ic('chevron-right')}</button>`;
const fT=(i,k)=>S[k+i]||'--:--';
const pillP=i=>`<button class="pill ${S['dep'+i]?'ok':''}" data-go="book" data-pass="${i}">${ic('plane-departure')}<span>${FL[i][1]} 飛 ${FL[i][3]}<small>${S['dep'+i]?esc(S['dep'+i])+' 起飛'+(S['arr'+i]?'，'+esc(S['arr'+i])+' 抵達':''):'還沒填起飛時間'}</small></span>${ic('chevron-right')}</button>`;
function stopHTML(d,k){
 const [time,title,text,icon,loc]=DAYS[d][6][k],x=X[d+'-'+k]||{},done=S[`s${d}_${k}`],c=curStop(d),isCur=c===k,isNext=today()===d&&k===c+1;
 const pills=[...(x.p!=null?[pillP(x.p)]:[]),...(x.b||[]).map(pillB),...(x.m||[]).map(pillM),...(x.f||[]).map(pillF)].join('');
 return `<li class="stop pre${done?' done':''}${isCur?' cur':''}" data-k="${k}"><button class="node" role="checkbox" aria-checked="${!!done}" aria-label="${esc(title)}，標記完成" data-stop="${d}_${k}">${ic(done?'check':icon)}</button><div>${isCur?'<span class="flag">現在</span>':isNext?'<span class="flag">下一站</span>':''}<time>${time}</time><h3>${title}</h3><p>${text}</p>${loc?`<div class="acts">${navBtn(cityOf(d,k),loc)}${taxiBtn(loc)}</div>`:''}${pills?`<div class="pills">${pills}</div>`:''}</div>${done?stampArt('完成'):''}</li>`;
}
const heroHTML=(i,title,sub)=>`<header class="hero" data-hero="${i}"><div class="scene"></div><div class="cap"><p>${sub}</p><h2>${[...title].map((c,j)=>`<span style="--i:${j}">${c===' '?'&nbsp;':c}</span>`).join('')}</h2></div></header>`;
const vars=i=>`--m:${PAL[i][0]};--d:${PAL[i][1]};--p:${PAL[i][2]}`;
function dayHTML(i){
 const d=i-1,[city,title,,,,note,items]=DAYS[d],h=hOf(d),hn=S['hotel'+h];
 return heroHTML(i,city,`${dt(d).getUTCMonth()+1}月${dt(d).getUTCDate()}日 週${wk(d)}，${title}`)+`<div class="sheet">
 <div class="lead">${stk(i)}<span>${note}</span></div>
 <ol class="line"><div class="rail" aria-hidden="true"><b></b><i>${rider(RIDE[i])}</i></div>${items.map((_,k)=>stopHTML(d,k)).join('')}</ol>
 ${h>=0?`<div class="pills"><button class="pill" data-hotel="${h}">${ic('bed')}<span>${hn?'回 '+esc(hn):'回飯店'}<small>${hn?'導航或給司機看':'填好飯店，每天都能一鍵回去'}</small></span>${ic('chevron-right')}</button></div>`:''}
 ${pieceHTML(d)}
 <div class="block"><h3>今天的筆記</h3><textarea aria-label="今天的筆記" data-save="note${d}" maxlength="1800" placeholder="集合地點、想買的東西、臨時變動">${esc(S['note'+d])}</textarea></div>
 ${d<ND-1?`<button class="nextday" style="--nd:${PAL[i+1][1]}" data-page="${i+1}"><img alt="" src="${DATA.img['t'+(i+1)]}"><span class="f"><small>明天 ${dstr(d+1)}</small>${DAYS[d+1][0]}</span>${ic('arrow-right')}</button>`:''}</div>`;
}
const chk=(key,label,extra='')=>`<button class="chk" role="checkbox" aria-checked="${!!S[key]}" data-chk="${key}" ${extra}><u>${ic('check')}</u><span>${esc(label)}</span></button>`;
function coverHTML(){
 const t=today(),dated=BOOK.map((r,i)=>[r,i]).filter(([,i])=>!bDone(i)).sort((a,b)=>a[0].t<b[0].t?-1:a[0].t>b[0].t?1:0);
 const sub=t<0?`再 ${-t} 天出發，${dstr(0)}到 ${dstr(ND-1)}`:inTrip()?`今天是第 ${t+1} 天`:zh(ND)+'天，平安回家';
 let card='';
 if(inTrip())card=`<div class="next1"><p>現在</p><h3>${DAYS[t][0]}</h3><button class="btn" data-page="${t+1}">看今天行程${ic('arrow-right')}</button></div>`;
 else if(t<0&&dated.length){const [r,i]=dated[0],left=bLeft(i),same=dated.filter(x=>x[0].t===r.t).length;
  card=`<div class="next1"><div class="big">${left>0?left+'<small>天後</small>':'現在'}</div><p>${r.l}</p><h3>${r.s}${same>1?`<br>還有 ${same-1} 件同一天辦`:''}</h3><button class="btn" ${same>1?'data-go="prep"':`data-bk="${i}"`}>${same>1?'看要辦哪些':'看怎麼辦'}${ic('arrow-right')}</button></div>`}
 const todo=t<0?TODO.map((r,i)=>[r,i]).filter(([,i])=>!S['todo'+i]).slice(0,3):[];
 return heroHTML(0,TRIP.hero,sub)+`<div class="sheet">${card}
 ${todo.length?`<div class="block"><h3>現在就能先辦</h3><div class="wrap">${todo.map(([r,i])=>chk('todo'+i,r[1])).join('')}</div><button class="btn wide" style="margin-top:9px" data-go="prep">看全部準備事項</button></div>`:''}
 <div class="block"><h3>${zh(ND)}天怎麼走</h3><div class="trail">${DAYS.map((x,d)=>`<button data-page="${d+1}" style="--c:${PAL[d+1][0]};--c2:${PAL[d+1][1]}"><span class="d f">${dt(d).getUTCDate()}<small>週${wk(d)}</small></span><img alt="" src="${DATA.img['t'+(d+1)]}"><span><strong>${x[0]}</strong><em>${x[1]}</em></span></button>`).join('')}</div></div>${albumHTML()}</div>`;
}
/*ALBUM*/
const pager=$('#pager');
function buildDays(){pager.innerHTML=Array.from({length:ND+1},(_,i)=>`<article class="day" data-i="${i}" style="${vars(i)}" aria-label="${i?dstr(i-1)+DAYS[i-1][0]:'出發總覽'}">${i?dayHTML(i):coverHTML()}</article>`).join('');$$('.day').forEach(watchDay)}
const page=i=>pager.children[i];
function rebuild(i){const p=page(i),y=p.scrollTop,sc=$('.scene',p),keep=[...sc.childNodes];const t=document.createElement('div');t.innerHTML=i?dayHTML(i):coverHTML();$('.sheet',p).replaceWith($('.sheet',t));$$('.pre',p).forEach(e=>e.classList.remove('pre'));p.scrollTop=y;measure(p)}
function watchDay(p){
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pre');io.unobserve(e.target)}}),{root:p,rootMargin:'0px 9999px -7% 9999px'});
 $$('.pre',p).forEach(e=>io.observe(e));
 p.addEventListener('scroll',()=>onY(p),{passive:true});
}
let geo=new Map();
function measure(p){const l=$('.line',p),r=$('.rail',p);if(!l)return;geo.set(p,{t:l.offsetTop+22,h:r.offsetHeight,n:$$('.stop',p).map(s=>s.offsetTop)})}
function onY(p){
 const hero=$('.hero',p),max=-parseFloat(getComputedStyle(hero).top),q=clamp(p.scrollTop/max,0,1);
 hero.style.setProperty('--q',q.toFixed(3));
 const g=geo.get(p);if(!g)return;
 const y=clamp(p.scrollTop+p.clientHeight*.56-g.t,0,g.h);const r=$('.rail',p);r.style.setProperty('--y',y+'px');
 $('i',r).classList.toggle('hid',y>=g.h);
}
function onX(){
 const W=pgW=pager.clientWidth||pgW,x=(pgX=pager.scrollLeft)/W;
 for(const p of pager.children){const i=+p.dataset.i,o=i-x;if(Math.abs(o)>1.05)continue;
  for(const l of $$('.L',p))l.style.transform=`translate3d(${((o*W+(i===cur?cam:0))*l.dataset.z).toFixed(1)}px,0,0)`;
  $('.cap',p).style.transform=`translate3d(${(o*W*.45).toFixed(1)}px,0,0)`}
 const n=Math.round(x);if(n!==cur&&!jumping)setCur(n);
}
let cam=0,camP=null,camL=[],pgW=1,pgX=0;
function camera(t){
 cam=Math.sin(t/2600)*60;const p=page(cur);if(camP!==p||!camL[0]?.isConnected){camP=p;camL=$$('.L',p)}
 const W=pgW,o=cur-pgX/W;
 for(const l of camL)l.style.transform=`translate3d(${((o*W+cam)*l.dataset.z).toFixed(1)}px,0,0)`;
}
let settle;pager.addEventListener('scroll',()=>{onX();clearTimeout(settle);settle=setTimeout(arrive,110)},{passive:true});
function mount(){
 for(const p of pager.children){const i=+p.dataset.i,s=$('.scene',p),near=Math.abs(i-cur)<=1;
  if(near&&!s.firstChild)s.innerHTML=sceneHTML(i);if(!near&&s.firstChild)s.innerHTML='';
  p.classList.toggle('zz',i!==cur);$('.hero',p).classList.toggle('off',i!==cur||tab!=='trip')}
}
const thm=(e,p)=>['--main','--deep','--pop'].forEach((k,i)=>e.style.setProperty(k,p[i]));let TH;
function theme(p){TH=p;$$('.th').forEach(e=>thm(e,p));document.body.style.setProperty('--bg',p[1]);$('#app').style.setProperty('--bg',p[0]);$('meta[name=theme-color]').content=p[1]}
function setCur(n){
 cur=clamp(n,0,ND);if(tab==='trip')theme(PAL[cur]);
 $$('#strip button').forEach((b,i)=>i===cur?b.setAttribute('aria-current','date'):b.removeAttribute('aria-current'));
 const b=$('#strip .hs').children[cur],h=$('#strip .hs');h.scrollTo({left:b.offsetLeft-h.clientWidth/2+b.offsetWidth/2,behavior:'smooth'});
 onY(page(cur));$$('.day').forEach((p,i)=>p.classList.toggle('near',i===cur));
}
let arrived=-1;
function arrive(pop){
 mount();onX();if(arrived===cur&&!pop)return;arrived=cur;
 const h=$('.hero',page(cur));P=[];emit=RATE[fxk=FXKIND[cur]];h.append(fx);measure(page(cur));onY(page(cur));
 h.classList.remove('go','pop');void h.offsetWidth;h.classList.add('go');if(pop)h.classList.add('pop');run();
}
let jumping=false;
function openDay(i,from){
 closeSheet();if(tab!=='trip')showTab('trip');
 if(i===cur){page(i).scrollTo({top:0,behavior:'smooth'});return}
 page(i).scrollTop=0;
 if(Math.abs(i-cur)===1){pager.scrollTo({left:i*pager.clientWidth,behavior:'smooth'});return}
 const go=pop=>{jumping=true;setCur(i);mount();pager.style.scrollSnapType='none';pager.scrollLeft=i*pager.clientWidth;pager.style.scrollSnapType='';onX();jumping=false;clearTimeout(settle);arrive(pop)};
 const app=$('#app').getBoundingClientRect(),r=(from||$('#strip')).getBoundingClientRect(),x=r.left+r.width/2-app.left,y=clamp(r.top+r.height/2,0,app.height),I=$('#iris');
 I.style.setProperty('--ic',PAL[i][0]);
 I.animate([{clipPath:`circle(0px at ${x}px ${y}px)`},{clipPath:`circle(${app.height*1.25}px at ${x}px ${y}px)`}],{duration:380,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'}).finished.then(()=>{go(true);I.animate([{clipPath:`circle(${app.height*1.25}px at 50% 0px)`},{clipPath:'circle(0px at 50% 0px)'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'})});
}
function buildStrip(){
 $('#strip .hs').innerHTML=`<button data-page="0" aria-label="出發總覽">${ic('home')}<small class="f">總覽</small></button>`+DAYS.map((x,d)=>`<button data-page="${d+1}" class="${S['day'+d]?'fin':''}${today()===d?' now':''}" aria-label="${dstr(d)}，${x[0]}"><small>${wk(d)}</small><b>${dt(d).getUTCDate()}</b><u class="ok">${ic('check')}</u></button>`).join('');
}
function toggleStop(id,el){
 const [d,k]=id.split('_').map(Number),key='s'+id,on=!S[key];S[key]=on;const li=el.closest('.stop');
 li.classList.toggle('done',on);el.setAttribute('aria-checked',on);el.innerHTML=ic(on?'check':DAYS[d][6][k][3]);$('.stamp',li)?.remove();
 if(on){li.insertAdjacentHTML('beforeend',stampArt('完成').replace('"stamp"','"stamp hit"'));burst(el,34)}
 const all=DAYS[d][6].every((_,j)=>S[`s${d}_${j}`]);
 if(all!==!!S['day'+d]){S['day'+d]=all;$('#strip .hs').children[d+1].classList.toggle('fin',all);
  rebuild(0);if(all)setTimeout(()=>award(d),700)}
 const pc=$('.piece',page(d+1));if(pc)pc.outerHTML=pieceHTML(d,on?k:-1);if(BOOK2&&$('#album'))$('#album').outerHTML=albumHTML();save();
}

let fMode='eat',fCity='全部',q='',spinning=false;
function renderFood(){
 $('#food').innerHTML=`<header class="top"><h1>今天吃哪間？</h1><p>掀開餐蓋，幫你抽一間還沒吃過的</p><div id="dish" data-act="draw">${DISH}</div><div class="draw"><button class="btn hot" data-act="draw" style="min-width:210px;min-height:56px;font-size:20px">掀開抽一間</button></div></header>
 <div class="pad">${MAPS.length?`<div class="seg" style="--n:2;--k:${fMode==='eat'?0:1}"><i></i><button data-fm="eat">想吃的</button><button data-fm="map">該在哪下車</button></div>`:''}
 ${fMode==='eat'?`<div class="hs" style="margin:0 -18px;padding:0 18px">${FCHIP.map(c=>`<button class="chip" aria-pressed="${c===fCity}" data-fc="${c}">${c}</button>`).join('')}</div>`:'<p>直接搜景點名稱，常被載到不方便的一側。改導這些點。</p>'}
 <input type="search" id="q" aria-label="搜尋" placeholder="${fMode==='eat'?'找店名或想吃的':'找景點'}" value="${esc(q)}"><div class="wrap" id="flist"></div></div>`;foodList();
}
const GN={吃:'小吃正餐',茶:'飲料',禮:'伴手禮',...TRIP.foodGroups};
const FCHIP=['全部',...new Set(FOOD.map(r=>r.c)),...['茶','禮'].filter(g=>FOOD.some(r=>r.g===g)).map(g=>GN[g]),'還沒吃'];
const inCity=(r,i)=>fCity==='全部'||(fCity==='還沒吃'?!S['eat'+i]:fCity===GN.茶?r.g==='茶':fCity===GN.禮?r.g==='禮':r.c===fCity&&r.g==='吃');
function foodList(){
 const k=q.trim().toLowerCase(),hit=r=>!k||Object.values(r).join(' ').toLowerCase().includes(k);
 $('#flist').innerHTML=(fMode==='eat'?FOOD.map((r,i)=>hit(r)&&inCity(r,i)?`<article class="food ${S['eat'+i]?'done':''}"><p class="tag">${r.c}，${GN[r.g]}</p><h3>${esc(r.n)}</h3>${r.i===r.n?'':`<p>${esc(r.i)}</p>`}${S['eat'+i]?stampArt(r.g==='禮'?'買到':'吃過'):''}<div class="acts">${navBtn(r.c,foodNav(i))}<button class="btn line1" data-food="${i}">看細節</button></div></article>`:''):MAPS.map((r,i)=>hit(r)?`<article class="food"><p class="tag">${esc(r[4])}</p><h3>${esc(r[0])}</h3><p><b>${esc(r[2])}</b></p><div class="acts">${navBtn(r[5],mapPoint(i))}<button class="btn line1" data-mp="${i}">為什麼</button></div></article>`:'')).join('')||'<p class="card">找不到。換個關鍵字，或把篩選改回「全部」。</p>';
}
async function draw(btn){
 if(spinning)return;let pool=FOOD.map((r,i)=>i).filter(i=>(FOOD[i].g!=='禮'||fCity===GN.禮)&&!S['eat'+i]&&inCity(FOOD[i],i));if(!pool.length){toast('這區都吃過了，換一區再抽');return}
 if(inTrip()&&fCity==='全部'){const c=cityOf(today(),1),n=pool.filter(i=>FOOD[i].c===c);if(n.length)pool=n}
 spinning=true;const st=$('#dish'),b=$('.draw .btn'),pick=pool[Math.random()*pool.length|0];
 {st.classList.remove('open');st.classList.add('shake');for(let i=0;i<13;i++){b.textContent=FOOD[pool[Math.random()*pool.length|0]].n;await new Promise(r=>setTimeout(r,45+i*11))}}
 st.classList.remove('shake');st.classList.add('open');b.textContent='再抽一間';burst(st,60,1.2);
 setTimeout(()=>{spinning=false;if(tab==='food')openFood(pick,true)},620);
}

let have=new Set(),dbp,urlObj;
const TNAME=Object.fromEntries(HOTELS.map((h,i)=>['h'+i,h.city+'住宿憑證']));FL.forEach((f,i)=>TNAME['f'+i]=`${dstr(f[0])} ${f[1]} 飛 ${f[3]} 機票`);BOOK.forEach((r,i)=>TNAME[bKey(i)]??=`${dstr(r.d)} ${r.n}`);
function db(){return dbp||=new Promise((ok,no)=>{const r=indexedDB.open(KEY+'-wallet',1);r.onupgradeneeded=()=>r.result.createObjectStore('tickets');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function tdb(m,k,v){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('tickets',m==='get'||m==='keys'?'readonly':'readwrite'),s=t.objectStore('tickets'),r=m==='get'?s.get(k):m==='keys'?s.getAllKeys():m==='put'?s.put(v,k):s.delete(k);t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}
async function syncT(){try{have=new Set(await tdb('keys'))}catch{have=new Set()}}
const field=(k,label,ph='')=>`<label>${label}<input type="text" data-save="${k}" maxlength="240" value="${esc(S[k])}" placeholder="${esc(ph)}"></label>`;
const tBtn=k=>`<button class="btn ${have.has(k)?'go1':'line1'} wide" data-tk="${k}">${ic(have.has(k)?'qrcode':'photo-plus')}${have.has(k)?'出示憑證':'放入憑證截圖'}</button>`;
async function renderBook(){
 await syncT();if(tab!=='book')return;
 $('#book').innerHTML=`<header class="top pic"><div><h1>票券都在這</h1><p>${FL.length?'過海關、進場':'進場、入住'}，點一下就能出示</p></div>${FL.length?CAPT:''}</header><div class="pad"><div class="hs" id="passes" ${FL.length?'':'hidden'}>${FL.map((f,i)=>`<article class="pass shine" id="pass${i}" style="${vars(f[0]+1)};--tint2:color-mix(in srgb,#a99cff 13%,#fff)"><header><span>${dstr(f[0])}</span><span>${f[5]}</span></header><div class="rt"><div><b>${f[1]}</b><small>${f[2]}</small><strong>${esc(fT(i,'dep'))}</strong></div><svg class="arc" viewBox="0 -10 120 64" aria-hidden="true"><path d="M4 44 Q60 -14 116 44"/><g class="fly"><g transform="translate(-17 -17) scale(.54) rotate(22 32 32)">${pl('var(--m)')}</g></g></svg><div><b>${f[3]}</b><small>${f[4]}</small><strong>${esc(fT(i,'arr'))}</strong></div></div><p class="tip">${f[6]}</p><div class="tear">${tBtn('f'+i)}<button class="btn line1 wide" data-flight="${i}">${ic('edit')}${S['flightNo'+i]?esc(S['flightNo'+i]):S['dep'+i]?'改航班':'填航班和時間'}</button></div></article>`).join('')}</div>
 <h2>住哪裡</h2>${HOTELS.map((h,i)=>`<article class="card"><h3>${S['hotel'+i]?esc(S['hotel'+i]):h.city+'的飯店'}</h3><p>${md(h.in)} 入住，${md(h.out)} 退房，${h.out-h.in} 晚</p><div class="acts">${S['hotel'+i]?hotelActs(i):''}<button class="btn line1" data-hotel="${i}">${S['hotel'+i]?'看細節':'填飯店名稱和地址'}</button></div></article>`).join('')}
 <h2>其他憑證</h2><div class="wrap">${Object.keys(TNAME).filter(k=>k[0]!=='f').sort((a,b)=>have.has(b)-have.has(a)).map(k=>`<button class="pill ${have.has(k)?'ok':''}" data-tk="${k}">${ic(have.has(k)?'qrcode':'photo-plus')}<span>${esc(TNAME[k])}<small>${have.has(k)?'點開出示':'還沒放截圖'}</small></span>${ic('chevron-right')}</button>`).join('')}</div><p>截圖只存在這支手機的瀏覽器裡。原始票券請另外留一份。</p></div>`;
 const c=$('#passes'),tilt=()=>$$('.pass',c).forEach(p=>{const r=clamp((p.offsetLeft+p.offsetWidth/2-c.scrollLeft-c.clientWidth/2)/c.clientWidth,-1,1);p.style.setProperty('--r',r.toFixed(3));p.style.setProperty('--ab',Math.abs(r).toFixed(3))});
 c.addEventListener('scroll',tilt,{passive:true});tilt();
 const next=FL.findIndex(f=>f[0]>=today());if(today()>0&&passTo==null&&next>0)passTo=next;if(passTo!=null){const p=$('#pass'+passTo);c.scrollLeft=p.offsetLeft-(c.clientWidth-p.offsetWidth)/2;passTo=null}
}
let passTo=null;
const hq=i=>S['addr'+i]||S['hotel'+i],hotelActs=i=>hq(i)?navBtn(HOTELS[i].city,S['hotel'+i]||S['addr'+i])+taxiBtn(S['hotel'+i]||S['addr'+i],S['hotel'+i]?S['addr'+i]||'':''):'';

let pMode='book';
const GROUP={book:()=>BOOK.map((_,i)=>bDone(i)),todo:()=>TODO.map((_,i)=>!!S['todo'+i]),pack:()=>PACK.map((_,i)=>!!S['pack'+i])};
let lastDone=-1;
function caseSVG(){
 const all=[...GROUP.book(),...GROUP.todo(),...GROUP.pack()],n=all.filter(Boolean).length,T=all.length,s=caseArt(n,T,lastDone);lastDone=n;return [s,n,T];
}
function renderPrep(){
 const [svg,n,T]=caseSVG(),b=GROUP.book(),order=BOOK.map((_,i)=>i).sort((a,c)=>b[a]-b[c]||(BOOK[a].t<BOOK[c].t?-1:BOOK[a].t>BOOK[c].t?1:BOOK[a].d-BOOK[c].d));
 const cats=[...new Set(TODO.map(r=>r[0]))],cnt=k=>GROUP[k]().filter(Boolean).length;
 $('#prep').innerHTML=`<header class="top"><h1>${n===T?'可以出發了！':'把行李箱裝滿'}</h1><p id="pc">完成 ${n} 項，還有 ${T-n} 項</p><div id="case">${svg}</div></header><div class="pad"><div class="seg" style="--n:3;--k:${['book','todo','pack'].indexOf(pMode)}"><i></i><button data-pm="book">訂票 ${cnt('book')}/${BOOK.length}</button><button data-pm="todo">待辦 ${cnt('todo')}/${TODO.length}</button><button data-pm="pack">行李 ${cnt('pack')}/${PACK.length}</button></div>
 ${pMode==='book'?`<div class="wrap">${order.map(pillB).join('')}</div><p>依日期排好了，最急的在最上面。開賣日以官方公告為準。</p>`:pMode==='todo'?cats.map(c=>`<h2>${c}</h2><div class="wrap">${TODO.map((r,i)=>r[0]===c?chk('todo'+i,r[1]):'').join('')}</div>`).join(''):`<div class="wrap">${PACK.map((r,i)=>chk('pack'+i,r)).join('')}</div>`}
 ${pMode!=='book'?`<h2>還想到什麼</h2><textarea data-save="extra${pMode}" aria-label="補充" maxlength="1800" placeholder="${pMode==='pack'?'還要帶的東西':'還要確認的事'}">${esc(S['extra'+pMode])}</textarea>`:''}
 <h2>設定</h2><button class="pill" data-act="backup">${ic('files')}<span>搬到另一支手機<small>複製勾選、筆記和記帳</small></span>${ic('chevron-right')}</button></div>`;
}

const money=n=>'NT$ '+Math.round(n).toLocaleString('zh-TW');
const calc=i=>{const r=S['real'+i];return Number(r!==''&&r!=null?r:S['estimate'+i])||0},EXP=()=>S.exp||[];
const CATS=['餐飲','交通','門票','購物','住宿',...(FL.length?['機票']:[]),'其他'];let nc='餐飲',cy='TWD',shown=0;
const sumDay=d=>COSTS.reduce((s,r,i)=>s+(r[0]===d?calc(i):0),0)+EXP().reduce((s,e)=>s+(e.d===d?e.a:0),0);
function total(){return DAYS.reduce((s,_,d)=>s+sumDay(d),0)}
function countUp(el,to){const from=shown;shown=to;if(from===to){el.textContent=money(to);return}const t0=performance.now();(function f(t){const k=clamp((t-t0)/750,0,1);el.textContent=money(from+(to-from)*(1-(1-k)**4));if(k<1)requestAnimationFrame(f)})(t0)}
function renderCash(){
 const people=Math.max(1,S.people|0||1),t=total(),by=CATS.map(c=>[c,COSTS.reduce((s,r,i)=>s+(r[1]===c?calc(i):0),0)+EXP().reduce((s,e)=>s+(e.c===c?e.a:0),0)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),mx=by[0]?.[1]||1,td=clamp(today(),0,ND-1);
 $('#cash').innerHTML=`<header class="top"><div class="cat">${PURSE}</div><h1>花了多少</h1><div class="sum" id="sum"></div><p>${people>1?`${people} 人平均，一人 ${money(t/people)}`:'有填實際金額就用實際，沒填用預估'}</p></header><div class="pad">
 <div class="card wrap" style="gap:11px"><h3>記一筆</h3><div class="key"><input id="amt" type="number" inputmode="decimal" min="0" step="any" aria-label="金額" placeholder="0">${CUR?`<div class="seg" style="--n:2;--k:${cy==='TWD'?0:1};width:148px"><i></i><button data-cy="TWD">台幣</button><button data-cy="${CUR.code}">${CUR.name}</button></div>`:''}</div>
 ${cy!=='TWD'?`<label style="display:grid;gap:5px;font-weight:600">1 ${CUR.name}等於多少台幣<input type="number" inputmode="decimal" id="rate" min="0" step="any" value="${esc(S.rate)}" placeholder="填當天匯率，會記住"></label>`:''}
 <div class="hs" style="margin:0 -17px;padding:0 17px">${CATS.map(c=>`<button class="chip" style="background:${c===nc?'':'var(--tint)'}" aria-pressed="${c===nc}" data-nc="${c}">${c}</button>`).join('')}</div>
 <div class="row2"><input type="text" id="memo" aria-label="花在哪" maxlength="60" placeholder="花在哪"><select id="ed" aria-label="哪一天">${DAYS.map((_,d)=>`<option value="${d}" ${d===td?'selected':''}>${dstr(d)}</option>`).join('')}</select></div><button class="btn hot wide" data-act="addcost">記下來</button></div>
 ${by.length?`<div class="card bars">${by.map(([c,v])=>`<div>${c}<i style="--w:${v/mx*100}"></i><span>${money(v)}</span></div>`).join('')}</div>`:''}
 <label class="card" style="display:flex;align-items:center;gap:12px;font-weight:600">幾個人分<input type="number" inputmode="numeric" min="1" max="99" data-save="people" value="${esc(S.people||1)}" style="width:96px;margin-left:auto"></label>
 <h2>每天的花費</h2>${DAYS.map((x,d)=>`<details class="card" ${inTrip()&&d===td?'open':''}><summary>${dstr(d)} ${x[0]}<b>${sumDay(d)?money(sumDay(d)):'還沒填'}</b></summary>${EXP().map((e,i)=>e.d===d?`<button class="cost" data-del="${i}"><span>${esc(e.n||e.c)}</span><b>${money(e.a)}</b>${ic('trash')}</button>`:'').join('')}${COSTS.map((r,i)=>r[0]===d?`<button class="cost" data-cost="${i}"><span>${esc(r[2])}</span><b>${calc(i)?money(calc(i)):'填金額'}</b>${ic('chevron-right')}</button>`:'').join('')}</details>`).join('')}</div>`;
 countUp($('#sum'),t);
}
function addCost(btn){
 const v=+$('#amt').value;let a=v;if(!(v>0)){toast('先填金額');$('#amt').focus();return}
 if(cy!=='TWD'){const r=+$('#rate').value;if(!(r>0)){toast('先填匯率');$('#rate').focus();return}S.rate=r;a=v*r}
 const n=$('#memo').value.trim();(S.exp||=[]).push({d:+$('#ed').value,c:nc,n:n+(cy!=='TWD'?`${n?' ':''}（${CUR.sign}${v}）`:''),a:Math.round(a*100)/100});save();burst(btn,30);const y=$('#cash').scrollTop;renderCash();$('#cash').scrollTop=y;toast('記好了');
}

const dlg=$('#dlg');let sheetKey='';
function sheet(html,cls=''){dlg.className='th '+cls;$('#body').innerHTML=html;if(!dlg.open){dlg.showModal();$('#x').blur()}dlg.scrollTop=0}
function closeSheet(){if(dlg.open)dlg.close()}
dlg.addEventListener('close',()=>{if(dlg.open)return;sheetKey='';if(urlObj)URL.revokeObjectURL(urlObj);urlObj=null;$('#body').innerHTML='';refresh()});
function refresh(){if(tab==='trip')rebuild(cur);else({food:foodList,book:renderBook,prep:renderPrep,cash:renderCash})[tab]?.()}
function openFood(i,drawn){const r=FOOD[i];sheet(`${drawn?'<span class="tag2 hot" style="justify-self:start;font-size:17px">就吃這間！</span>':''}<h2>${esc(r.n)}</h2><p>${r.c}，${GN[r.g]}</p><div class="card"><p>${r.g==='禮'?'想買':'想吃'}</p><h3>${esc(r.i)}</h3>${r.a?`<p>${esc(r.a)}</p>`:''}${r.m?`<p>${esc(r.m)}</p>`:''}</div><div class="acts" style="margin:0">${navBtn(r.c,foodNav(i))}${hasAddr(i)?taxiBtn(r.n,r.a):''}</div><p>${r.x?'這是種類，不是特定店家，導航會列出附近的店。':r.a?'':'還沒有地址，導航會用店名搜尋。'}</p>${field('want'+i,r.g==='禮'?'還想買的品項':'還想吃的品項')}${chk('eat'+i,r.g==='禮'?'買到了':'吃過了')}`)}
function openMap(i){const r=MAPS[i],p=mapPoint(i);sheet(`<h2>${esc(r[0])}</h2><div class="card"><p>導航到這裡</p><h3>${esc(r[2])}</h3></div><p>${esc(r[3])}</p><div class="acts" style="margin:0">${navBtn(r[5],p)}${taxiBtn(p.startsWith(r[5])?p:r[5]+p)}</div>`)}
async function openBk(i){await syncT();const r=BOOK[i],n=bLeft(i);sheet(`<h2>${esc(r.n)}</h2><p>${dstr(r.d)} 使用。${esc(r.l)}${!bDone(i)&&n>0?`，還有 ${n} 天`:''}</p><div class="card"><h3>在哪辦</h3><p>${esc(r.w)}</p>${r.m?`<h3 style="margin-top:12px">注意</h3><p>${esc(r.m)}</p>`:''}</div>${chk('book'+i,'辦好了')}${field('ref'+i,'訂單或預約編號')}${field('slot'+i,'時段或車次')}${tBtn(bKey(i))}`)}
function openHotel(i){sheet(`<h2>${HOTELS[i].city}的飯店</h2><div class="acts" id="ha" style="margin:0">${hotelActs(i)}</div>${field('hotel'+i,'飯店名稱')}${field('addr'+i,'地址','從訂房信複製貼上')}${field('stay'+i,'入住備註','入住時間、寄行李、接駁')}${have.has('h'+i)?tBtn('h'+i):`<button class="btn wide" data-tk="h${i}">${ic('photo-plus')}放入訂房憑證</button>`}`);sheetKey='hotel'+i}
function openCost(i){const r=COSTS[i];sheet(`<h2>${esc(r[2])}</h2>${r[3]?`<p>${esc(r[3])}</p>`:''}${['estimate','real'].map((k,j)=>`<label>${j?'實際金額':'預估金額'}（台幣）<input type="number" inputmode="decimal" min="0" step="any" data-save="${k+i}" value="${esc(S[k+i])}"></label>`).join('')}${field('pay'+i,'怎麼付的','現金或刷卡')}<button class="btn go1 wide" data-act="close">好了</button>`)}
const timeIn=(k,label)=>`<label>${label}<input type="time" data-save="${k}" value="${esc(S[k])}"></label>`;
function openFlight(i){sheet(`<h2>${FL[i][2]} 飛 ${FL[i][4]}</h2>${field('flightNo'+i,'航班編號','照機票填')}<div class="row2">${timeIn('dep'+i,'起飛')}${timeIn('arr'+i,'抵達')}</div><button class="btn go1 wide" data-act="close">好了</button>`)}
function taxi(n,a){sheet(`<p class="hi">${TRIP.taxi.hi}</p><div class="to" lang="${TRIP.taxi.lang}">${esc(n)}</div>${a?`<div class="ad" lang="${TRIP.taxi.lang}">${esc(a)}</div>`:'<span></span>'}<span></span><button class="btn go1 wide" data-copy="${esc(n+(a?' '+a:''))}">${ic('copy')}複製，貼到叫車 App</button>`,'taxi')}
async function openTk(k){
 let f;try{f=await tdb('get',k)}catch{sheet(`<h2>${esc(TNAME[k])}</h2><p>這個瀏覽器不能存圖片。請改用一般視窗，不要用無痕模式。</p>`);return}
 if(urlObj)URL.revokeObjectURL(urlObj);urlObj=f?URL.createObjectURL(f):null;
 sheet(`<h2>${esc(TNAME[k])}</h2>${f?`<img class="tix" src="${urlObj}" alt="${esc(TNAME[k])}">`:'<p>選一張 QR Code 或票券截圖，之後沒網路也能出示。</p>'}<input type="file" hidden id="pick" accept="image/*"><button class="btn ${f?'':'go1'} wide" data-act="pick">${ic('photo-plus')}${f?'換一張':'從相簿選'}</button>${f?`<button class="btn wide" data-act="rmtk">${ic('trash')}移除圖片</button>`:''}`);sheetKey=k;
}
async function putTk(file){const k=sheetKey;if(!file)return;
 try{const u=URL.createObjectURL(file),t=new Image();t.src=u;try{await t.decode()}finally{URL.revokeObjectURL(u)}await tdb('put',k,file);have.add(k);await openTk(k);confetti(innerWidth/2,innerHeight*.5,40);toast('放好了')}catch{toast('這張圖讀不到，換 JPG 或 PNG 試試')}}
function openBackup(){sheet(`<h2>搬到另一支手機</h2><p>在舊手機複製，傳給自己，再到新手機貼上。票券圖片不會一起搬。</p><button class="btn go1 wide" data-act="exp">${ic('copy')}複製我的資料</button><label>貼上資料<textarea id="imp" placeholder="把複製的內容貼在這裡"></textarea></label><button class="btn wide" data-act="imp">還原到這支手機</button>`)}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('複製好了')}catch{sheet(`<h2>長按選取，再複製</h2><textarea readonly style="min-height:220px">${esc(t)}</textarea>`)}}
{let y0=null;const g=$('.grab');g.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;g.setPointerCapture(e.pointerId)});g.addEventListener('pointermove',e=>{if(y0!=null)dlg.style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});const end=e=>{if(y0==null)return;const d=e.clientY-y0;y0=null;dlg.style.transform='';if(d>90)closeSheet()};g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end)}

const TABS=['trip','food','book','prep','cash'];let tt;
function toast(s){const t=$('#toast');t.textContent=s;if(dlg.open)dlg.append(t);else $('#app').append(t);t.style.position=dlg.open?'fixed':'';void t.offsetWidth;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2300)}
function showTab(n){
 const same=n===tab;tab=n;$('#blob').style.setProperty('--k',TABS.indexOf(n));
 $$('#dock button').forEach(b=>b.dataset.go===n?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 const col=n==='trip'?PAL[cur]:TAB[n];if(same){theme(col);return}
 TABS.forEach(t=>{const v=$('#'+t);v.hidden=t!==n;v.classList.toggle('in',t===n)});$('#strip').hidden=n!=='trip';
 if(n==='prep')lastDone=-1;if(n==='cash')shown=0;
 if(n==='trip'){pager.scrollLeft=cur*pager.clientWidth;onX();rebuild(cur);rebuild(0);mount();run()}else{({food:renderFood,book:renderBook,prep:renderPrep,cash:renderCash})[n]();$('#'+n).scrollTop=0;mount()}
 void $('#'+n).offsetWidth;theme(col);
}
const ACT={
 draw:b=>draw(b),addcost:addCost,close:closeSheet,pick:()=>$('#pick').click(),backup:openBackup,
 rmtk:async b=>{if(!b.dataset.sure){b.dataset.sure=1;b.lastChild.textContent='再按一次就移除';return}await tdb('delete',sheetKey);have.delete(sheetKey);openTk(sheetKey)},
 exp:()=>copy(JSON.stringify(S)),
 imp:()=>{try{const o=JSON.parse($('#imp').value);if(!o||typeof o!=='object'||Array.isArray(o))throw 0;if(o.k!==KEY){toast('這是舊行程的資料，不能用在新行程');return}if(o.exp)o.exp=o.exp.filter(e=>e&&Number.isFinite(e.a)&&e.d>=0&&e.d<ND);S=o;save();buildDays();buildStrip();mount();closeSheet();toast('還原好了')}catch{toast('內容不完整，請重新複製一次')}}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a,[data-act]');
 if(e.target===dlg){closeSheet();return}
 if(!b){const h=e.target.closest('.hero');if(h){const r=fx.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,k=fxk;for(let i=0;i<(k==='firework'||k==='star'?k==='star'?4:2:20);i++)spawn(k,x+(k==='firework'||k==='star'?rnd(-46,46):0),y+(k==='firework'||k==='star'?rnd(-46,46):0),true);for(let i=0;i<2;i++)P.push({k:'stk',i:TOSS(cur)[i],x,y,vx:rnd(30,110)*(i?1:-1),vy:rnd(-300,-210),g:330,l:rnd(1.7,2.2),t:0,s:rnd(50,70),w:rnd(0,6)});run()}return}
 const d=b.dataset;
 if(b.id==='x')closeSheet();
 else if(d.act)ACT[d.act]?.(b);
 else if(d.page!=null){openDay(+d.page,b);if(d.album)setTimeout(()=>page(0).scrollTo({top:1e6,behavior:'smooth'}),900)}
 else if(d.pass!=null){passTo=+d.pass;showTab('book')}
 else if(d.go)d.go===tab?(tab==='trip'?openDay(inTrip()?today()+1:0,b):$('#'+tab).scrollTo({top:0,behavior:'smooth'})):showTab(d.go);
 else if(d.stop)toggleStop(d.stop,b);
 else if(d.food!=null)openFood(+d.food);
 else if(d.bk!=null)openBk(+d.bk);
 else if(d.mp!=null)openMap(+d.mp);
 else if(d.hotel!=null)openHotel(+d.hotel);
 else if(d.flight!=null)openFlight(+d.flight);
 else if(d.cost!=null)openCost(+d.cost);
 else if(d.tk)openTk(d.tk);
 else if(d.taxi)taxi(d.taxi,d.addr);
 else if(d.copy)copy(d.copy);
 else if(d.fm){fMode=d.fm;q='';const y=$('#food').scrollTop;renderFood();$('#food').scrollTop=y}
 else if(d.fc){fCity=d.fc;$$('[data-fc]').forEach(c=>c.setAttribute('aria-pressed',c.dataset.fc===fCity));foodList()}
 else if(d.pm){pMode=d.pm;const y=$('#prep').scrollTop;renderPrep();$('#prep').scrollTop=y}
 else if(d.nc){nc=d.nc;$$('[data-nc]').forEach(c=>{const on=c.dataset.nc===nc;c.setAttribute('aria-pressed',on);c.style.background=on?'':'var(--tint)'})}
 else if(d.cy){const v=$('#amt').value,m=$('#memo').value,y=$('#cash').scrollTop;cy=d.cy;renderCash();$('#amt').value=v;$('#memo').value=m;$('#cash').scrollTop=y}
 else if(d.del!=null){if(!d.sure){d.sure=1;$('b',b).textContent='再按一次刪除';return}S.exp.splice(+d.del,1);save();const y=$('#cash').scrollTop;renderCash();$('#cash').scrollTop=y;toast('刪掉了')}
 else if(d.chk){
  const on=b.getAttribute('aria-checked')!=='true';S[d.chk]=on;save();b.setAttribute('aria-checked',on);if(on)burst($('u',b),26);
  if(tab==='prep'&&!dlg.open){const [svg,n,T]=caseSVG();$('#case').innerHTML=svg;$('#pc').textContent=`完成 ${n} 項，還有 ${T-n} 項`;$$('[data-pm]').forEach(x=>{const g=GROUP[x.dataset.pm]();x.textContent=`${{book:'訂票',todo:'待辦',pack:'行李'}[x.dataset.pm]} ${g.filter(Boolean).length}/${g.length}`});if(n===T)confetti(innerWidth/2,innerHeight*.4,140,1.5)}
 }
});
document.addEventListener('input',e=>{
 const t=e.target;if(t.id==='q'){q=t.value;foodList();return}
 if(t.id==='rate'){S.rate=t.value;save();return}
 const k=t.dataset.save;if(!k)return;S[k]=t.value;save();
 if(/^(hotel|addr)\d$/.test(k)&&$('#ha'))$('#ha').innerHTML=hotelActs(+k.slice(-1));
});
document.addEventListener('change',e=>{if(e.target.id==='pick')putTk(e.target.files[0]);if(e.target.dataset.save==='people'){S.people=clamp(Math.floor(+e.target.value)||1,1,99);save();const y=$('#cash').scrollTop;renderCash();$('#cash').scrollTop=y}});
document.addEventListener('keydown',e=>{if(tab!=='trip'||dlg.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const n={ArrowRight:1,ArrowLeft:-1}[e.key];if(n&&cur+n>=0&&cur+n<=ND){e.preventDefault();openDay(cur+n)}});
const fitU=()=>setU(parseFloat(getComputedStyle($('.hero')).height));
addEventListener('resize',()=>{SZ.clear();fitU();if(tab==='trip'){pager.scrollLeft=cur*pager.clientWidth;measure(page(cur));onX();onY(page(cur))}});

$$('[data-ic]').forEach(e=>{e.outerHTML=ic(e.dataset.ic)});$('#bpl').innerHTML=BOOTPL;
buildDays();buildStrip();for(const k in POSE)motion(k);fitU();
cur=inTrip()?today()+1:0;jumping=true;setCur(cur);mount();pager.scrollLeft=cur*pager.clientWidth;jumping=false;syncT();
function live(){
 const c=$('.stop.cur',page(cur));if(inTrip()&&c){measure(page(cur));setTimeout(()=>page(cur).scrollTo({top:c.offsetTop+$('.line',page(cur)).offsetTop-parseFloat(getComputedStyle($('.hero',page(cur))).top)-$('.hero',page(cur)).offsetHeight-14,behavior:'smooth'}),1500)}}
const ready=document.fonts?.ready||Promise.resolve();
setTimeout(()=>{$('#boot').classList.add('bye');arrive(true);live();setTimeout(()=>{$('#boot')?.remove();if(!S.hi){S.hi=1;save();toast('左右滑換天，點畫面有驚喜')}},650)},1050);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tab==='trip'&&!dlg.open&&document.activeElement?.tagName!=='TEXTAREA'){buildStrip();setCur(cur);rebuild(cur)}});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
if(DATA.webp){const i=new Image;i.src=DATA.img.t1;i.decode().catch(async()=>{try{
 const w=await(await fetch(DATA.webp)).json(),m=new Map(Object.entries(DATA.img).map(([k,v])=>[v,w[k]]));
 DATA.img=w;AURL={};for(let i=0;i<=ND;i++)rebuild(i);for(const e of document.images)if(m.has(e.src))e.src=m.get(e.src);
 if(self.caches){const c=await caches.open('old-phone');if(!await c.match(DATA.webp)){await c.add(DATA.webp);for(const q of await c.keys())if(!q.url.endsWith(DATA.webp))c.delete(q)}}}catch{}})}
