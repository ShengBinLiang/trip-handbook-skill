const MADE={heroWalk,strip};
const S1=at(960),ST=(items,w,t,z)=>['strip',{items,w,t},z];
const SC=[
{rise:3,thumb:['sky','sun','hills','grass','heroTail','heroBag','heroLegB','heroLegF','heroBody','heroArmB','heroNeck','heroHead','heroArmF'],layers:[['sky',S1,-.4],['sun',S1,-.32,'hover'],'#',['hills',S1,-.14],ST(['treeA','house','treeB'],1400,30,.02),['grass',S1,.1],['heroWalk',0,.12],ST(['tuftA','tuftB','tuftC'],1400,1400/PACE,.12)]},
{rise:3,layers:[['sky1',S1,-.4],['sun',S1,-.32,'hover'],'#',['hills1',S1,-.14],ST(['treeA','house','treeB'],1400,10,.02),['rail',S1,.08],['train',S1,.1,'row']]},
{rise:3,layers:[['sky2',S1,-.4],['cloud',S1,-.3,'float'],'#',['island',S1,-.14],['sea',S1,.06],['boat',S1,.12,'swell']]}];
