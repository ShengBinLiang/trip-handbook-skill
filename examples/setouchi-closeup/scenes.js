const MADE={mill,bike};
const S1=at(960),GO='--a:-740;--b:740;--t:52s;--dl:-23s',DRIFT='--a:-46;--b:46;--t:14s;--dl:-7s',HANG='--ox:20%;--oy:0%';
const SC=[
{rise:2,thumb:['aSky','aIsle','aSea','aFerry'],layers:[['aSky',S1,-.4],'#',['aIsle',S1,-.12],['aSea',at(1010),-.12],['aRef',S1,.12,'sail',GO,'shim'],['aFerry',S1,.12,'sail',GO,'swell'],['aOliveL',L(-150,.9,-250),.45,'sway','--ox:0%;--oy:0%'],['aOliveR',R(-96,1),.5]]},
{rise:2,layers:[['gSky',S1,-.4],['gBank',S1,-.2],'#',['gPond',S1,-.1],['gTea',S1,-.06],['gBoatRef',S1,.14,'','','shim'],['gBoat',S1,.14,'swell'],['gPineL',L(-60,1,-30),.45,'sway',HANG],['gPineR',R(-60,1,-30),.5,'sway',HANG]],thumb:['gSky','gBank','gPond','gTea','gBoat']},
{rise:2,layers:[['hSky',S1,-.4],['hHills',S1,-.2],'#',['hRoad',S1,.02],['mill',0,.04],['hOliveL',L(-40,1,-30),.45,'sway',HANG],['hOliveR',R(-20,1,-30),.5,'sway',HANG]],thumb:['hSky','hRoad','hMill','hSails']},
{rise:2,layers:[['dSky',S1,-.4],'#',['dTerrace',S1,-.12],['cRoad',S1,.04],['bike',0,.1],['iLemonL',L(-10,1,-30),.45,'sway',HANG],['iLemonR',R(-10,1,-30),.5,'sway',HANG]],thumb:['dSky','dTerrace','cRoad','dWheel','dBike']},
{rise:2,layers:[['jSky',S1,-.4],'#',['jStreet',S1,-.12],['jPath',S1,.02],['jHouse',S1,.02],['jCat',S1,.2,'breathe'],['jLamps',S1,.45,'sway','--ox:50%;--oy:0%']],thumb:['jSky','jStreet','jPath','jHouse','jCat']},
{rise:2,layers:[['kSky',S1,-.4],['kSea',S1,-.34],['kBridge',S1,-.3],'#',['kCabin',S1,.02],['kGifts',S1,.1],['kCat',S1,.2,'breathe']],thumb:['kSky','kSea','kBridge','kCabin','kCat']}];
