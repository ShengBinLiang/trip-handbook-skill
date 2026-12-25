const FOX={x:960,y:838,hip:[960,754],J:{Head:[968,612],ArmF:[1012,672],ArmB:[924,680],Tail:[930,738],Scarf:[960,632],ScarfT:[916,638]},hand:[868,712],
 sole:[[-26,74],[-20,87],[42,87],[52,82],[55,74]],wheel:[[-71,132],[-58,139],[-45,132]],ground:838+5};
const WALK=1.08;
const PACE=Math.sin(27*RAD)*84*4/WALK;
POSE.foxWalk={sec:WALK*4,n:120,f:t4=>{
 const t=t4*4,leg=(p,dy)=>legWalk(p,{A:27,S:FOX.sole,len:89+dy,lift:17});
 const b={x:1.4*sin(2*t,.4),y:5.5*cos(2*t,.9),r:1.6+.7*sin(2*t,.3),sy:1-.028*cos(2*t,.9),sx:1+.018*cos(2*t,.9)},on=hang(FOX.hip,b),J=FOX.J;
 const w=tr([[0,.15],[.07,1],[.56,1],[.68,0],[.9,0],[1,.15]],t4),armB=on(J.ArmB,3+4*sin(t,.7)),h=hang(J.ArmB,armB)(FOX.hand);
 const H=on(J.Head,-1.2+1.1*sin(2*t,1.5)+3*sin(t4,.4)),cs={x:h.x,y:h.y,r:0};
 for(let k=0;k<14;k++)cs.r=clamp(cs.r+(FOX.ground-FOX.hand[1]-cs.y-low(FOX.wheel,cs.r))*-.6,-9,9);
 return {LegF:leg(t,0),LegB:leg(t+.5,0),Coat:b,ArmB:armB,Case:cs,
  Head:{...H,y:H.y+3.6*cos(2*t,2.1),sy:1-.016*cos(2*t,1.5),sx:1+.01*cos(2*t,1.5)},ArmF:on(J.ArmF,(1-w)*(34+13*sin(t,2.6))+w*(-80+16*sin(t4*10,.5))),
  Scarf:on(J.Scarf),ScarfT:{...on(J.ScarfT,-2+6*sin(2*t,2.1)+4*sin(t,.9)),k:5*sin(2*t,3),sx:1+.06*sin(2*t,1.4)},
  Tail:{...on(J.Tail,-3+6.5*sin(t,1.3)+3.2*sin(2*t,2.4)),k:3.4*sin(t,2.1),sx:1+.02*sin(2*t,2)}}}};
const FOXPARTS=[['Tail','foxTail'],['ScarfT','foxScarfT'],['Case','foxCase'],['LegB','foxLegB'],['LegF','foxLegF'],['Coat','foxCoat'],['ArmB','foxArmB'],['Scarf','foxScarf'],['Head','foxHead'],['ArmF','foxArmF']];
const shadow=(x,y,w)=>`<i class="sh" style="left:calc(50% + ${x-960-w/2}*var(--u));top:${u(y-12)};width:${u(w)};height:${u(24)}"></i>`;
const foxWalk=()=>puppet('foxWalk',FOXPARTS,at(960),shadow(948,842,230));
