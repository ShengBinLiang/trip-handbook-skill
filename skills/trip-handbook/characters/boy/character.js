const HERO={bag:'back',tail:'Body',dangle:'Bag',sec:.96,A:29,H:84,lift:19,bob:6,lean:2.4,roll:0,down:30,up:-50,wag:3,shade:[-4,210],
 hip:[0,-84],hand:[-88,-118],J:{Head:[8,-226],ArmF:[52,-166],ArmB:[-34,-166],Tail:[-30,-206],Neck:[0,-206],Dangle:[-130,-104],Bag:[-70,-128]},
 sole:[[-26,74],[-20,87],[42,87],[52,82],[55,74]]};
const PACE=Math.sin(HERO.A*RAD)*HERO.H*4/HERO.sec;
POSE.heroWalk={sec:HERO.sec*4,n:120,f:t4=>{
 const {J,hip,hand,roll,bob}=HERO,t=t4*4,leg=p=>legWalk(p,{A:HERO.A,S:HERO.sole,len:HERO.H+5,lift:HERO.lift});
 const b={x:1.4*sin(2*t,.4)+roll*.9*sin(t,.2),y:bob*cos(2*t,.9),r:HERO.lean+.7*sin(2*t,.3)+roll*sin(t,.2),sy:1-.005*bob*cos(2*t,.9),sx:1+.003*bob*cos(2*t,.9)},on=hang(hip,b);
 const w=tr([[0,.15],[.07,1],[.56,1],[.68,0],[.9,0],[1,.15]],t4),armB=on(J.ArmB,3+4*sin(t,.7)),h=hang(J.ArmB,armB)(hand);
 const head=on(J.Head,-1.2-roll*.55*sin(t,.5)+1.1*sin(2*t,1.5)+3*sin(t4,.4)),H={...head,y:head.y+.65*bob*cos(2*t,2.1),sy:1-.016*cos(2*t,1.5),sx:1+.01*cos(2*t,1.5)};
 const bag={roll(){const c={x:h.x,y:h.y,r:0};for(let k=0;k<14;k++)c.r=clamp(c.r+(5-hand[1]-c.y-low(HERO.wheel,c.r))*-.6,-9,9);return c},
  hand:()=>({x:h.x,y:h.y,r:5*sin(t,1.6)}),back:()=>{const c=on(J.Bag,1.6*sin(2*t,1.7));return {...c,y:c.y+.35*bob*cos(2*t,2)}}}[HERO.bag]();
 const tie=HERO.bag==='back'&&HERO.dangle==='Bag'?hang(J.Bag,bag):on,tail=HERO.tail==='Head'?hang(J.Head,H):on;
 return {LegF:leg(t),LegB:leg(t+.5),Body:b,ArmB:armB,Bag:bag,Head:H,ArmF:on(J.ArmF,(1-w)*(HERO.down+13*sin(t,2.6))+w*(HERO.up+16*sin(t4*10,.5))),
  Neck:on(J.Neck),Dangle:{...tie(J.Dangle,-2+6*sin(2*t,2.1)+4*sin(t,.9)),k:5*sin(2*t,3),sx:1+.06*sin(2*t,1.4)},
  Tail:{...tail(J.Tail,-3+HERO.wag*(sin(t,1.3)+.5*sin(2*t,2.4))),k:.5*HERO.wag*sin(t,2.1),sx:1+.02*sin(2*t,2)}}}};
const HEROPARTS=[['Tail','heroTail'],['ArmB','heroArmB'],['LegB','heroLegB'],['LegF','heroLegF'],['Body','heroBody'],['Neck','heroNeck'],['Dangle','heroDangle'],['Bag','heroBag'],['Head','heroHead'],['ArmF','heroArmF']];
const shadow=(x,y,w)=>`<i class="sh" style="left:calc(50% + ${x-960-w/2}*var(--u));top:${u(y-12)};width:${u(w)};height:${u(24)}"></i>`;
const heroWalk=()=>puppet('heroWalk',HEROPARTS,at(960),shadow(960+HERO.shade[0],842,HERO.shade[1]));
