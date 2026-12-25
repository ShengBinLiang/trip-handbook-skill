"""用法：python test/check.py <輸出資料夾> [pixel|s25|trip|offline ...]"""
import sys,os,socket,subprocess,time,json
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tools'))
from browser import launch
if len(sys.argv)<2: sys.exit(__doc__)
sys.stdout.reconfigure(encoding='utf-8'); DIST=os.path.abspath(sys.argv[1])
if not os.path.exists(DIST+'/index.html'): sys.exit(f'{DIST} 裡沒有 index.html，先建置')
SIZE={'pixel':(412,800,2.625),'s25':(360,680,3)}
AUDIT="""()=>{const o=[],v=document.querySelector('.view:not([hidden])'),r=tab==='trip'?page(cur):v;if(r.scrollWidth>r.clientWidth+1)o.push('橫向溢出');
 for(const e of r.querySelectorAll('button,a,input,select')){const b=e.getBoundingClientRect();if(b.width&&(b.height<44||b.width<44)&&e.type!=='file')o.push('太小 '+(e.textContent||e.id).slice(0,12)+Math.round(b.width)+'x'+Math.round(b.height))}
 for(const e of r.querySelectorAll('h1,h2,h3,p,span,small,strong,b')){if(e.closest('.scene,.hs,#dish'))continue;const b=e.getBoundingClientRect();if(b.width&&(b.right>innerWidth+1||b.left<-1))o.push('跑出畫面 '+e.textContent.slice(0,14));if(parseFloat(getComputedStyle(e).fontSize)<13)o.push('字太小 '+e.textContent.slice(0,9))}
 return [...new Set(o)].slice(0,12)}"""
SHEETS="""async()=>{const bad=/undefined|\\[object|NaN|null/,B=document.querySelector('#body');const t=async(n,f,c)=>{for(let i=0;i<c;i++){await f(i);if(bad.test(B.textContent))return n+i}};
 return await t('預約',openBk,BOOK.length)||await t('美食',openFood,FOOD.length)||await t('花費',openCost,COSTS.length)||await t('下車點',openMap,MAPS.length)||await t('飯店',openHotel,HOTELS.length)||await t('航班',openFlight,FL.length)||true}"""
BROKEN="[...document.images].filter(i=>i.src&&i.complete&&!i.naturalWidth).length"
class Serve:
    def __enter__(s):
        k=socket.socket(); k.bind(('127.0.0.1',0)); port=k.getsockname()[1]; k.close()
        s.p=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--bind','127.0.0.1','-d',DIST],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); s.url=f'http://127.0.0.1:{port}/'
        for _ in range(50):
            try: socket.create_connection(('127.0.0.1',port),.2).close(); break
            except OSError: time.sleep(.1)
        return s
    def stop(s): s.p.kill(); s.p.wait()
    def __exit__(s,*a): s.stop()
