import sys,os; sys.path.insert(0,os.environ.get('HANDBOOK','../../skills/trip-handbook/template')+'/tools')
from layers import *
R='art/raw/'; C=R+'cut/'
def sky(n,p): save(n,up(R+p).convert('RGB'))
def band(n,p,a,b,y,h): im=Image.open(R+p).convert('RGB'); save(n,im.crop((0,round(im.height*a),im.width,round(im.height*b))).resize((1920,h),Image.LANCZOS),pos=(0,y))
def boat(n,src,x,bottom,w,wl,tint):
    im,k=place(n,C+src,x,bottom,w,1.6); r,(dx,dy)=reflect(im,tint=tint,line=wl,h=150); place(n+'Ref',r,x+dx/k,bottom-im.height/k+dy/k+r.height/k,r.width/k,k)
def unpink(p):
    a=np.array(Image.open(p).convert('RGBA')); r,g,b=[a[...,i].astype(int) for i in range(3)]; low=np.arange(a.shape[0])[:,None]>a.shape[0]*.5
    k=Image.fromarray((low&(b>g+8)&(r>g+20)&(b*2>r)).astype('uint8')*255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(15))
    a[...,3][(np.array(k)>0)&(b>g-4)&(b*2>r)&(r>g+8)]=0; return Image.fromarray(a)
def day1():
    sky('bSky','d1-sky.png'); band('bPond','d1-pond.png',0,.72,672,408); place('bBank',C+'d1-bank.png',400,684,1120,1.4); place('bBridge',C+'d1-bridge.png',560,700,400,1.6)
    boat('bBoat','d1-boat.png',650,806,620,.97,(40,110,74)); place('bPine',C+'d1-pine.png',0,460,700,1.4)
def day2():
    sky('cSky','d2-sky.png'); place('cHills',C+'d2-hills.png',370,716,1180,1.3); place('cMill',C+'d2-mill.png',1120,722,180,1.8); place('cSails',C+'d2-sails.png',1059.5,701,300,1.6)
    band('cRoad','d2-road.png',0,1,690,560); place('cBus',C+'d2-bus.png',670,824,580,1.6)
def day3():
    sky('dSky','d3-sky.png'); place('dTerrace',C+'d3-terrace.png',340,712,1240,1.3); place('dBike',unpink(C+'d3-bike.png'),714,791,492,1.6); place('dWheel',C+'d3-wheel.png',719,812,146,1.8)
def atlas(): im=Image.open(R+'map-full.png').convert('RGB'); w=round(im.height*1000/620); save('mapArt',im.crop(((im.width-w)//2,0,(im.width+w)//2,im.height)).resize((1500,930),Image.LANCZOS),pos=(0,0))
def day4():
    sky('eSky','d4-sky.png'); band('eSea','d4-sea.png',0,.72,668,412); place('eTown',C+'d4-town.png',400,680,1120,1.4); boat('eBoat','d4-boat.png',760,756,380,.97,(10,40,66))
    place('ePier',C+'d4-pier.png',330,912,1100,1.4); place('eCat',C+'d4-cat.png',660,816,250,1.8)
def day5():
    sky('fSky','d5-sky.png'); band('fSea','sea.png',.42,.82,730,350); place('fBridge',C+'d5-bridge.png',480,748,960,1.6); place('fPlane',C+'d5-plane.png',620,606,680,1.8)
    place('fCloudA',C+'d5-cloud.png',60,822,420,1.4); place('fCloudB',C+'d5-cloud.png',960,800,320,1.4)
for f in (sys.argv[1:] or ['day1','day2','day3','day4','day5','atlas']): globals()[f]()
