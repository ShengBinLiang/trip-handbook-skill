"""python -B test/offline-upgrade.py [--no-browser] [--source inline|preview|built]

預設 built 直接驗證建置器交付的兩版成品。inline 兩版都用拆分前的離線程式，
preview 只把舊版換回拆分前的程式。全程只用虛構旅程。
"""
import argparse
import json
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass
from hashlib import sha1
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image
from fixtures.compat import make

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
from lib.input import Project, read
from lib.package import package


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


# 直接執行實際交付的 JS。用不同圖片代表場景、縮圖和不該跟著換的票券。
CLIENT = r"""
const assert=require('node:assert/strict'), vm=require('node:vm');
const source=require('node:fs').readFileSync(0,'utf8');
async function check(protocol,mode,sw=true){
  const file='webp-12345678.json',old='webp-87654321.json',calls=[];
  const original={sky:'a',t1:'b'},webp={sky:'w',t1:'x'},images=[{src:'a'},{src:'b'},{src:'ticket'}];
  const DATA={img:original,webp:mode==='vector'?null:file};
  const cache={
    async match(k){calls.push('match '+k);return mode==='hit'},
    async add(k){calls.push('add '+k);if(mode==='full')throw Error()},
    async keys(){return [old,file].map(k=>({url:'https://example.invalid/book/'+k}))},
    delete(q){calls.push('delete '+q.url.split('/').pop())}
  };
  const context={
    DATA,ND:2,AURL:{sky:'blob:old'},document:{images},location:{protocol},
    navigator:sw?{serviceWorker:{async register(k){calls.push('register '+k);throw Error()}}}:{},
    Image:class {async decode(){calls.push('decode '+this.src);if(mode!=='avif')throw Error()}},
    async fetch(k){calls.push('fetch '+k);if(mode==='missing')throw Error();return {json:async()=>webp}},
    rebuild(i){calls.push('page '+i+' '+DATA.img.sky+' '+Object.keys(context.AURL).length)},
    caches:mode==='no-cache'?null:{async open(k){calls.push('cache '+k);return cache}}
  };
  context.self=context;
  vm.runInNewContext(source,context);
  await new Promise(setImmediate);
  const expect=sw&&protocol!=='file:'?['register sw.js']:[];
  if(mode!=='vector')expect.push('decode b');
  if(!['vector','avif'].includes(mode))expect.push('fetch '+file);
  const changed=!['vector','avif','missing'].includes(mode);
  if(changed){
    expect.push('page 0 w 0','page 1 w 0','page 2 w 0');
    if(mode!=='no-cache'){
      expect.push('cache old-phone','match '+file);
      if(mode!=='hit')expect.push('add '+file);
      if(mode==='miss')expect.push('delete '+old);
    }
  }
  assert.deepEqual(calls,expect,protocol+' '+mode);
  assert.equal(DATA.img,changed?webp:original);
  assert.deepEqual(images.map(i=>i.src),changed?['w','x','ticket']:['a','b','ticket']);
  if(!changed)assert.equal(context.AURL.sky,'blob:old');
}
(async()=>{
  await check('file:','vector');
  await check('file:','avif');
  await check('http:','vector');
  await check('https:','avif',false);
  for(const mode of ['miss','hit','no-cache','missing','full'])await check('https:',mode);
  console.log('圖片備援與註冊 9/9');
})();
"""


# 模擬中斷的背景更新，確認這次先回傳快取，只有完整回應能取代下次開啟的版本。
WORKER = r"""
const assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:fs').readFileSync(0,'utf8'),events={},origin='https://example.invalid';
let saved='A</html>',reply;
const cache={match:async()=>new Response(saved),put:async(k,v)=>{saved=await v.text()}};
vm.runInNewContext(source,{
  self:{addEventListener:(k,f)=>events[k]=f},location:{origin},URL,
  caches:{open:async()=>cache,match:cache.match},fetch:async()=>reply
});
async function visit(body,expected,options={}){
  const before=saved;
  reply=new Response(body,options);
  let response,done;
  events.fetch({request:{url:origin+'/book/',method:'GET',mode:'navigate'},
    respondWith:r=>response=r,waitUntil:p=>done=p});
  assert.equal(await (await response).text(),before);
  await done;
  assert.equal(saved,expected);
}
(async()=>{
  await visit('partial','A</html>');
  await visit('error</html>','A</html>',{status:503});
  await visit('B</html>','B</html>');
  await visit('A</html>','A</html>');
  console.log('背景更新、失敗回應與回退 4/4');
})();
"""


@dataclass(frozen=True)
class Version:
    root: Path
    cache: str
    webp: str