def run(kind):
    out=[]; ok=lambda n,v:out.append(('OK  ' if v is True else 'FAIL')+f' {kind} {n}'+('' if v is True else f' → {v}'))
    w,h,dpr=SIZE.get(kind,SIZE['pixel'])
    with Serve() as sv,sync_playwright() as p:
        b=launch(p); c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr if kind in SIZE else 1,is_mobile=True,has_touch=True,reduced_motion='reduce' if kind=='s25' else 'no-preference')
        g=c.new_page(); g.set_default_timeout(6000); g.set_default_navigation_timeout(30000); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:300])); E=g.evaluate; W=g.wait_for_timeout
        if kind=='trip':
            g.goto(sv.url); W(1500); d=min(1,E("ND")-1); ms=E(f"D0+{d}*864e5+T0[{d}][0]*6e4-TRIP.tz*36e5+36e5"); g.close(); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e)[:300])); E=g.evaluate; W=g.wait_for_timeout
            g.clock.install(time=ms/1000); g.goto(sv.url); g.clock.run_for(5000); W(1200)
            ok('打開就是今天',E("cur")==d+1 or E("cur")); ok('標出現在這站',E("document.querySelector('.stop.cur')?.dataset.k==='0'"))
        elif kind=='offline':
            g.goto(sv.url); W(1500); E("navigator.serviceWorker.ready.then(()=>1)"); W(800); g.reload(); W(1500); sv.stop(); g.reload(); W(1800)
            ok('沒網路也能打開',E("document.querySelectorAll('.day').length===ND+1")); E("openDay(1)"); W(1200); ok('離線圖片都在',E(BROKEN)==0)
        else:
            g.goto(sv.url,wait_until='commit'); boot=True
            try: g.wait_for_selector('#boot',state='attached')
            except Exception: boot=False
            ok('開場動畫',boot); g.wait_for_load_state(); W(2300); n=E("ND"); bad={}
            for i in range(n+1):
                E(f"openDay({i})"); W(1050 if i else 200); E("document.querySelectorAll('.pre').forEach(e=>e.classList.remove('pre'))"); W(500); r=E(AUDIT)
                if r: bad[f'第{i}頁']=r
            for t in('food','book','prep','cash'):
                g.click(f'#dock [data-go={t}]'); W(500); r=E(AUDIT)
                if r: bad[t]=r
                if not E("()=>{const v=document.querySelector('.view:not([hidden])');v.scrollTop=1e6;return v.querySelector('.pad').lastElementChild.getBoundingClientRect().bottom<=document.querySelector('#dock').getBoundingClientRect().top}"): bad[t+'底部']='被選單蓋住'
            ok('版面',bad or True); ok('每張面板都打得開',E(SHEETS)); E("dlg.close()"); W(400)
            g.click('#dock [data-go=trip]'); W(300); E("openDay(1)"); W(1200); E("page(1).querySelectorAll('[data-stop]').forEach(e=>e.click())"); W(900); ok('勾完一天',E("S.day0===true&&document.querySelectorAll('#strip .fin').length===1"))
            BK=E("AL.kind==='book'"); ok('集章動畫',E("!!document.querySelector('#award .peel,#award .press')")); GONE=lambda:next((True for _ in range(24) if E("!document.querySelector('#award')") or W(400)),False); W(900); ok('慶祝畫面會自己關',GONE())
            ok('只完成一天',E("document.querySelectorAll('.leaf').length===ND&&[...document.querySelectorAll('.leaf')].every((l,d)=>l.querySelectorAll('.on').length===(d?0:DAYS[0][6].length))&&page(1).querySelector('.piece').classList.contains('got')") if BK else E("document.querySelectorAll('#album svg>path[fill=\"#f3ead8\"]').length===ND-1&&page(1).querySelector('.piece').classList.contains('got')"))
            E("document.querySelector('[data-stop=\"0_0\"]').click()"); W(500); ok('取消打勾會退回',E("S.day0===false&&document.querySelectorAll('#strip .fin').length===0&&!page(1).querySelector('.piece').classList.contains('got')")); E("document.querySelector('[data-stop=\"0_0\"]').click()"); W(1500); GONE(); W(300)
            if E("DAYS.some(d=>d[6].some(s=>s[4]))"): ok('導航有地名',E("(()=>{const a=[...document.querySelectorAll('.stop a.btn')].map(a=>decodeURIComponent(a.href));return a.length>0&&a.every(x=>/(keyword|query)=[^&]+/.test(x))||a.join()})()"))
            if E("HOTELS.length"):
                E("openHotel(0)"); W(400); g.fill('#body [data-save=hotel0]','測試飯店'); g.fill('#body [data-save=addr0]','測試路 1 號'); ok('填飯店後出現按鈕',g.locator('#ha .btn').count()==(2 if E("!!TRIP.taxi") else 1))
                if E("!!TRIP.taxi"): g.locator('#ha [data-taxi]').click(); W(400); ok('給司機看的卡片',bool(g.inner_text('.to')) or '空白')
                g.click('#x'); W(400)
            g.click('#dock [data-go=cash]'); W(400); cur=E("CUR&&CUR.code"); amt=100
            if cur: g.click(f'[data-cy={cur}]'); g.fill('#rate','4.5'); amt=450
            g.fill('#amt','100'); g.fill('#memo','晚餐'); g.click('[data-act=addcost]'); W(1100); ok('記帳換匯',g.inner_text('#sum')==f'NT$ {amt}' or g.inner_text('#sum'))
            g.click('#dock [data-go=book]'); W(400); tk=g.locator('#book [data-tk]:visible').count()>0
            if tk: g.locator('#book [data-tk]:visible').first.click(); W(400); g.set_input_files('#pick',DIST+'/icon-180.png'); W(900); ok('放入憑證',g.locator('.tix').count()==1); g.click('#x'); W(500)
            g.click('#dock [data-go=food]'); W(400); t=time.time()
            if E("FOOD.some(f=>f.g!=='禮')"): g.click('.draw .btn'); g.wait_for_selector('#body h2',state='visible'); s=time.time()-t; ok('抽餐廳有完整動畫',s>1.2 or f'{s:.1f} 秒就出結果'); g.click('#x'); W(300)
            bk=E("JSON.stringify(S)"); g.reload(); W(2000); ok('重開後資料還在',E("S.day0===true&&S.exp.length===1")); ok('憑證還在',E("tdb('keys').then(k=>k.length)")==int(tk))
            E("localStorage.clear();S={};openBackup()"); W(300); g.fill('#imp',bk); g.click('[data-act=imp]'); W(300); ok('備份可還原',E("S.day0===true")); E("openBackup()"); W(300); g.fill('#imp','{"k":"other","todo0":true}'); g.click('[data-act=imp]'); W(300); ok('別趟旅程的備份會擋下',E("!S.todo0")); E("dlg.close()"); W(700)
            E(f"openDay({n-1})"); W(1300); E(f"pager.scrollTo({{left:{n}*pager.clientWidth,behavior:'smooth'}})"); W(1300); ok('左右滑換天',E("cur")==n or E("cur"))
            f=E("new Promise(r=>{let n=0,t=performance.now();(function k(){n++;performance.now()-t<2000?requestAnimationFrame(k):r(n/2)})()})"); ok(f'流暢度 {f:.0f} fps',f>=50 or f'{f:.0f}'); ok('沒有破圖',E(BROKEN)==0)
        ok('沒有程式錯誤',er or True); b.close()
    return out
kinds=sys.argv[2:] or ['pixel','s25','trip','offline']
with ThreadPoolExecutor(2) as ex: res=[x for r in ex.map(run,kinds) for x in r]
print('\n'.join(res)); sys.exit(any(x.startswith('FAIL') for x in res))
