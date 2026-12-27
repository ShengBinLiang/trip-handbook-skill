"""舊版加 --record 留下基準，改版後對同一個目錄執行一次，逐檔比對成品。

python lib/package.test.py <測試目錄> [--record] [--engine 舊引擎] [--browser]
選用 --demo 舊範本 --parts 自訂演出專案。後者只取舊建置與格式程式，旅程全為虛構。
"""
import argparse
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

ENGINE = Path(__file__).resolve().parents[1]
EXAMPLES = ENGINE.parents[2] / 'examples'


def run(*cmd, cwd, error=None):
    # 字型子集預設會寫入當下時間。只在測試固定時間，避免每次連快取名稱都不同。
    env = dict(os.environ, SOURCE_DATE_EPOCH='1700000000', PYTHONUTF8='1')
    env.pop('TITLE_FONT', None)
    result = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True)
    if error is None and not result.returncode:
        return result.stdout
    if error and result.returncode and error in result.stderr.decode('utf-8'):
        return result.stderr
    raise RuntimeError(f'{cmd} 預期 {error or "成功"}\n{result.stderr.decode("utf-8")}')


def copy(src, dest, *names):
    for name in names:
        (dest / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src / name, dest / name)


def shared(src, dest, browser):
    copy(src, dest, 'data.js', 'scenes.js', 'character.js')
    for name in ('style.css', 'stickers.js'):
        if (src / name).exists():
            copy(src, dest, name)
    if (src / 'art/draw.js').exists():
        copy(src, dest, *(p.relative_to(src) for p in (src / 'art').glob('*.js')))
        if not browser:
            Image.new('RGB', (32, 32), '#19406a').save(dest / 'icon.png')
    else:
        copy(src, dest, 'meta.json')
        layers = json.loads((src / 'meta.json').read_text(encoding='utf-8'))
        copy(src, dest, *(f'lay/{n}.webp' for n in layers))


def legacy(args, dest, parts):
    # 不執行原地的 demo.py，因為它會將產物寫回腳本所在的專案。
    copy(args.demo, dest, 'assets/icons.css', 'assets/icons.woff2', 'assets/title-heavy.woff2',
         'assets/LICENSES.txt', 'assets/ts.json')
    copy(args.parts if parts else args.demo, dest, 'build.py', 'normalize.js')
    if not parts:
        copy(args.demo, dest, 'src/data.js', 'src/app.js', 'src/art.js', 'src/scenes.js',
             'src/style.css', 'src/shell.html', 'tools/demo.py', 'tools/layers.py')
        run(sys.executable, '-B', 'tools/demo.py', cwd=dest)
        return

    def write(name, text):
        (dest / name).parent.mkdir(parents=True, exist_ok=True)
        (dest / name).write_text(text, encoding='utf-8')

    # 只取舊規格允許的貼紙與特效名稱，不帶入原旅程或專屬演出。
    code = (dest / 'normalize.js').read_text(encoding='utf-8')
    def choices(key):
        return re.findall("'([^']+)'", re.search(key+r'=\[([^\]]+)\]', code)[1])
    stickers, effects = choices('STICKER'), choices('FX')
    def face(i):
        return dict(colors=['#ffd160', '#19406a', '#ab3723'], sticker=stickers[-1-i], fx=effects[i])
    trip = dict(title='星雲群島', short='星雲', hero='風車', start='2042-05-01', tz=8, hotels=[],
                key='wind-test.v1', map='amap', hans=True, cover=face(0))
    days = [dict(face(i+1), city='風城', title=f'紙船{i}', sub='風', note='</script>', stops=[
        dict(t='早上', at='09:00', n='風塔', d='畫風', i='camera', book=['gate'])]) for i in range(2)]
    data = dict(trip=trip, days=days, flights=[], booking=[dict(id='gate', t='2042-04-01', d=1)],
                todo=[], luggage=[], food=[], spots=[], costs=[])
    write('src/data.js', 'module.exports='+json.dumps(data))
    write('src/app.js', '/* ===== 每天的顏色 ===== */\n/*SCENES*/')
    write('src/parts.js', 'const parts=[1];\n')
    write('src/art.js', 'const art=parts[0];\n')
    write('src/motion.js', 'const move=()=>art;\n')
    write('src/scenes.js', "const MADE={},SC=[0,1,2].map(()=>({layers:[['sky',at(960),0],'#']}));")
    copy(args.demo, dest, 'src/shell.html')
    write('src/style.css', 'body{color:#19406a}')
    write('meta.json', '{"sky":[310,40,1280,960]}')
    write('widths.json', '{"sky":160}')
    (dest / 'lay').mkdir()
    Image.linear_gradient('L').convert('RGB').save(dest / 'lay/sky.webp')
    Image.linear_gradient('L').rotate(90).convert('RGB').save(dest / 'lay/t1.webp')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def files(root):
    return {p.relative_to(root).as_posix(): digest(p.read_bytes())
            for p in sorted(root.rglob('*')) if p.is_file()}