def versions(root, source):
    make.build(root, False)
    project = root / 'project'
    # make.build 也會產生 t1.svg 等縮圖。圖層優先讀 SVG，改測點陣圖時須一起移除。
    for svg in (project / 'lay').glob('*.svg'):
        svg.unlink()
    script = read(ENGINE / 'src/offline.js')
    if source != 'built':
        from join import previous
        previous(root / 'engine')
        app = read(root / 'engine/src/app.js')
        inline = app[app.index("if('serviceWorker' in navigator"):]
    sites = []
    # 只換測資的天色，讓同一個 trip.key 有兩份不同的 HTML 和 WebP 雜湊。
    for name, angle in [('old', 0), ('new', 90)]:
        Image.linear_gradient('L').rotate(angle).convert('RGB').save(project / 'lay/sky.webp')
        book = Project(project)
        dest = root / name
        expected = script
        if source == 'inline' or (source == 'preview' and name == 'old'):
            app, shell, css = book.sources()
            require(app.count(script) == 1, '找不到離線接合點')
            expected = inline
            preview = app.replace(script, inline, 1)
            subprocess.run(['node', '--check'], input=preview.encode(), check=True)
            book.sources = lambda: (preview, shell, css)
        package(book, dest)
        html = read(dest / 'index.html')
        require(html.count(expected.strip()) == 1 and html.count('navigator.serviceWorker.register(') == 1,
                '離線程式未內嵌或重複註冊')
        trip = book.data['trip']
        cache = trip['key'].split('.v')[0] + '-' + sha1(html.encode()).hexdigest()[:8]
        webp = book.data['webp']
        require(cache.split('-')[-1] in read(dest / 'sw.js'), '快取版本與 HTML 不符')
        fallback = (dest / webp).read_bytes()
        require(webp == 'webp-'+sha1(fallback).hexdigest()[:8]+'.json', '備援命名不符')
        require(book.data['img']['t1'].startswith('data:image/avif;') and
                json.loads(fallback)['t1'].startswith('data:image/webp;'), '測資的 t1 必須能從 AVIF 切換到 WebP')
        manifest = json.loads(read(dest / 'manifest.webmanifest'))
        require(manifest['scope'] == manifest['start_url'] == './' and manifest['display'] == 'standalone',
                '安裝範圍或開啟路徑改變')
        sites.append(Version(dest, cache, webp))
    old, new = sites
    require(old.cache != new.cache and old.webp != new.webp, '新舊版測資必須不同')
    for test, code in [(CLIENT, inline if source == 'inline' else script), (WORKER, read(new.root / 'sw.js'))]:
        subprocess.run(['node', '--unhandled-rejections=strict', '-e', test], input=code.encode(), check=True)
    print(source, old.cache, new.cache, old.webp, new.webp)
    return old, new


def loaded(g):
    g.wait_for_selector('#pager .day')
    g.wait_for_selector('#boot', state='detached')
    g.wait_for_function("""() => document.querySelector('.scene img')?.naturalWidth &&
        [...document.images].every(i=>!i.src || (i.complete && i.naturalWidth))""")
    require(g.evaluate("document.querySelectorAll('#pager .day').length===DATA.days.length+1"), '離線缺頁')


def standalone(g, new, root):
    solo = root / 'solo'
    solo.mkdir()
    html = solo / 'index.html'
    shutil.copyfile(new.root / 'index.html', html)
    # 只准讀單檔、內嵌資源及安裝用的本機 metadata。記錄失敗的請求，不能只看成功下載的項目。
    allowed = {path.as_uri() for path in (html, solo / 'manifest.webmanifest', solo / 'icon-180.png')}
    requests = []

    def record(request):
        if not request.url.startswith(('data:', 'blob:')) and request.url not in allowed:
            requests.append(request.resource_type)

    g.on('request', record)
    g.context.set_offline(True)
    g.goto(html.as_uri())
    loaded(g)
    require(g.evaluate("DATA.img.t1.startsWith('data:image/avif;')"), '單檔未用內嵌圖')
    require(not requests, f'單檔額外請求 {requests}')
    g.remove_listener('request', record)
    g.context.set_offline(False)
    print('單檔額外請求 0')


# 只讓 AVIF 探測失敗，讓瀏覽器實際下載、解碼和快取 WebP。
NO_AVIF = """
const decode=HTMLImageElement.prototype.decode;
HTMLImageElement.prototype.decode=function(){
  return this.src.startsWith('data:image/avif;') ? Promise.reject(Error('AVIF')) : decode.call(this);
};
"""


