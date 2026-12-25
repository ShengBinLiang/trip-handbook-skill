import json,os,glob,re,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
ROOT=os.getcwd().replace('\\','/')+'/'
os.makedirs(ROOT+'lay',exist_ok=True)
def save(name,im,q=86,pos=None):
    f=ROOT+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else {}
    if pos is None:
        bb=im.getchannel('A').point(lambda v:255*(v>10)).getbbox() if im.mode=='RGBA' else (0,0)+im.size
        im=im.crop(bb); pos=bb[:2]
    im.save(ROOT+f'lay/{name}.webp',quality=q,method=6,alpha_quality=90); m[name]=[int(pos[0]),int(pos[1]),im.width,im.height]
    json.dump(m,open(f,'w'),indent=0); print(name,m[name],os.path.getsize(ROOT+f'lay/{name}.webp')//1024,'KB')
def up(p): return Image.open(p).convert('RGBA').resize((1920,1080),Image.LANCZOS)
def place(name,p,x,bottom,w,dens=1.5,q=88,joint=None):
    im=Image.open(p).convert('RGBA') if isinstance(p,str) else p; h=im.height*w/im.width; k=min(dens,im.width/w); im=im.resize((round(w*k),round(h*k)),Image.LANCZOS)
    f=ROOT+'meta.json'; m=json.load(open(f)) if os.path.exists(f) else {}; im.save(ROOT+f'lay/{name}.webp',quality=q,method=6,alpha_quality=92)
    m[name]=[round(x,1),round(bottom-h,1),round(w,1),round(h,1)]+([round((joint[0]-x)/w*100,1),round((joint[1]-bottom+h)/h*100,1)] if joint else []); json.dump(m,open(f,'w'),indent=0); print(name,m[name],os.path.getsize(ROOT+f'lay/{name}.webp')//1024,'KB'); return im,k
def reflect(boat,tint=(24,120,126),line=.9,h=130):
    W,H=boat.size; wl=int(H*line); a=np.array(boat.transpose(Image.FLIP_TOP_BOTTOM)).astype(float)[H-wl:]
    o=np.zeros((h,W,4)); src=np.linspace(0,a.shape[0]*.86,h)
    for y in range(h): o[y]=np.roll(a[int(src[y])],int(round((2+y*.05)*np.sin(y*.62)+1.5*np.sin(y*.23))),0)
    o[...,3]*=np.linspace(.62,0,h)[:,None]; o[...,:3]=o[...,:3]*.62+np.array(tint)*.38
    Z=Image.new('RGBA',(W+160,h+16),(0,0,0,0)); Z.alpha_composite(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA'),(80,6))
    d=Image.new('RGBA',Z.size,(0,0,0,0)); g=ImageDraw.Draw(d)
    for a0,a1,y,w,al in((.08,.3,8,5,200),(.24,.52,11,4,170),(.45,.82,9,5,200),(.72,1,12,4,180),(0,.18,21,4,130),(.3,.65,28,3,110)):
        g.line([(x,y+2.2*np.sin(x*.07)) for x in range(int(a0*Z.width),int(a1*Z.width),4)],fill=(226,250,244,al),width=w)
    Z.alpha_composite(d.filter(ImageFilter.GaussianBlur(.8))); return Z,(-80,wl-6)
def clean(prefix):
    f=ROOT+'meta.json'; m=json.load(open(f)); gone=[n for n in m if n.startswith(prefix)]
    for n in gone: del m[n]
    for x in [ROOT+f'lay/{n}.webp' for n in gone]+[x for x in glob.glob(ROOT+'lay/t*.webp') if re.fullmatch(r't\d+\.webp',os.path.basename(x))]:
        if os.path.exists(x): os.remove(x)
    json.dump(m,open(f,'w'),indent=0); print('已刪',gone)
if __name__=='__main__':
    if sys.argv[1:2]==['clean'] and len(sys.argv)==3: clean(sys.argv[2])
    else: sys.exit('用法（在專案資料夾裡跑）：layers.py clean <圖層前綴>')
