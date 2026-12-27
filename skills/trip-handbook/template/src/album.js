let aid=0;
const AL=DATA.album,AW=AL.size[0],AH=AL.size[1];
const CELL=AL.pins.map(([x,y],i)=>{let P=[[0,0],[AW,0],[AW,AH],[0,AH]];AL.pins.forEach(([a,b],j)=>{if(i===j)return;const nx=a-x,ny=b-y,c=(a*a+b*b-x*x-y*y)/2,f=p=>p[0]*nx+p[1]*ny-c,Q=[];P.forEach((p,k)=>{const q=P[(k+1)%P.length],u1=f(p),u2=f(q);if(u1<=0)Q.push(p);if(u1<0&&u2>0||u1>0&&u2<0){const t=u1/(u1-u2);Q.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});P=Q});return P});
const jag=(p,q)=>{const f=p[0]<q[0]||p[0]===q[0]&&p[1]<q[1],[a,b]=f?[p,q]:[q,p],edge=(a[0]===b[0]&&(a[0]===0||a[0]===AW))||(a[1]===b[1]&&(a[1]===0||a[1]===AH)),L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(edge||L<150)return [q];const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,r=Math.min(44,L*.13),m=L/2,K=[[m-r*.55,0],[m-r*.5,r*.35],[m-r*.95,r*.95],[m-r*.6,r*1.65],[m,r*1.9],[m+r*.6,r*1.65],[m+r*.95,r*.95],[m+r*.5,r*.35],[m+r*.55,0]].map(([s,t])=>[a[0]+ux*s-uy*t,a[1]+uy*s+ux*t]);return [...(f?K:K.reverse()),q]};
const PIECE=CELL.map(P=>{const pts=[P[0]];P.forEach((p,k)=>pts.push(...jag(p,P[(k+1)%P.length])));return 'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z'});
const BOXC=CELL.map(P=>{const x=P.map(p=>p[0]),y=P.map(p=>p[1]),a=Math.max(0,Math.min(...x)-60),b=Math.max(0,Math.min(...y)-60);return [a,b,Math.min(AW,Math.max(...x)+60)-a,Math.min(AH,Math.max(...y)+60)-b]});
const PIC=AL.kind==='picture',BOOK2=AL.kind==='book',VEIL=PIC?.96:.82;
let AURL={};
const aurl=n=>AURL[n]||=(()=>{const [h,b]=DATA.img[n].split(','),s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:h.slice(5).split(';')[0]}))})();
const artBase=()=>AL.art?`<image href="${aurl(AL.art)}" width="${AW}" height="${AH}" preserveAspectRatio="xMidYMid slice"/>`:PIECE.map((p,d)=>{const [x,y,w,h]=BOXC[d],id='ar'+aid++;return `<clipPath id="${id}"><path d="${p}"/></clipPath><g clip-path="url(#${id})"><rect width="${AW}" height="${AH}" fill="${PAL[d+1][0]}"/><image href="${aurl('t'+(d+1))}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></g>`}).join('');
const routeP=()=>{const p=AL.pins;let s=`M${p[0][0]} ${p[0][1]}`;for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],k=(i%2?1:-1)*.16;s+=`Q${((a+c)/2-(d-b)*k).toFixed(0)} ${((b+d)/2+(c-a)*k).toFixed(0)} ${c} ${d}`}return s};
function albumArt({got,all},fresh=-1){
 const id='al'+aid++;
 return `<svg class="album${fresh>=0?' fresh':''}" viewBox="0 0 ${AW} ${AH}" aria-hidden="true"><g>${artBase()}</g>${got.map((g,d)=>g&&d!==fresh?'':`<path class="${d===fresh?'peel':''}" d="${PIECE[d]}" fill="#f3ead8" fill-opacity="${VEIL}" stroke="#cbbda3" stroke-width="3"/>`).join('')}
 ${all&&fresh<0?'':PIECE.map(p=>`<path d="${p}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`).join('')}
 ${PIC?'':`<path d="${routeP()}" fill="none" stroke="${all?PAL[0][2]:'#8d7f68'}" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 22"/>`}
 ${AL.pins.map(([x,y,n],d)=>{const g=got[d];if(PIC&&g)return '';return `<g transform="translate(${x} ${y})"><g class="${d===fresh?'land':''}"><circle r="50" fill="#fff" stroke="${g?PAL[d+1][2]:'#8d7f68'}" stroke-width="8" ${g?'':'stroke-dasharray="14 12"'}/>${g?at2(-32,-32,1,STK[STKI[d+1]]):`<text y="18" text-anchor="middle" font-size="50" font-weight="900" fill="#75684f" style="font-family:var(--f)">${dt(d).getUTCDate()}</text>`}${PIC?'':`<g transform="translate(0 78)"><rect x="${-(n.length*21+18)}" y="-25" width="${n.length*42+36}" height="54" rx="27" fill="${g?PAL[d+1][1]:'#fffaf0'}"/><text y="15" text-anchor="middle" font-size="38" font-weight="900" fill="${g?'#fff':'#5b503d'}" style="font-family:var(--f)">${esc(n)}</text></g>`}</g></g>`}).join('')}</svg>`;
}
const SEAL=['<circle cx="60" cy="60" r="52" IN/><circle cx="60" cy="60" r="43" TH/>',
 `<path d="M${Array.from({length:24},(_,i)=>{const r=i%2?48:56,a=i*Math.PI/12;return (60+r*Math.sin(a)).toFixed(1)+' '+(60-r*Math.cos(a)).toFixed(1)}).join('L')}Z" IN/><circle cx="60" cy="60" r="40" TH/>`,
 '<rect x="10" y="14" width="100" height="92" rx="14" IN/><rect x="18" y="22" width="84" height="76" rx="8" TH/>',
 '<path d="M60 5L109 32V88L60 115 11 88V32Z" IN/><path d="M60 16L99 38V82L60 104 21 82V38Z" TH/>'];
const TILT=[-7,5,-3,8,-5,3,-9,6];
function seal(d,k,fresh=-1){
 const s=DAYS[d][6][k],on=gotStop(d,k),c=on?PAL[d+1][k%2?2:1]:'#b9a98c',t=dt(d);
 return `<span class="seal${on?' on':''}"><svg viewBox="0 0 120 120" aria-hidden="true"><g class="${fresh>=0?'press':''}" style="--w:${fresh>0?fresh*.16:0}s"><g transform="rotate(${on?TILT[(d*3+k)%8]:0} 60 60)">${on?SEAL[(d+k)%4].replace(/IN/,`fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="5" stroke-linejoin="round"`).replace(/TH/,`fill="none" stroke="${c}" stroke-width="2"`):`<circle cx="60" cy="60" r="50" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="9 9"/>`}
 <g transform="translate(${on?'36 26':'33 33'}) scale(${on?2:2.25})" fill="none" stroke="${c}" stroke-width="${on?2:1.6}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[s[3]]}"/></g>${on?`<text x="60" y="92" text-anchor="middle" font-size="17" font-weight="900" fill="${c}" style="font-family:var(--f)">${t.getUTCMonth()+1}.${t.getUTCDate()}</text>`:''}</g></g></svg><small>${esc(s[1])}</small></span>`}
const seals=(d,fresh)=>`<span class="seals">${DAYS[d][6].map((_,k)=>seal(d,k,fresh==='all'?k+1:fresh===k?0:-1)).join('')}</span>`;
const leaf=(d,fresh)=>`<span class="leaf"><b style="color:${PAL[d+1][1]}">${dstr(d)}<em>${DAYS[d][0]}</em></b>${seals(d,fresh)}</span>`;
function pieceHTML(d,fresh=-1){
 const {total,left,count,done}=dayProgress(d);
 if(BOOK2)return `<button class="piece book${done?' got':''}" data-page="0" data-album="1"><span><strong>${done?'今天這一頁蓋滿了':`今天蓋了 ${count} / ${total} 個章`}</strong><small>${done?'點這裡翻整本':'每打勾一站，就蓋一個章'}</small></span>${seals(d,fresh)}</button>`;
 const [x,y,w,h]=BOXC[d],f=count/total,name=esc(AL.pins[d][2]),id='pc'+aid++;
 return `<button class="piece${done?' got':''}" data-page="0" data-album="1"><svg viewBox="${x-6} ${y-6} ${w+12} ${h+12}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${PIECE[d]}"/></clipPath></defs><path d="${PIECE[d]}" fill="#f3ead8"/><g clip-path="url(#${id})"><g>${artBase()}</g><rect x="${x}" y="${y}" width="${w}" height="${(h*(1-f)).toFixed(0)}" fill="#f3ead8" fill-opacity="${VEIL}"/></g><path d="${PIECE[d]}" fill="none" stroke="var(--d)" stroke-width="12" stroke-linejoin="round" ${!done?'stroke-dasharray="4 26" stroke-linecap="round"':''}/></svg><span><strong>${PIC?!done?`再 ${left} 站，多拼上一塊`:'今天這一塊拼好了':!done?`再 ${left} 站，點亮「${name}」`:`點亮「${name}」了`}</strong><small>${!done?PIC?'每打勾一站，就多看到一點':'每打勾一站，這塊地圖就多一點顏色':tripProgress().all?`${esc(AL.title)}完成了`:PIC?'點這裡看整張畫':'點這裡看整張地圖'}</small></span></button>`;
}
function albumHTML(){
 const progress=tripProgress(),{got,all,count,checkedStops,totalStops}=progress;
 if(BOOK2)return `<div class="block" id="album"><h3>${esc(AL.title)}</h3><p class="cnt">${all?'整本都蓋滿了，旅程完成！':`去過的地方蓋一個章，現在 ${checkedStops} / ${totalStops}`}</p><div class="leaves">${DAYS.map((_,d)=>`<button data-page="${d+1}">${leaf(d)}</button>`).join('')}</div></div>`;
 return `<div class="block" id="album"><h3>${esc(AL.title)}</h3><p class="cnt">${all?PIC?'整張畫拼好了，旅程完成！':'整張都亮了，旅程完成！':`走完一天${PIC?'拼上':'點亮'}一塊，現在 ${count} / ${ND}`}</p><div class="atlas" style="aspect-ratio:${AW}/${AH}">${albumArt(progress)}${AL.pins.map(([x,y],d)=>`<button style="left:${(x/AW*100).toFixed(2)}%;top:${(y/AH*100).toFixed(2)}%" data-page="${d+1}" aria-label="${dstr(d)}，${esc(AL.pins[d][2])}，${got[d]?'已點亮':'還沒點亮'}"></button>`).join('')}</div></div>`;
}
function award(d){
 $('#award')?.remove();const progress=tripProgress(),{all,count}=progress;
 $('#app').insertAdjacentHTML('beforeend',`<button id="award" class="th" style="${vars(d+1)}" aria-label="關閉"><b>${BOOK2?all?'整本集滿了！':'今天這一頁集滿了！':PIC?all?'整張畫完成！':'又拼上一塊！':all?'整張地圖完成！':`點亮「${esc(AL.pins[d][2])}」！`}</b>${BOOK2?leaf(d,'all'):albumArt(progress,d)}<small>${all?`${zh(ND)}天都走完了`:`還有 ${ND-count} ${BOOK2?'頁':'塊'}`}</small></button>`);
 const a=$('#award');thm(a,TH);const end=()=>{a.classList.add('bye');setTimeout(()=>a.remove(),300)};a.onclick=e=>{e.stopPropagation();end()};
 [[.2,.4],[.8,.4],[.5,.25]].forEach(([x,y],i)=>setTimeout(()=>confetti(innerWidth*x,innerHeight*y,all?120:60,1.3),700+i*190));setTimeout(end,all?5200:3400);
}
// 每天各等最後一次勾滿 700 ms。取消只撤掉當天還沒開始的演出。
const pendingAwards=new Map();
function updateAlbum({d,k,on,done,dayChanged}){
 if(dayChanged){
  clearTimeout(pendingAwards.get(d));
  pendingAwards.delete(d);
  if(done)pendingAwards.set(d,setTimeout(()=>{pendingAwards.delete(d);award(d)},700));
 }
 const pc=$('.piece',page(d+1));if(pc)pc.outerHTML=pieceHTML(d,on?k:-1);
 if(BOOK2&&$('#album'))$('#album').outerHTML=albumHTML();
}