def visit(g, url, version, first=False):
    g.goto('about:blank')
    response = g.goto(url)
    require(response and response.ok and response.from_service_worker != first, '頁面來源不符')
    g.wait_for_function("() => navigator.serviceWorker.controller?.state==='activated'")
    g.wait_for_function("() => DATA.img.t1.startsWith('data:image/webp;')")
    loaded(g)
    require(g.evaluate('DATA.webp') == version.webp, '不是預期版本')
    require(g.evaluate('DATA.img') == json.loads(read(version.root / version.webp)), '備援圖片內容不符')
    require(g.evaluate("""() => [...document.images].every(i=>!i.src.startsWith('data:image/avif;'))"""),
            '換圖後仍有 AVIF')


# Playwright 會把 Promise 當成真值。每次用 evaluate 取得結果，再由 Python 判斷是否繼續等。
CACHED = """async ([name,next,webp]) => {
  const reg=await navigator.serviceWorker.getRegistration(), here=location.href;
  if(reg?.scope!==here || reg.active!==navigator.serviceWorker.controller ||
     reg.active.state!=='activated' || reg.active.scriptURL!==here+'sw.js')return false;
  const names=await caches.keys();
  if(names.length!==2 || !names.includes(name) || !names.includes('old-phone'))return false;
  const c=await caches.open(name), html=await c.match('./');
  if(!html || !(await html.text()).includes(next))return false;
  for(const path of ['manifest.webmanifest','icon-180.png','icon-512.png'])
    if(!(await c.match(path))?.ok)return false;
  const files=await (await caches.open('old-phone')).keys();
  return files.length===1 && files[0].url===here+webp;
}"""


def cached(g, worker, html, images):
    until = time.monotonic() + 8
    while not g.evaluate(CACHED, [worker.cache, html.webp, images.webp]):
        if time.monotonic() >= until:
            raise RuntimeError(f'快取未就緒：{worker.cache}，HTML {html.webp}，圖片 {images.webp}')
        time.sleep(.05)


def browser_test(root, old, new):
    from upgrade import LAYOUT, WALLET, check_ui, storage
    from tools.browser import page, serve

    errors = []
    live = root / 'web' / 'book'
    shutil.copytree(old.root, live)
    with page(errors=errors, is_mobile=True, has_touch=True) as g:
        standalone(g, new, root)
        g.add_init_script(NO_AVIF)
        with serve(live.parent) as base:
            url = base + 'book/'
            visit(g, url, old, first=True)
            cached(g, old, old, old)
            layout = g.evaluate(LAYOUT)
            state = make.saved(layout['key'], layout['stops'], layout['lists'], layout['costs'])
            images = {k: list(make.ticket(i)) for i, k in enumerate(layout['ids'])}
            require(images, '測資缺少票券')
            g.evaluate('s=>localStorage.setItem(s.k,JSON.stringify(s))', state)
            g.evaluate(WALLET, {'key': layout['key'], 'seed': images})

            def check_data():
                require(g.evaluate(LAYOUT) == layout, '存檔鍵或旅程索引改變')
                storage(g, state, images)

            def reopen(version, edit=False):
                g.context.set_offline(True)
                visit(g, url, version)
                require(g.evaluate('!navigator.onLine'), '瀏覽器沒有斷網')
                check_data()
                check_ui(g, state, layout, images, edit)
                check_data()
                print('離線重開', version.cache, '欄位', len(state), '票券', len(images), '差異 0')

            def switch(before, after):
                # 暫留原 sw.js，單獨驗證背景更新，避免新 worker 的安裝掩蓋更新失效。
                shutil.copyfile(after.root / after.webp, live / after.webp)
                shutil.copyfile(after.root / 'index.html', live / 'index.html')
                (live / before.webp).unlink()
                g.context.set_offline(False)
                visit(g, url, before)
                cached(g, before, after, before)
                check_data()
                visit(g, url, after)
                cached(g, before, after, after)
                check_data()
                shutil.copyfile(after.root / 'sw.js', live / 'sw.js')
                g.evaluate("async () => {await (await navigator.serviceWorker.getRegistration()).update()}")
                cached(g, after, after, after)
                print('第二次開啟換版', before.cache, '→', after.cache)

            reopen(old)
            switch(old, new)
            reopen(new, edit=True)
            switch(new, old)
        # 回退後連測試站都關掉，再驗證新版寫入的筆記和票券。
        reopen(old)
        require(not errors, f'程式錯誤 {len(errors)} 筆：{errors[:1]}')
        print('程式錯誤 0')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', choices=['inline', 'preview', 'built'], default='built')
    parser.add_argument('--no-browser', action='store_true', help='只跑封裝與 Node 對照')
    args = parser.parse_args()
    with TemporaryDirectory(dir=ENGINE, suffix='.tmp') as tmp:
        root = Path(tmp)
        old, new = versions(root, args.source)
        if not args.no_browser:
            browser_test(root, old, new)