def check(args, name, project, dest):
    old = name in ('demo', 'parts') and args.record
    engine = project if old else args.engine
    before = files(project)
    run(sys.executable, '-B', engine / 'build.py', *([] if old else [project]), dest, cwd=project)
    changed = [f for f, h in before.items() if digest((project / f).read_bytes()) != h]
    if changed:
        raise RuntimeError(f'{name} 改寫來源：{changed}')
    if name in ('demo', 'parts'):
        html = (dest / 'index.html').read_bytes()
        for font in ('title.woff2', 'icons.woff2'):
            cached = (project / 'pack' / font).read_bytes()
            if not cached or base64.b64encode(cached) not in html:
                raise RuntimeError(f'{name} 的快取與內嵌字型不符：{font}')
    normalize = ['node', engine / 'normalize.js', project]
    raw = run(*normalize, cwd=project)
    result = dict(input=before, output=files(dest), normalize=digest(raw))
    if name == 'starter':
        data = project / 'data.js'
        original = data.read_bytes()
        for key, value in [('look', "'other'"), ('hans', 'true'), ('cover.ride', "'other'"),
                           ('cover.sticker', "'other'")]:
            data.write_bytes(original+f'\nmodule.exports.trip.{key}={value};'.encode())
            result[key] = digest(run(*normalize, cwd=project, error=key.split('.')[-1]))
        data.write_bytes(original)
        (project / 'meta.json').write_text('{}', encoding='utf-8')
        result['layers'] = digest(run(*normalize, cwd=project, error='不在 meta.json'))
        # 尚未寫場景時，應先報行程欄位問題。
        partial = project / 'partial'
        partial.mkdir()
        (partial / 'data.js').write_text('module.exports={trip:{}}', encoding='utf-8')
        (partial / 'meta.json').write_text('{}', encoding='utf-8')
        run('node', engine / 'normalize.js', partial, cwd=partial, error='資料有問題：')
    return result


def main(args):
    cases = ['starter', 'hokkaido-2d', 'setouchi-closeup', 'setouchi-storybook']
    if args.demo:
        cases.append('demo')
    if args.parts:
        cases.append('parts')
    root = args.root.resolve()
    out = root / ('old' if args.record else 'new')
    out.mkdir(parents=True)
    results = {}
    for name in cases:
        with TemporaryDirectory() as tmp:
            project = Path(tmp).resolve()
            if name in ('demo', 'parts'):
                legacy(args, project, name == 'parts')
            else:
                src = ENGINE.parent / name if name == 'starter' else EXAMPLES / name
                shared(src, project, args.browser)
            results[name] = check(args, name, project, out / name)
            print(name, len(results[name]['input']), '份來源未變，', len(results[name]['output']), '份成品', flush=True)
    (out / 'sha256.json').write_text(json.dumps(results, indent=2)+'\n', encoding='utf-8')
    if not args.record:
        before = json.loads((root / 'old/sha256.json').read_text(encoding='utf-8'))
        if before != results:
            import difflib
            lines = lambda x: json.dumps(x, indent=2, sort_keys=True).splitlines()
            sys.exit('\n'.join(difflib.unified_diff(lines(before), lines(results), 'old', 'new')))
        print('來源、轉換結果、錯誤訊息與成品逐檔相同')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--engine', type=Path, default=ENGINE)
    parser.add_argument('--record', action='store_true')
    parser.add_argument('--demo', type=Path)
    parser.add_argument('--parts', type=Path)
    parser.add_argument('--browser', action='store_true', help='用瀏覽器替向量範例畫圖示')
    args = parser.parse_args()
    args.engine = args.engine.resolve()
    if args.parts and not args.demo:
        parser.error('--parts 需要 --demo 的字型及圖示')
    main(args)
