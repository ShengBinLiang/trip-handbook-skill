"""用法：python tools/film.py <輸出資料夾> <圖.png> <景:起秒:格距秒:格數[:z]> ..."""
import sys,io,os,pathlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from browser import page
if len(sys.argv)<4: sys.exit(__doc__)
U=pathlib.Path(sys.argv[1]).resolve().as_uri()+'/index.html'; out=sys.argv[2]
def row(a):
    i,t,d,n,*z=a.split(':'); i,n=int(i),int(n); t,d=float(t),float(d); R=[]
    with page(412,800,3 if z else 1.6,is_mobile=True,has_touch=True) as g:
        g.goto(U); g.wait_for_timeout(2300)
        if i: g.evaluate(f"openDay({i})"); g.wait_for_timeout(1900)
        g.evaluate("camera=()=>{};document.getAnimations().filter(a=>a.animationName==='popup').forEach(a=>a.finish())")
        for k in range(n):
            g.evaluate("t=>page(cur).querySelector('.scene').getAnimations({subtree:true}).forEach(a=>{if(a.animationName!=='popup'){a.pause();a.currentTime=t*1000}})",t+k*d); g.wait_for_timeout(50)
            R.append(Image.open(io.BytesIO(g.screenshot(clip=dict(x=95,y=165,width=240,height=227) if z else dict(x=0,y=60,width=412,height=390)))).convert('RGB').resize((330,312)))
    return R
with ThreadPoolExecutor(3) as ex: A=list(ex.map(row,sys.argv[3:]))
S=Image.new('RGB',(334*max(map(len,A)),316*len(A)))
for y,r in enumerate(A):
    for x,a in enumerate(r): S.paste(a,(x*334,y*316))
S.save(out); print(out,S.size)
