"""把同一份手冊封裝成內嵌 HTML、舊手機圖片備援和網站安裝檔。"""
import base64
import hashlib
import io
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

from .input import ENGINE, read


def b64(data):
    return base64.b64encode(data).decode()


def sha(data):
    return hashlib.sha1(data).hexdigest()


def js(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def images(project):
    names = project.thumbnails()
    limits = project.root / 'widths.json'
    widths = json.loads(read(limits)) if limits.exists() else {}
    data = project.data
    album_art = data.get('album', {}).get('art')

    def encode(name, kind):
        path = project.layer(name)
        raw = path.read_bytes()
        if path.suffix == '.svg':
            return 'data:image/svg+xml;base64,' + b64(raw)
        width = 1500 if project.meta.get(name, [0, 0, 0])[2] > 1800 else 9999
        width = widths.get(name, 1000 if name == album_art else width)
        # 圖層名也算進快取，避免同圖不同名的兩個工作同時寫入。
        key = sha(raw + f'{width},{kind},{name}'.encode())[:12]
        cached = project.pack / f'{key}.{kind}'
        if not cached.exists():
            image = Image.open(io.BytesIO(raw))
            if image.width > width:
                image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
            out = io.BytesIO()
            if kind == 'avif':
                image.save(out, 'AVIF', quality=54, speed=4)
            else:
                image.save(out, 'WEBP', quality=74, method=6, alpha_quality=62)
            tmp = cached.with_suffix(cached.suffix + '.tmp')
            tmp.write_bytes(out.getvalue())
            tmp.replace(cached)
        raw = cached.read_bytes()
        if len(raw) < 100:
            sys.exit(f'圖檔是空的：pack/{cached.name}（{name}），刪掉它再建置一次')
        return f'data:image/{kind};base64,' + b64(raw)

    with ThreadPoolExecutor(6) as pool:
        data['img'] = dict(zip(names, pool.map(lambda n: encode(n, 'avif'), names)))
        if project.vector:
            return None
        webp = dict(zip(names, pool.map(lambda n: encode(n, 'webp'), names)))
    fallback = json.dumps(webp, separators=(',', ':'))
    data['webp'] = f'webp-{sha(fallback.encode())[:8]}.json'
    return fallback


def legacy_fonts(project, app, shell):
    # 分享版只用系統字型和 SVG，不需要安裝字型工具。
    from fontTools import subset
    from fontTools.ttLib import TTFont

    def subset_font(path, name, **chars):
        cached = project.pack / name
        options = subset.Options()
        options.flavor = 'woff2'
        options.layout_features = ['kern', 'palt', 'halt']
        with TTFont(path) as font:
            selected = subset.Subsetter(options)
            selected.populate(**chars)
            selected.subset(font)
            font.flavor = 'woff2'
            font.save(cached)
        return b64(cached.read_bytes())

    data = project.data
    trip, source = data['trip'], data['source']
    assets = project.root / 'assets'
    title = project.root / os.environ.get('TITLE_FONT', 'assets/title-heavy.woff2')
    with TTFont(title) as font:
        have = set(font.getBestCmap())
    titles = trip['hero'] + trip['title'] + json.dumps(
        [data['days'], source['food'], source['booking'], source['maps']], ensure_ascii=False)
    missing = sorted({c for c in titles if ord(c) > 0x2e80 and ord(c) not in have})
    if missing:
        print('標題字型沒有這些字，會改用手機內建字：', ''.join(missing))
    text = json.dumps({k: v for k, v in data.items() if k not in ('img', 'ts')}, ensure_ascii=False)
    chars = ''.join(sorted(set(app + shell + text) | set(map(chr, range(32, 127)))))
    heading = subset_font(title, 'title.woff2', text=chars)
    rules = re.findall(r'(\.ic\.([a-z0-9-]+)::before\{content:"\\[0-9a-f]+"\})', read(assets / 'icons.css'))
    icons = {name: rule for rule, name in rules}
    want = (set(re.findall(r"ic\('([a-z0-9-]+)'", app)) | set(re.findall(r'class="ic ([a-z0-9-]+)"', shell))
            | {stop[3] for day in data['days'] for stop in day[6]})
    if want - icons.keys():
        sys.exit('沒有這些圖示，換成 assets/icons.css 裡有的：' + ', '.join(sorted(want - icons.keys())))
    words = re.findall(r'[a-z][a-z0-9-]*', app + shell + json.dumps(data['days'], ensure_ascii=False))
    css = ''.join(icons[n] for n in sorted(icons.keys() & set(words)))
    symbols = subset_font(assets / 'icons.woff2', 'icons.woff2',
                          unicodes=[int(x, 16) for x in re.findall(r'\\([0-9a-f]+)"', css)])
    return (f"@font-face{{font-family:Chunk;font-weight:900;font-display:swap;src:url(data:font/woff2;base64,{heading}) format('woff2')}}\n"
            f"@font-face{{font-family:Icons;font-display:block;src:url(data:font/woff2;base64,{symbols}) format('woff2')}}\n" + css)


def handbook(project):
    app, shell, css = project.sources()
    data = project.data
    trip = data['trip']
    links = ('<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png">'
             '<link rel="icon" href="icon-180.png">')
    fields = {'TITLE': trip['title'], 'SHORT': trip['short'], 'THEME': data['cfg']['pal'][0][1], 'LINKS': links}
    credits = trip.get('credits', '')
    license_text = f'<!-- {credits} -->'
    if project.legacy:
        fields['FONTS'] = legacy_fonts(project, app, shell)
        licenses = read(project.root / 'assets/LICENSES.txt')
        license_text = f'<!--\n{credits}\n\n{licenses}\n-->'
    fields.update(CSS=css, DATA=js(data), JS=app, LICENSE=license_text)
    for name, value in fields.items():
        shell = shell.replace(f'/*{name}*/', value, 1)
    return shell


def icon(project):
    custom = project.root / 'icon.png'
    if custom.exists():
        return Image.open(custom).convert('RGB')
    cover = project.flat(0, (560, 150, 800, 800))
    if not project.vector:
        return cover
    path = project.pack / f'icon-{sha(cover.encode())[:12]}.png'
    if not path.exists():
        sys.path.insert(0, str(ENGINE / 'tools'))
        from browser import page
        with page(512, 512) as tab:
            tab.set_content(f'<style>*{{margin:0}}svg{{width:512px;height:512px;display:block}}</style>{cover}')
            tab.screenshot(path=str(path))
    return Image.open(path).convert('RGB')


def worker(key, html, legacy):
    # 保留原來的註解和換行，避免重構本身觸發 Service Worker 更新。
    intro = '// 離線用：第一次開過之後，沒有網路也能打開\n' if legacy else ''
    fresh = '// 先用手機裡的版本秒開，再到背景比對；有變動就整份抓好才換，下次打開就是新的\n' if legacy else ''
    return """%sconst P='%s-',C=P+'%s',F=['./','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
%sconst fresh=async()=>{const n=await fetch('./',{cache:'no-cache'});if(!n.ok||n.redirected)return;const t=await n.clone().text();if(!t.includes('</html>'))return;const c=await caches.open(C),o=await c.match('./');if(!o||await o.text()!==t)await c.put('./',n)};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const nav=e.request.mode==='navigate';e.respondWith(caches.match(nav?'./':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));if(nav)e.waitUntil(fresh().catch(()=>{}))});
""" % (intro, key.split('.v')[0], sha(html.encode())[:8], fresh)


def package(project, dest: Path):
    def write(name, content):
        (dest / name).write_text(content, encoding='utf-8', newline='\n')

    dest.mkdir(parents=True, exist_ok=True)
    fallback = images(project)
    html = handbook(project)
    for path in dest.iterdir():
        if re.fullmatch(r'webp-[0-9a-f]{8}\.json', path.name):
            path.unlink()
    data = project.data
    trip = data['trip']
    if fallback:
        write(data['webp'], fallback)
    write('index.html', html)
    image = icon(project)
    for size in (512, 180):
        small = image.resize((size, size), Image.LANCZOS).quantize(200, dither=Image.Dither.FLOYDSTEINBERG)
        small.save(dest / f'icon-{size}.png', optimize=True)
    bg, theme = data['cfg']['pal'][0][:2]
    manifest = dict(name=trip['title'], short_name=trip['short'], start_url='./', scope='./', display='standalone',
                    background_color=bg, theme_color=theme,
                    icons=[dict(src=f'icon-{z}.png', sizes=f'{z}x{z}', type='image/png') for z in (180, 512)])
    write('manifest.webmanifest', js(manifest))
    write('sw.js', worker(trip['key'], html, project.legacy))
    write('_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n/sw.js\n  Cache-Control: no-cache\n')
    print('用不到的圖層：', sorted(set(project.meta) - data['img'].keys()) or '無')
    if not project.legacy:
        print('全部向量，沒有用到點陣圖' if project.vector else '含點陣圖層')
    print('完成', dest, (dest / 'index.html').stat().st_size // 1024, 'KB')
