import sys,os; sys.path.insert(0,os.environ.get('HANDBOOK','../../skills/trip-handbook/template')+'/tools')
from layers import *
R='art/raw/'; C=R+'cut/'
save('aSky',up(R+'sky.png').convert('RGB'))
sea=Image.open(R+'sea.png').convert('RGB'); sea=sea.crop((0,0,sea.width,round(sea.height*.72))).resize((1920,430),Image.LANCZOS); save('aSea',sea,pos=(0,650))
place('aIsle',C+'islands.png',330,664,1180,1.4)
boat,k=place('aFerry',C+'ferry.png',650,806,620,1.6)
ref,(dx,dy)=reflect(boat,tint=(12,74,82),line=.97,h=150); place('aRef',ref,650+dx/k,806-boat.height/k+dy/k+ref.height/k,ref.width/k,k)
place('aOliveL',C+'olive-left.png',0,500,640,1.4)
place('aOliveR',C+'olive-right.png',0,1075,520,1.4)
