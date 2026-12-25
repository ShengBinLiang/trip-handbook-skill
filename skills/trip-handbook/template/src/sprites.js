const PET=(a,b)=>`<path d="M32 4Q58 16 52 40 44 60 32 58 20 60 12 40 6 16 32 4Z" fill="${a}"/><path d="M32 58Q26 34 32 12M32 50Q22 38 20 24M32 50q10-12 12-26" ${N} stroke="${b}" stroke-width="2.6" stroke-linecap="round"/><path d="M18 26q2-10 9-14" ${N} stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
const LEAF=(a,b)=>`<path d="M32 62V44" stroke="${b}" stroke-width="4" stroke-linecap="round"/><path d="M32 3l6 12 9-5-1 13 14 1-9 9 5 11-15-1-9 9-9-9-15 1 5-11-9-9 14-1-1-13 9 5Z" fill="${a}" stroke="${b}" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 48V16M32 40L17 27M32 40l15-13" ${N} stroke="${b}" stroke-width="2.2" stroke-linecap="round"/>`;
const SPSRC={bubble:`<circle cx="32" cy="32" r="28" fill="#dff8ff" fill-opacity=".25" stroke="#fff" stroke-width="3"/><path d="M14 29q3-12 14-15" ${N} stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
lantern:`<circle cx="32" cy="32" r="31" fill="#ffb84d" opacity=".22"/><rect x="18" y="14" width="28" height="34" rx="9" fill="#ff9d4a" stroke="#8f3a13" stroke-width="2"/><path d="M18 25h28M18 37h28" stroke="#ffe3a0" stroke-width="2"/><rect x="25" y="9" width="14" height="6" rx="2" fill="#8f3a13"/>`,
star:`<path d="M32 3q3 26 29 29-26 3-29 29-3-26-29-29 26-3 29-29Z" fill="#fff"/>`,
p0:PET('#ff7b6b','#d9452f'),p1:PET('#ffd0c2','#f08f78'),p2:PET('#ffb27a','#e07a35'),q0:PET('#ff9ec4','#e85f94'),q1:PET('#ffd3e3','#f58db3'),q2:PET('#fff0f5','#ffadc8'),l0:LEAF('#e9b52e','#a8730f'),l1:LEAF('#9ac54c','#5d8a22'),l2:LEAF('#ee8b38','#a94e12')};
const SPR={};
function sprite(name,src,die){
 const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=144;const g=c.getContext('2d');
  if(die){for(let a=0;a<20;a++)g.drawImage(im,8+Math.cos(a*.314)*6,8+Math.sin(a*.314)*6,128,128);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,144,144);g.globalCompositeOperation='source-over'}
  g.drawImage(im,8,8,128,128);SPR[name]=c};
 im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64">${src}</svg>`);
}
for(const k in SPSRC)sprite(k,SPSRC[k]);for(const n of new Set(DATA.cfg?.toss?.flat()))sprite('toss-'+n,STK[n],true);
const TOSS=i=>DATA.cfg.toss[i];
const BOOTPL=`<g transform="translate(-62 -62) scale(2)"><g transform="rotate(20 32 32)">${pl()}</g></g>`;
