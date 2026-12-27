"""旅程的檔案配置、場景合成與程式組裝。"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

ENGINE = Path(__file__).resolve().parents[1]


def read(path):
    return path.read_text(encoding='utf-8')


def node(root, *args, error=''):
    result = subprocess.run(['node', *args], cwd=root, env=dict(os.environ, HANDBOOK=str(ENGINE)),
                            capture_output=True, encoding='utf-8')
    if result.returncode:
        sys.exit(error + result.stderr)
    return result.stdout


class Project:
    def __init__(self, root):
        self.root = root
        self.pack = root / 'pack'
        self.lay = root / 'lay'
        shared = (root / 'data.js').exists()
        if not shared and not (root / 'src/data.js').exists():
            sys.exit(f'{root} 裡沒有 data.js')
        if shared:
            self.pack.mkdir(exist_ok=True)
            self.lay.mkdir(exist_ok=True)
            if (root / 'art/draw.js').exists():
                print(node(root, 'art/draw.js').strip())
        result = json.loads(node(root, ENGINE / 'normalize.js', root))
        self.data = result['data']
        self.legacy = 'scene' in result
        self.parts = self.legacy and 'ride' not in self.data['cfg']
        self.names = result['names']
        self.thumbs = result['scene' if self.legacy else 'thumb']
        self.meta = json.loads(read(root / 'meta.json'))
        self.data['meta'] = {n: self.meta[n] for n in self.names}
        if self.legacy and self.data['trip'].get('hans'):
            self.data['ts'] = json.loads(read(root / 'assets/ts.json'))
        self.vector = not self.legacy and all(self.layer(n).suffix == '.svg' for n in self.names)
        if self.legacy:
            self.pack.mkdir(exist_ok=True)

    def layer(self, name):
        svg = self.lay / f'{name}.svg'
        if not self.legacy and svg.exists():
            return svg
        return self.lay / f'{name}.webp'

    def flat(self, index, crop):
        """依原版的座標規則疊圖，供縮圖和主畫面圖示共用。"""
        x0, y0, width, height = crop
        if self.vector:
            layers = []
            for name in self.thumbs[index]:
                x, y, w, h = self.meta[name][:4]
                svg = re.sub(r'(<svg[^>]*?) width="[^"]*" height="[^"]*"', r'\1', read(self.layer(name)), count=1)
                layers.append(re.sub(r'<svg ', f'<svg x="{x}" y="{y}" width="{w}" height="{h}" ', svg, count=1))
            return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {width} {height}" '
                    f'width="{width}" height="{height}">{"".join(layers)}</svg>')
        canvas = Image.new('RGB', (1920, 1080), self.data['cfg']['pal'][index][0])
        for name in self.thumbs[index]:
            layer = Image.open(self.layer(name)).convert('RGBA')
            if self.legacy and not self.parts:
                x, y = self.meta[name][:2]
            else:
                x, y, w, h = map(round, self.meta[name][:4])
                layer = layer.resize((w, h))
            canvas.paste(layer, (x, y), layer)
        return canvas.crop((x0, y0, x0 + width, y0 + height))

    def thumbnails(self):
        # 舊專案保留截圖，也會替封面補 t0。只有每天的縮圖進入成品。
        days = len(self.data['days'])
        for k in range(0 if self.legacy else 1, days + 1):
            name = f't{k}'
            if self.legacy and self.layer(name).exists():
                continue
            image = self.flat(k, (560, 100, 800, 900))
            if self.vector:
                (self.lay / f'{name}.svg').write_text(image, encoding='utf-8', newline='\n')
            else:
                image.resize((240, 270), Image.LANCZOS).save(self.lay / f'{name}.webp', quality=84, method=6)
            if self.legacy:
                print('縮圖自動產生', name)
        return self.names + [f't{k}' for k in range(1, days + 1)]

    def sources(self):
        """各版保留原有插入點和順序，讓專屬演出隨旅程提供。"""
        src = self.root / 'src' if self.legacy else ENGINE / 'src'

        def engine(name):
            return read(src / name)

        def own(name):
            path = self.root / name
            return read(path) + '\n' if path.exists() else ''

        app, shell, css = engine('app.js'), engine('shell.html'), engine('style.css')
        if self.legacy:
            mark = '/* ===== 每天的顏色'
            art = (engine('parts.js') if self.parts else '') + engine('art.js')
            scenes = (engine('motion.js') if self.parts else '') + engine('scenes.js')
            app = app.replace(mark, art + '\n' + mark, 1).replace('/*SCENES*/', scenes, 1)
        else:
            scenes = read(self.root / 'scenes.js')
            if 'const MADE' not in scenes:
                scenes += 'const MADE={};\n'
            art = engine('icons.js') + engine('art.js') + own('stickers.js') + engine('sprites.js')
            scenes = engine('motion.js') + own('character.js') + scenes
            app = app.replace('/*ART*/', art, 1).replace('/*SCENES*/', scenes, 1)
            app = app.replace('/*ALBUM*/', engine('progress.js') + '\n' + engine('album.js'), 1)
            app = app.replace('/*PLAYBACK*/', engine('playback.js'), 1)
            app = app.replace('/*OFFLINE*/', engine('offline.js'), 1)
            if self.data['trip'].get('look') == 'flat':
                css += engine('theme-flat.css')
            css += own('style.css')
        (self.pack / 'check.js').write_text('const DATA={};' + app, encoding='utf-8')
        node(self.root, '--check', 'pack/check.js', error='程式語法有錯：\n' if self.legacy else '')
        return app, shell, css
