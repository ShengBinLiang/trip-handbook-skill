let aid=0;
const AL=DATA.album,AW=AL.size[0],AH=AL.size[1];
const CELL=AL.pins.map(([x,y],i)=>{let P=[[0,0],[AW,0],[AW,AH],[0,AH]];AL.pins.forEach(([a,b],j)=>{if(i===j)return;const nx=a-x,ny=b-y,c=(a*a+b*b-x*x-y*y)/2,f=p=>p[0]*nx+p[1]*ny-c,Q=[];P.forEach((p,k)=>{const q=P[(k+1)%P.length],u1=f(p),u2=f(q);if(u1<=0)Q.push(p);if(u1<0&&u2>0||u1>0&&u2<0){const t=u1/(u1-u2);Q.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});P=Q});return P});
const jag=(p,q)=>{const f=p[0]<q[0]||p[0]===q[0]&&p[1]<q[1],[a,b]=f?[p,q]:[q,p],edge=(a[0]===b[0]&&(a[0]===0||a[0]===AW))||(a[1]===b[1]&&(a[1]===0||a[1]===AH)),L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(edge||L<150)return [q];const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,r=Math.min(44,L*.13),m=L/2,K=[[m-r*.55,0],[m-r*.5,r*.35],[m-r*.95,r*.95],[m-r*.6,r*1.65],[m,r*1.9],[m+r*.6,r*1.65],[m+r*.95,r*.95],[m+r*.5,r*.35],[m+r*.55,0]].map(([s,t])=>[a[0]+ux*s-uy*t,a[1]+uy*s+ux*t]);return [...(f?K:K.reverse()),q]};
const PIECE=CELL.map(P=>{const pts=[P[0]];P.forEach((p,k)=>pts.push(...jag(p,P[(k+1)%P.length])));return 'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z'});
const BOXC=CELL.map(P=>{const x=P.map(p=>p[0]),y=P.map(p=>p[1]),a=Math.max(0,Math.min(...x)-60),b=Math.max(0,Math.min(...y)-60);return [a,b,Math.min(AW,Math.max(...x)+60)-a,Math.min(AH,Math.max(...y)+60)-b]});
const stopsLeft=d=>DAYS[d][6].filter((_,k)=>!S[`s${d}_${k}`]).length,gotDay=d=>!stopsLeft(d),gotAll=()=>DAYS.map((_,d)=>gotDay(d));
let AURL={};
const aurl=n=>AURL[n]||=(()=>{const [h,b]=DATA.img[n].split(','),s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:h.slice(5).split(';')[0]}))})();
const artBase=()=>AL.art?`<image href="${aurl(AL.art)}" width="${AW}" height="${AH}" preserveAspectRatio="xMidYMid slice"/>`:PIECE.map((p,d)=>{const [x,y,w,h]=BOXC[d],id='ar'+aid++;return `<clipPath id="${id}"><path d="${p}"/></clipPath><g clip-path="url(#${id})"><rect width="${AW}" height="${AH}" fill="${PAL[d+1][0]}"/><image href="${aurl('t'+(d+1))}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></g>`}).join('');
const routeP=()=>{const p=AL.pins;let s=`M${p[0][0]} ${p[0][1]}`;for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],k=(i%2?1:-1)*.16;s+=`Q${((a+c)/2-(d-b)*k).toFixed(0)} ${((b+d)/2+(c-a)*k).toFixed(0)} ${c} ${d}`}return s};
function albumArt(got,fresh=-1){
 const all=got.every(Boolean),id='al'+aid++;
 return `<svg class="album${fresh>=0?' fresh':''}" viewBox="0 0 ${AW} ${AH}" aria-hidden="true"><g>${artBase()}</g>${got.map((g,d)=>g&&d!==fresh?'':`<path class="${d===fresh?'peel':''}" d="${PIECE[d]}" fill="#f3ead8" fill-opacity=".82" stroke="#cbbda3" stroke-width="3"/>`).join('')}
 ${all&&fresh<0?'':PIECE.map(p=>`<path d="${p}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`).join('')}
 <path d="${routeP()}" fill="none" stroke="${all?PAL[0][2]:'#8d7f68'}" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 22"/>
 ${AL.pins.map(([x,y,n],d)=>{const g=got[d];return `<g transform="translate(${x} ${y})"><g class="${d===fresh?'land':''}"><circle r="50" fill="#fff" stroke="${g?PAL[d+1][2]:'#8d7f68'}" stroke-width="8" ${g?'':'stroke-dasharray="14 12"'}/>${g?at2(-32,-32,1,STK[STKI[d+1]]):`<text y="18" text-anchor="middle" font-size="50" font-weight="900" fill="#75684f" style="font-family:var(--f)">${dt(d).getUTCDate()}</text>`}<g transform="translate(0 78)"><rect x="${-(n.length*21+18)}" y="-25" width="${n.length*42+36}" height="54" rx="27" fill="${g?PAL[d+1][1]:'#fffaf0'}"/><text y="15" text-anchor="middle" font-size="38" font-weight="900" fill="${g?'#fff':'#5b503d'}" style="font-family:var(--f)">${esc(n)}</text></g></g></g>`}).join('')}</svg>`;
}
function pieceHTML(d){
 const n=stopsLeft(d),T0n=DAYS[d][6].length,[x,y,w,h]=BOXC[d],f=(T0n-n)/T0n,name=esc(AL.pins[d][2]),id='pc'+aid++;
 return `<button class="piece${n?'':' got'}" data-page="0" data-album="1"><svg viewBox="${x-6} ${y-6} ${w+12} ${h+12}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${PIECE[d]}"/></clipPath></defs><path d="${PIECE[d]}" fill="#f3ead8"/><g clip-path="url(#${id})"><g>${artBase()}</g><rect x="${x}" y="${y}" width="${w}" height="${(h*(1-f)).toFixed(0)}" fill="#f3ead8" fill-opacity=".82"/></g><path d="${PIECE[d]}" fill="none" stroke="var(--d)" stroke-width="12" stroke-linejoin="round" ${n?'stroke-dasharray="4 26" stroke-linecap="round"':''}/></svg><span><strong>${n?`再 ${n} 站，點亮「${name}」`:`點亮「${name}」了`}</strong><small>${n?'每打勾一站，這塊地圖就多一點顏色':gotAll().every(Boolean)?`${esc(AL.title)}完成了`:'點這裡看整張地圖'}</small></span></button>`;
}
function albumHTML(){
 const g=gotAll(),n=g.filter(Boolean).length;
 return `<div class="block" id="album"><h3>${esc(AL.title)}</h3><p class="cnt">${n===ND?'整張都亮了，旅程完成！':`走完一天點亮一塊，現在 ${n} / ${ND}`}</p><div class="atlas" style="aspect-ratio:${AW}/${AH}">${albumArt(g)}${AL.pins.map(([x,y],d)=>`<button style="left:${(x/AW*100).toFixed(2)}%;top:${(y/AH*100).toFixed(2)}%" data-page="${d+1}" aria-label="${dstr(d)}，${esc(AL.pins[d][2])}，${g[d]?'已點亮':'還沒點亮'}"></button>`).join('')}</div></div>`;
}
function award(d){
 $('#award')?.remove();const g=gotAll(),all=g.every(Boolean);
 $('#app').insertAdjacentHTML('beforeend',`<button id="award" style="${vars(d+1)}" aria-label="關閉"><b>${all?'整張地圖完成！':`點亮「${esc(AL.pins[d][2])}」！`}</b>${albumArt(g,d)}<small>${all?`${zh(ND)}天都走完了`:`還有 ${g.filter(x=>!x).length} 塊`}</small></button>`);
 const a=$('#award'),end=()=>{a.classList.add('bye');setTimeout(()=>a.remove(),300)};a.onclick=e=>{e.stopPropagation();end()};
 [[.2,.4],[.8,.4],[.5,.25]].forEach(([x,y],i)=>setTimeout(()=>confetti(innerWidth*x,innerHeight*y,all?120:60,1.3),700+i*190));setTimeout(end,all?5200:3400);
}
