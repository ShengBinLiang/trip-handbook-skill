"""用法：python tools/cut.py <圖.png> <輸出夾> <名稱[,名稱2,...]> [--ink] [--leafy]"""
import sys,os
import numpy as np
from PIL import Image,ImageFilter
sys.stdout.reconfigure(encoding='utf-8')
def key(p,ink=None,leafy=False):
    a=np.array(Image.open(p).convert('RGB')).astype(float); e=np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3),a[:,:6].reshape(-1,3),a[:,-6:].reshape(-1,3)]); z=np.minimum(e[:,0],e[:,2])-e[:,1]
    if (z>150).mean()<=.08: e=a[::4,::4].reshape(-1,3); z=np.minimum(e[:,0],e[:,2])-e[:,1]
    bg=np.median(e[z>150] if (z>150).mean()>.08 else e,0)
    if min(bg[0],bg[2])-bg[1]<150: sys.exit(f'{p} 的背景不是洋紅色，請重畫')
    em=np.minimum(e[:,0],e[:,2])-e[:,1]; em=em[em>.7*(min(bg[0],bg[2])-bg[1])]; full=np.percentile(em,1)*.97; t=np.clip((np.minimum(a[...,0],a[...,2])-a[...,1]-6)/(full-6),0,1)
    near=np.array(Image.fromarray(((t>.6)*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)))>0; t=t if leafy else np.where(near,t,0)
    if leafy: d=np.minimum(a[...,0],a[...,2])-a[...,1]; t=np.where(t>.04,np.maximum(t,np.clip((d+60)/(full+60),0,1)),t)
    c=(a-t[...,None]*bg)/np.maximum(1-t,.06)[...,None] if ink is None else a.copy()
    if leafy: w=np.array(Image.fromarray(((t>.6)*255).astype('uint8')).filter(ImageFilter.MaxFilter(15)))>0; x=np.where(w,np.maximum(np.minimum(c[...,0],c[...,2])-c[...,1],0),0); c[...,0]-=x; c[...,2]-=x
    if ink is not None: c[t>.02]=ink
    o=np.dstack([c.clip(0,255),255*(1-t)]); o[t>.9]=0; return Image.fromarray(o.astype('uint8'),'RGBA')
def label(m,g=5):
    s=m[:m.shape[0]//g*g,:m.shape[1]//g*g].reshape(m.shape[0]//g,g,-1,g).any((1,3)); L=np.zeros(s.shape,int); n=0
    for y,x in zip(*np.nonzero(s)):
        if L[y,x]: continue
        n+=1; q=[(y,x)]; L[y,x]=n
        while q:
            i,j=q.pop()
            for u in range(max(0,i-1),min(s.shape[0],i+2)):
                for v in range(max(0,j-1),min(s.shape[1],j+2)):
                    if s[u,v] and not L[u,v]: L[u,v]=n; q.append((u,v))
    return L,n
def trim(im,pad=2):
    b=im.getchannel('A').point(lambda v:255*(v>60)).filter(ImageFilter.MedianFilter(3)).getbbox(); return im.crop((max(0,b[0]-pad),max(0,b[1]-pad),min(im.width,b[2]+pad),min(im.height,b[3]+pad)))
def cut(p,out,names,ink=None,g=5,leafy=False):
    im=key(p,ink,leafy); os.makedirs(out,exist_ok=True)
    if len(names)==1: o=trim(im); o.save(f'{out}/{names[0]}.png'); print(names[0],o.size); return
    a=np.array(im); L,n=label(a[...,3]>40,g); B=[]
    for k in range(1,n+1):
        y,x=np.nonzero(L==k)
        if len(y)*g*g>=900: B.append((y.min()*g,x.min()*g,y.max()*g+g,x.max()*g+g,k))
    B.sort(); rows=[]
    for b in B:
        if rows and b[0]<np.mean([(r[0]+r[2])/2 for r in rows[-1]]): rows[-1].append(b)
        else: rows.append([b])
    B=[b for r in rows for b in sorted(r,key=lambda b:b[1])]
    if len(B)!=len(names): sys.exit(f'{p} 切出 {len(B)} 件，名稱有 {len(names)} 個：{[tuple(int(v) for v in b[:4]) for b in B]}')
    for b,nm in zip(B,names):
        big=np.kron(L==b[4],np.ones((g,g),bool)); m=np.zeros(a.shape[:2],bool); m[:big.shape[0],:big.shape[1]]=big; o=a.copy(); o[~m]=0; o=trim(Image.fromarray(o)); o.save(f'{out}/{nm}.png'); print(nm,o.size)
if __name__=='__main__':
    A=[x for x in sys.argv[1:] if x not in('--ink','--leafy')]
    if len(A)!=3: sys.exit(__doc__)
    cut(A[0],A[1],A[2].split(','),(35,24,21) if '--ink' in sys.argv else None,leafy='--leafy' in sys.argv)
