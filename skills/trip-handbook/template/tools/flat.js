const fs=require('fs'),INK='#231815',META={},keep=new Set;
const n1=v=>+(+v).toFixed(1);
const st=(w=9,c=INK)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const path=(d,fill='none',w=9,c=INK)=>`<path d="${d}" fill="${fill}" ${w?st(w,c):''}/>`;
const rect=(x,y,w,h,r=0,fill='#fff',sw=9)=>`<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}" ${sw?st(sw):''}/>`;
const circle=(x,y,r,fill='#fff',sw=9)=>`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}" ${sw?st(sw):''}/>`;
const oval=(x,y,a,b,fill='#fff',sw=9)=>`<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(a)}" ry="${n1(b)}" fill="${fill}" ${sw?st(sw):''}/>`;
const line=(d,w=9,c=INK)=>path(d,'none',w,c);
const g=(t,s)=>`<g transform="${t}">${s}</g>`,put=(x,y,s,k=1,r=0)=>g(`translate(${n1(x)} ${n1(y)}) scale(${k})${r?` rotate(${r})`:''}`,s);
function layer(name,b,s,pivot){const [x,y,w,h]=b;fs.mkdirSync('lay',{recursive:true});
 fs.writeFileSync(`lay/${name}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${s}</svg>`);
 META[name]=[x,y,w,h,...(pivot?[n1((pivot[0]-x)/w*100),n1((pivot[1]-y)/h*100)]:[])];keep.add(name)}
const halo=(s,w=34)=>{const re=(c,k)=>s.replace(/<(path|rect|circle|ellipse)([^>]*?)\/>/g,(m,t,a)=>{const sw=+(/stroke-width="([\d.]+)"/.exec(a)||[0,0])[1];const line=/fill="none"/.test(a);return `<${t}${a.replace(/ (fill|stroke|stroke-width|stroke-linejoin|stroke-linecap|opacity)="[^"]*"/g,'')} fill="${line?'none':c}" stroke="${c}" stroke-width="${sw+k}" stroke-linejoin="round" stroke-linecap="round"/>`});return re('#fff',w)};
function finish(){for(const f of fs.readdirSync('lay')){const m=/^(.+)\.svg$/.exec(f);if(m&&!keep.has(m[1])&&!/^t\d+$/.test(m[1]))fs.unlinkSync('lay/'+f)}
 fs.writeFileSync('meta.json',JSON.stringify(META,null,0).replace(/\],/g,'],\n'));console.log('程式畫好',keep.size,'層')}
const rand=s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296);
const cloud=(x,y,k=1,fill='#fff',shade='#cfe0ff')=>put(x,y,path('M-92 30Q-122 28-120 0-116-26-86-24-76-62-36-58-8-86 30-60 62-70 76-34 112-36 116-4 116 30 86 30Z',fill)+line('M-70 12H-20M6 12H26',7,shade),k);
const pine=(x,y,k=1,c='#1f8a6d',snow=true)=>put(x,y,rect(-9,-34,18,36,3,'#7a4a2b')+[[0,72,62],[-46,60,56],[-88,46,50]].map(([dy,w,h])=>path(`M0 ${-h-30+dy}L${w} ${-26+dy}Q0 ${-8+dy} ${-w} ${-26+dy}Z`,c)+(snow?path(`M0 ${-h-30+dy}L${w*.52} ${-26-h*.46+dy}Q${w*.3} ${-14-h*.4+dy} ${w*.14} ${-26-h*.4+dy}Q${-w*.12} ${-8-h*.4+dy} ${-w*.26} ${-26-h*.38+dy}Q${-w*.4} ${-18-h*.4+dy} ${-w*.52} ${-26-h*.46+dy}Z`,'#fff'):'')).join(''),k);
module.exports={INK,st,path,rect,circle,oval,line,g,put,layer,halo,finish,rand,cloud,pine,n1};
