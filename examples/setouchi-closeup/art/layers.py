import sys,os; sys.path.insert(0,os.environ.get('HANDBOOK','../../skills/trip-handbook/template')+'/tools')
from layers import *
R='art/raw/'; O='../setouchi-storybook/art/raw/'; C=R+'cut/'; D=O+'cut/'
def sky(n,p): save(n,up(p).convert('RGB'))
def band(n,p,a,b,y,h): im=Image.open(p).convert('RGB'); save(n,im.crop((0,round(im.height*a),im.width,round(im.height*b))).resize((1920,h),Image.LANCZOS),pos=(0,y))
def night(p,k=(.5,.56,.8)): im=Image.open(p).convert('RGBA'); a=np.array(im).astype(float); w=np.clip((a[...,0]-a[...,2]-70)/90,0,1)[...,None]; a[...,:3]*=w+(1-w)*np.array(k); return Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA')
def day1():
    sky('gSky',O+'d1-sky.png'); band('gPond',O+'d1-pond.png',0,.72,690,390); place('gBank',C+'n1-back.png',330,712,940,1.4); place('gTea',C+'n1-tea.png',985,770,600,1.4)
    im,k=place('gBoat',C+'n1-boat.png',540,884,740,1.6); r,(dx,dy)=reflect(im,tint=(40,110,74),line=.94,h=120); place('gBoatRef',r,540+dx/k,884-im.height/k+dy/k+r.height/k,r.width/k,k)
    place('gPineL',C+'n1-pineL.png',0,384,400,1.6); place('gPineR',C+'n1-pineR.png',0,190,260,1.6)
def day2():
    sky('hSky',O+'d2-sky.png'); place('hHills',D+'d2-hills.png',370,740,1180,1.3); band('hRoad',O+'d2-road.png',0,1,730,520)
    place('hMill',C+'n2-mill.png',600,990,760,1.5); place('hSails',C+'n2-sails.png',706,798,600,1.4); place('hOliveL',C+'n2-oliveL.png',0,341,240,1.8); place('hOliveR',C+'n2-oliveR.png',0,203,160,1.8)
def day3():
    for n in ('dSky','dTerrace','dBike','dWheel','cRoad'): Image.open(f'../setouchi-storybook/lay/{n}.webp').save(f'lay/{n}.webp',quality=88,method=6)
    m=json.load(open('meta.json')); o=json.load(open('../setouchi-storybook/meta.json')); m.update({n:o[n] for n in ('dSky','dTerrace','dBike','dWheel','cRoad','aSky','aSea','aIsle','aFerry','aRef','aOliveL','aOliveR','mapArt')}); json.dump(m,open('meta.json','w'),indent=0)
    place('iLemonL',C+'n3-lemonL.png',0,210,160,1.6); place('iLemonR',C+'n3-lemonR.png',0,437,230,1.8)
def day4():
    sky('jSky',O+'d4-sky.png'); band('jPath',R+'n4-path.png',0,1,750,420); place('jStreet',night(C+'n4-street.png'),1030,800,560,1.4); place('jHouse',night(C+'n4-house.png'),430,925,780,1.35)
    place('jCat',C+'n4-cat.png',1010,925,300,1.8); place('jLamps',C+'n4-lamps.png',490,264,940,1.5)
def day5():
    sky('kSky',O+'d5-sky.png'); band('kSea',O+'sea.png',.42,.95,415,560); place('kBridge',C+'n5-bridge.png',560,690,800,1.5); w=np.array(Image.open(C+'n5-cabin.png').resize((1240,816),Image.LANCZOS))[:,10:-10]; place('kCabin',Image.fromarray(np.pad(w,((0,0),(115,115),(0,0)),mode='edge')),0,1080,1920,1)
    place('kCat',C+'n5-cat.png',500,1010,560,1.6); place('kGifts',C+'n5-gifts.png',1085,888,250,1.8)
for f in (sys.argv[1:] or ['day3','day1','day2','day4','day5']): globals()[f]()
