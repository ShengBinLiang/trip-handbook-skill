const MADE={mill,bike,strip};
const S1=at(960),GO='--a:-740;--b:740;--t:52s;--dl:-23s',ROW='--a:-720;--b:720;--t:64s;--dl:-29s';
const SC=[
{rise:2,thumb:['aSky','aIsle','aSea','aFerry'],layers:[['aSky',S1,-.4],'#',['aIsle',S1,-.12],['aSea',at(1010),-.12],['aRef',S1,.12,'sail',GO,'shim'],['aFerry',S1,.12,'sail',GO,'swell'],['aOliveL',L(-150,.9,-250),.45,'sway','--ox:0%;--oy:0%'],['aOliveR',R(-96,1),.5]]},
{rise:2,layers:[['bSky',S1,-.4],'#',['bBank',S1,-.12],['bPond',S1,-.1],['bBridge',S1,-.1],['bBoatRef',S1,.12,'sail',ROW,'shim'],['bBoat',S1,.12,'sail',ROW,'swell'],['bPine',L(-190,.8,-150),.45,'sway','--ox:0%;--oy:10%']],thumb:['bSky','bBank','bPond','bBridge','bBoat']},
{rise:2,layers:[['cSky',S1,-.4],'#',['cHills',S1,-.12],['mill',0,-.06],['cRoad',S1,.04],['cBus',S1,.1,'sail','--a:-760;--b:760;--t:17s;--dl:-7.6s','row']],thumb:['cSky','cHills','cMill','cSails','cRoad','cBus']},
{rise:2,layers:[['dSky',S1,-.4],'#',['dTerrace',S1,-.12],['cRoad',S1,.04],['bike',0,.1]],thumb:['dSky','dTerrace','cRoad','dWheel','dBike']},
{rise:2,layers:[['eSky',S1,-.4],'#',['eTown',S1,-.12],['eSea',S1,-.1],['eBoatRef',S1,-.04,'sail',ROW,'shim'],['eBoat',S1,-.04,'sail',ROW,'swell'],['ePier',S1,.08],['eCat',S1,.08,'breathe']],thumb:['eSky','eTown','eSea','ePier','eCat']},
{rise:2,layers:[['fSky',S1,-.4],'#',['fSea',S1,-.14],['fBridge',S1,-.12],['fPlane',S1,.1,'hover'],['strip',{items:['fCloudA','fCloudB'],w:1500,t:26},.2]],thumb:['fSky','fSea','fBridge','fPlane']}];
