"""用法：python build.py <專案資料夾> <輸出資料夾>"""
import re,json,base64,os,sys,subprocess,io,hashlib
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.stdout.reconfigure(encoding='utf-8')
if len(sys.argv)<3: sys.exit(__doc__)
E=os.path.dirname(os.path.abspath(__file__)); P=os.path.abspath(sys.argv[1]); O=os.path.abspath(sys.argv[2])
if not os.path.exists(P+'/data.js'): sys.exit(f'{P} 裡沒有 data.js')
os.chdir(P); os.makedirs('pack',exist_ok=True); os.makedirs(O,exist_ok=True); os.makedirs('lay',exist_ok=True)
rd=lambda p:open(p,encoding='utf-8').read(); eng=lambda f:rd(f'{E}/src/{f}'); own=lambda f:rd(f)+'\n' if os.path.exists(f) else ''
b64=lambda x:base64.b64encode(x).decode(); sha=lambda x:hashlib.sha1(x).hexdigest()
def node(*a):
    r=subprocess.run(['node',*a],capture_output=True,encoding='utf-8')
    if r.returncode: sys.exit(r.stderr)
    return r.stdout
os.environ['HANDBOOK']=E
if os.path.exists('art/draw.js'): print(node('art/draw.js').strip())
j=json.loads(node(f'{E}/normalize.js',P)); D=j['data']; T=D['trip']; META=json.load(open('meta.json')); D['meta']={n:META[n] for n in j['names']}
lay=lambda n:next((f'lay/{n}.{x}' for x in('svg','webp') if os.path.exists(f'lay/{n}.{x}')),f'lay/{n}.webp')
vec=all(lay(n).endswith('.svg') for n in j['names'])
def flat(k,crop):
    x0,y0,w0,h0=crop
    if vec:
        s=''
        for n in j['thumb'][k]: x,y,w,h=META[n][:4]; s+=re.sub(r'<svg ',f'<svg x="{x}" y="{y}" width="{w}" height="{h}" ',re.sub(r'(<svg[^>]*?) width="[^"]*" height="[^"]*"',r'\1',rd(lay(n)),count=1),count=1)
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {w0} {h0}" width="{w0}" height="{h0}">{s}</svg>'
    c=Image.new('RGB',(1920,1080),D['cfg']['pal'][k][0])
    for n in j['thumb'][k]: x,y,w,h=map(round,META[n][:4]); a=Image.open(lay(n)).convert('RGBA').resize((w,h)); c.paste(a,(x,y),a)
    return c.crop((x0,y0,x0+w0,y0+h0))
for k in range(1,len(D['days'])+1):
    if vec: open(f'lay/t{k}.svg','w',encoding='utf-8',newline='\n').write(flat(k,(560,100,800,900)))
    else: flat(k,(560,100,800,900)).resize((240,270),Image.LANCZOS).save(f'lay/t{k}.webp',quality=84,method=6)
names=j['names']+[f't{k}' for k in range(1,len(D['days'])+1)]
WMAX=json.load(open('widths.json')) if os.path.exists('widths.json') else {}
def enc(n,kind):
    raw=open(lay(n),'rb').read()
    if lay(n).endswith('.svg'): return 'data:image/svg+xml;base64,'+b64(raw)
    w=WMAX.get(n,1000 if n==D['album'].get('art') else 1500 if META.get(n,[0,0,0])[2]>1800 else 9999); f=f"pack/{sha(raw+f'{w},{kind},{n}'.encode())[:12]}.{kind}"
    if not os.path.exists(f):
        a=Image.open(io.BytesIO(raw)); a=a.resize((w,round(a.height*w/a.width)),Image.LANCZOS) if a.width>w else a
        o=io.BytesIO(); a.save(o,'AVIF',quality=54,speed=4) if kind=='avif' else a.save(o,'WEBP',quality=74,method=6,alpha_quality=62)
        q=f+'.tmp'; open(q,'wb').write(o.getvalue()); os.replace(q,f)
    raw=open(f,'rb').read()
    if len(raw)<100: sys.exit(f'圖檔是空的：{f}（{n}），刪掉它再建置一次')
    return f'data:image/{kind};base64,'+b64(raw)
