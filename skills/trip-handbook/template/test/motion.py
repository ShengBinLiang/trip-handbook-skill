"""用法：python test/motion.py <輸出資料夾> <圖.png> [第幾景 ...]"""
import sys,os,pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tools'))
from browser import launch
if len(sys.argv)<3: sys.exit(__doc__)
U=pathlib.Path(sys.argv[1]).resolve().as_uri()+'/index.html'; out=sys.argv[2]; pick=[int(x) for x in sys.argv[3:]]; rows=[]
POP="document.getAnimations().filter(a=>a.animationName==='popup')"
with sync_playwright() as p:
    b=launch(p)
    for w,h in((412,800),(360,680)):
        g=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True).new_page(); g.goto(U); g.wait_for_timeout(2300)
        for i in pick or range(g.evaluate("ND")+1):
            g.evaluate(f"(()=>{{jumping=true;setCur({i});mount();pager.style.scrollSnapType='none';pager.scrollLeft={i}*pager.clientWidth;pager.style.scrollSnapType='';onX();jumping=false;arrive(true)}})()"); g.wait_for_timeout(60); r=[]
            shot=lambda:(g.wait_for_timeout(70),g.screenshot(path=out+'.tmp.png'),r.append(Image.open(out+'.tmp.png').convert('RGB').crop((0,0,w,int(h*.62))).resize((230,int(h*.62*230/w)))))
            g.evaluate(POP+".forEach(a=>a.pause())")
            for ms in(260,400,560): g.evaluate(POP+f".forEach(a=>a.currentTime={ms})"); shot()
            g.evaluate(POP+".forEach(a=>a.finish())")
            for q in(.2,.4,.6,.8): g.evaluate(f"page({i}).querySelector('.scene').getAnimations({{subtree:true}}).forEach(a=>{{const t=a.effect.getComputedTiming();if(a.animationName!=='popup'&&t.duration>5000){{a.pause();a.currentTime=t.delay+t.duration*{q}}}}})"); shot()
            rows.append(r)
    b.close()
os.remove(out+'.tmp.png'); H=max(x.height for r in rows for x in r)+6; S=Image.new('RGB',(7*236,H*len(rows)))
for y,r in enumerate(rows):
    for x,a in enumerate(r): S.paste(a,(x*236,y*H))
S.save(out); print(out,S.size)
