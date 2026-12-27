const TAU=Math.PI*2,sin=(a,d=0)=>Math.sin(TAU*a-d),cos=(a,d=0)=>Math.cos(TAU*a-d),RAD=Math.PI/180;
const mstyle=document.createElement('style');document.head.append(mstyle);const MKF={};let U1=0;
function kf(name,n,f,unit=1){if(MKF[name])return;MKF[name]=[n,f,unit];if(U1)mstyle.append(rule(name))}
// 第一次排版先取樣旅程的姿勢。旋轉只重算 px，不重跑腳步與關節。
function fitMotion(h){
 const w=h/1080;if(!w||w===U1)return;
 if(!U1)for(const k in POSE)motion(k);
 U1=w;mstyle.textContent=Object.keys(MKF).map(rule).join('');
}
function rule(name){
 const [n,f,unit]=MKF[name],m=typeof unit==='number'?unit*U1:parseFloat(unit),v=q=>(q*m).toFixed(4)+'px';let s='';
 for(let i=0;i<=n;i++){const {x=0,y=0,r=0,k=0,sx=1,sy=1,o}=f(i/n);s+=`${(i/n*100).toFixed(2)}%{transform:translate(${v(x)},${v(y)}) rotate(${r.toFixed(2)}deg) skewY(${k.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})${o==null?'':';opacity:'+o}}`}
 return `@keyframes ${name}{${s}}\n`;
}
const tr=(K,t)=>{let i=1;while(i<K.length-1&&K[i][0]<t)i++;const [a,p]=K[i-1],[b,q]=K[i],z=clamp((t-a)/(b-a||1),0,1);return p+(q-p)*z*z*(3-2*z)};
const low=(P,r)=>Math.max(...P.map(([x,y])=>x*Math.sin(r*RAD)+y*Math.cos(r*RAD)));
const hang=(h,b)=>(p,r=0)=>{const x=(p[0]-h[0])*(b.sx||1),y=(p[1]-h[1])*(b.sy||1),c=Math.cos(b.r*RAD),s=Math.sin(b.r*RAD);return {x:h[0]+b.x+x*c-y*s-p[0],y:h[1]+b.y+x*s+y*c-p[1],r:b.r+r}};
function legWalk(p,{A,S,len,lift}){p=(p%1+1)%1;let th,up=0;
 if(p<.5)th=Math.asin(Math.sin(A*RAD)*(1-4*p))/RAD;
 else{const s=2*p-1,v=-1.5*A;th=-A*(2*s**3-3*s**2+1)+v*(s**3-2*s**2+s)+A*(3*s**2-2*s**3)+v*(s**3-s**2);up=lift*Math.sin(Math.PI*s)}
 return {x:0,y:len-low(S,-th)-up,r:-th}}
const POSE={},MOVE={};
function motion(mode,unit=1){const id=mode+(unit===1?'':String(unit).replace(/\W/g,'_')),P=POSE[mode];if(!MOVE[id]){MOVE[id]=1;const F=Array.from({length:P.n+1},(_,i)=>P.f(i/P.n));for(const n in F[0])kf(id+'-'+n,P.n,t=>F[Math.round(t*P.n)][n],unit)}return n=>`animation:${id}-${n} ${P.sec}s linear infinite`}
const puppet=(mode,parts,o=at(960),extra='')=>{const mv=motion(mode),one=(k,n)=>M[n]?`<i style="${box(n,o)};transform-origin:${M[n][4]}% ${M[n][5]}%;${mv(k)}">${im(n)}</i>`:'';
 return `<i class="puppet ${mode}">${extra}${parts.map(([k,n])=>one(k,'o_'+n)).join('')}${parts.map(([k,n])=>one(k,n)).join('')}</i>`};
const strip=o=>`<i class="strip" style="--w:${o.w};--t:${o.t}s">${[-1,0,1].map(k=>`<i style="left:${u(k*o.w)};right:auto;width:100%">${o.items.map(n=>`<i style="${box(n,at(960))}">${im(n)}</i>`).join('')}</i>`).join('')}</i>`;

kf('bob',32,t=>({x:5*sin(t,.8),y:-8+8*cos(t)+2.6*sin(t*2,.7),r:2.4*sin(t,.35)+.8*sin(t*2,1)}));
kf('hover',24,t=>({y:-6+8*sin(t),x:3*sin(t,1.4)}));
kf('float',24,t=>({y:-9*sin(t),x:5*sin(t,1.2),sx:1+.014*sin(t,.6),sy:1-.018*sin(t,.6)}));
kf('row',40,t=>{const b=(a,p)=>{const q=(t-a+1)%1;return p*Math.exp(-q*9)*Math.sin(q*TAU*5)};const y=b(.05,4.5)+b(.55,3);return {y,r:b(.08,.9)-b(.58,.7),sy:1-y*.004}});
kf('swell',48,t=>({y:4*sin(t)+1.6*sin(t*2,.9),r:1.1*sin(t,1.1)+.4*sin(t*3,.3)}));
kf('sway',32,t=>({r:3.2*sin(t)+.9*sin(t*2,.9),k:1.6*sin(t,1)}));
kf('nod',36,t=>{const h=t>.12&&t<.34?16*(1-((t-.23)/.11)**2):0,k=tr([[0,0],[.08,1],[.12,0],[.34,0],[.38,1.1],[.45,-.45],[.53,.18],[.6,0],[1,0]],t);return {y:-h,r:-h*.28+.6*sin(t),sy:1-.05*k,sx:1+.035*k}});
kf('steam',24,t=>({x:9*sin(t*1.5),y:-120*t,r:7*sin(t*1.5,.8),sx:.55+.6*t,sy:.6+.55*t,o:+(.95*Math.min(1,t*5)*(1-t)**.8).toFixed(3)}));
kf('jet',40,t=>{const q=Math.min(1,t/.62),e=q*q*.45+q*.55,X=z=>-1050+2050*z,Y=z=>330-760*Math.max(0,(z-.18)/.82)**1.7,d=Math.atan2(Y(e+.02)-Y(e),X(e+.02)-X(e))/RAD;return {x:X(e),y:Y(e),r:d*.75+4,sx:.7+.55*e,sy:.7+.55*e}});
kf('breathe',24,t=>({sy:1+.011*sin(t),sx:1-.004*sin(t)}));