with ThreadPoolExecutor(6) as ex:
    D['img']=dict(zip(names,ex.map(lambda n:enc(n,'avif'),names))); old=None if vec else json.dumps(dict(zip(names,ex.map(lambda n:enc(n,'webp'),names))),separators=(',',':'))
if old: D['webp']=f"webp-{sha(old.encode())[:8]}.json"
SC=rd('scenes.js'); SC+='' if 'const MADE' in SC else 'const MADE={};\n'
app=eng('app.js').replace('/*ART*/',eng('icons.js')+eng('art.js')+own('stickers.js')+eng('sprites.js'),1).replace('/*SCENES*/',eng('motion.js')+own('character.js')+SC,1).replace('/*ALBUM*/',eng('album.js'),1); sh=eng('shell.html')
open('pack/check.js','w',encoding='utf-8').write('const DATA={};'+app); node('--check','pack/check.js')
css=eng('style.css')+(eng('theme-flat.css') if T.get('look')=='flat' else '')+own('style.css')
js=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
out=sh
for k,v in(('/*TITLE*/',T['title']),('/*SHORT*/',T['short']),('/*THEME*/',D['cfg']['pal'][0][1]),('/*LINKS*/','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-180.png">'),('/*CSS*/',css),('/*DATA*/',js(D)),('/*JS*/',app),('/*LICENSE*/',f"<!-- {T.get('credits','')} -->")): out=out.replace(k,v,1)
for x in os.listdir(O):
    if re.fullmatch(r'webp-[0-9a-f]{8}\.json',x): os.remove(f'{O}/{x}')
w=lambda f,s:open(f'{O}/{f}','w',encoding='utf-8',newline='\n').write(s)
if old: w(D['webp'],old)
w('index.html',out)
def icon():
    if os.path.exists('icon.png'): return Image.open('icon.png').convert('RGB')
    a=flat(0,(560,150,800,800))
    if not vec: return a
    f=f'pack/icon-{sha(a.encode())[:12]}.png'
    if not os.path.exists(f):
        sys.path.insert(0,E+'/tools'); from browser import page
        with page(512,512) as g: g.set_content(f'<style>*{{margin:0}}svg{{width:512px;height:512px;display:block}}</style>{a}'); g.screenshot(path=f)
    return Image.open(f).convert('RGB')
ico=icon()
for z in(512,180): ico.resize((z,z),Image.LANCZOS).quantize(200,dither=Image.Dither.FLOYDSTEINBERG).save(f'{O}/icon-{z}.png',optimize=True)
w('manifest.webmanifest',js({"name":T['title'],"short_name":T['short'],"start_url":"./","scope":"./","display":"standalone","background_color":D['cfg']['pal'][0][0],"theme_color":D['cfg']['pal'][0][1],"icons":[{"src":f"icon-{z}.png","sizes":f"{z}x{z}","type":"image/png"} for z in(180,512)]}))
w('sw.js',"""const P='%s-',C=P+'%s',F=['./','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const fresh=async()=>{const n=await fetch('./',{cache:'no-cache'});if(!n.ok||n.redirected)return;const t=await n.clone().text();if(!t.includes('</html>'))return;const c=await caches.open(C),o=await c.match('./');if(!o||await o.text()!==t)await c.put('./',n)};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const nav=e.request.mode==='navigate';e.respondWith(caches.match(nav?'./':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));if(nav)e.waitUntil(fresh().catch(()=>{}))});
"""%(T['key'].split('.v')[0],sha(out.encode())[:8]))
w('_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n/sw.js\n  Cache-Control: no-cache\n')
print('用不到的圖層：',sorted(n for n in META if n not in names) or '無'); print('全部向量，沒有用到點陣圖' if vec else '含點陣圖層'); print('完成',O,os.path.getsize(O+'/index.html')//1024,'KB')
