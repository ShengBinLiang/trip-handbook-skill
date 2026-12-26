"""用法（在專案資料夾裡跑）：python tools/prompts.py page | check"""
import sys,os,json,html,glob
sys.stdout.reconfigure(encoding='utf-8')
SRC='art/prompts.json'; EXT=('.png','.jpg','.jpeg','.webp'); esc=html.escape
def load():
    if not os.path.exists(SRC): sys.exit(f'找不到 {SRC}')
    D=json.load(open(SRC,encoding='utf-8')); seen=set()
    for x in D:
        for k in ('file','name','prompt'):
            if not x.get(k): sys.exit(f'有一筆缺少 {k}：{x}')
        if x['file'] in seen: sys.exit(f'檔名重複：{x["file"]}')
        seen.add(x['file'])
    return D
def found(n): return next((f'art/raw/{n}{e}' for e in EXT if os.path.exists(f'art/raw/{n}{e}')),None)
CSS="""*{box-sizing:border-box}body{margin:0;background:#f6f1e7;color:#2b2a26;font:17px/1.7 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif}main{max-width:760px;margin:auto;padding:28px 18px 80px}h1{font-size:28px;margin:0 0 10px}
.how{background:#fff;border-radius:16px;padding:16px 20px 16px 40px;margin:0 0 24px}article{background:#fff;border-radius:16px;padding:18px 20px;margin:0 0 16px}article.ok{opacity:.55}h2{font-size:19px;margin:0}.ref{margin:8px 0 0;color:#a3431f;font-weight:600}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f6f1e7;border-radius:10px;padding:12px 14px;font:14px/1.6 ui-monospace,Consolas,monospace;max-height:180px;overflow:auto}
.row{display:flex;gap:14px;align-items:center;flex-wrap:wrap}button{min-height:46px;padding:0 22px;border:0;border-radius:12px;background:#17402f;color:#fff;font:600 16px/1 inherit;font-family:inherit;cursor:pointer}label{display:flex;gap:8px;align-items:center;min-height:46px;cursor:pointer}input{width:22px;height:22px}"""
JS="""const K='prompts:'+location.pathname,S=JSON.parse(localStorage.getItem(K)||'{}'),C=document.querySelectorAll('article'),N=()=>{document.querySelector('#n').textContent=[...C].filter(a=>a.classList.contains('ok')).length};
C.forEach(a=>{const c=a.querySelector('input'),b=a.querySelector('button'),t=a.querySelector('pre').textContent,set=()=>{a.classList.toggle('ok',c.checked);N()};if(S[a.id])c.checked=true;set();c.onchange=()=>{S[a.id]=c.checked;localStorage.setItem(K,JSON.stringify(S));set()};
b.onclick=async()=>{try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();document.execCommand('copy');x.remove()}b.textContent='已複製';setTimeout(()=>b.textContent='複製提示詞',1600)}});"""
def page():
    D=load(); os.makedirs('art/raw/inbox',exist_ok=True); A=''
    for i,x in enumerate(D,1):
        done=' checked' if found(x['file']) else ''; ref=f'<p class="ref">先附上參考圖：{esc(x["ref"])}</p>' if x.get('ref') else ''
        A+=f'<article id="{esc(x["file"])}"><h2>{i}. {esc(x["name"])}</h2>{ref}<pre>{esc(x["prompt"])}</pre><div class="row"><button type="button">複製提示詞</button><label><input type="checkbox"{done}>這張存好了</label></div></article>\n'
    H=f"""<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>生圖提示詞</title><style>{CSS}</style><main><h1>要生的圖，共 {len(D)} 張</h1>
<ol class="how"><li>打開你喜歡的生圖工具，比例選 16:9 橫幅。</li><li>按「複製提示詞」貼過去，一次生一張。有寫參考圖的，先附上再生。</li><li>挑喜歡的那張下載，不要用螢幕截圖。桃紅色的底是正常的，之後會自動去掉。</li><li>把圖全部放進專案的 <b>art/raw/inbox</b> 資料夾，檔名不用改。</li><li>回去跟 AI 說「圖放好了」。</li></ol>
<p>已存好 <b id="n">0</b> 張，共 {len(D)} 張</p>{A}</main><script>{JS}</script></html>"""
    open('art/prompts.html','w',encoding='utf-8',newline='\n').write(H); print(f'art/prompts.html 共 {len(D)} 張')
def check():
    from PIL import Image
    D=load(); bad=0
    for x in D:
        p=found(x['file'])
        if not p: print(f'缺 {x["file"]}（{x["name"]}）'); bad+=1; continue
        w,h=Image.open(p).size; E=[]
        if abs(w/h-16/9)>.06: E.append('比例不是 16:9')
        if w<1200: E.append('太小，寬度至少 1200')
        if E: print(f'{p} {w}x{h}：'+'、'.join(E)); bad+=1
    rd=lambda f:open(f,'rb').read(); used={rd(f) for f in glob.glob('art/raw/*') if f.lower().endswith(EXT)}
    I=[f for f in glob.glob('art/raw/inbox/*') if f.lower().endswith(EXT) and rd(f) not in used]
    if I: print(f'inbox 有 {len(I)} 張沒用到，看看是不是漏掉的：'+'、'.join(map(os.path.basename,I)))
    print(f'{len(D)-bad} / {len(D)} 張可以用'); sys.exit(bad>0)
if __name__=='__main__':
    if sys.argv[1:]==['page']: page()
    elif sys.argv[1:]==['check']: check()
    else: sys.exit(__doc__)
