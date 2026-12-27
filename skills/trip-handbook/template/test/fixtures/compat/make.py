"""產生虛構旅程與舊版存檔。用法：python test/fixtures/compat/make.py dist/compat [--empty]"""
import argparse
import io
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image


def ticket(number):
    """各張憑證用不同色塊，能分辨內容遺失與識別碼錯置。"""
    out = io.BytesIO()
    Image.new('RGB', (4, 3), (number % 256, number // 256, 173)).save(out, 'PNG')
    return out.getvalue()


def saved(key, stops, lists, costs):
    state = dict(k=key, hi=1, rate=3.75, people=2, estimate0='200', real0='125',
                 exp=[dict(d=0, c='餐飲', n='雲朵餅', a=37.5)],
                 extratodo='檢查風向', extrapack='帶上小旗')
    if costs > 1:
        state.update(estimate1='40', real1='')
    for d, size in enumerate(stops):
        state[f'note{d}'] = f'第 {d+1} 天\n風鈴 & <紙船>'
        state[f'day{d}'] = d == 0
        for i in range(size):
            state[f's{d}_{i}'] = d == 0 or (i != size-1 and i % 2 == 0)
    for name, size in lists.items():
        for i in range(size):
            state[f'{name}{i}'] = i % 2 == 0
    return state


def build(root, empty):
    project = root / 'project'
    (project / 'lay').mkdir(parents=True, exist_ok=False)
    face = dict(colors=['#ffd160', '#19406a', '#ab3723'], sticker='星星', ride='walk', fx='glint')
    trip = dict(title='紙船群島', short='紙船', hero='看風去', look='flat', start='2042-05-01',
                tz=8, key='paper-isles.v1', map='google', taxi=None, cover=face,
                currency=dict(code='PPR', name='紙幣', sign='◇'), hotels=[])
    days = []
    for d, city in enumerate(['浮島'] if empty else ['浮島', '雲島']):
        days.append(dict(face, title=city, city=city, sub='聽風', note='記得帶筆', stops=[
            dict(t='早上', at='09:00', n=city+'風塔', d='畫下風向', i='camera'),
            dict(t='下午', at='14:00', n=city+'紙橋', d='摺一艘紙船', i='ticket')]))
    data = dict(trip=trip, days=days, flights=[], booking=[], todo=[], luggage=[], food=[], spots=[], costs=[])
    if not empty:
        data.update(booking=[dict(id=f'gate{i}', k=f'pass{i}', d=i, n=day['title']+'入場',
                                  s='領紙票', l='出發前', t='2042-04-01', w='風車小屋')
                             for i, day in enumerate(days)],
                    todo=[['行前', '摺紙船'], ['行前', '畫船帆']], luggage=['彩筆', '紙膠帶'],
                    costs=[[0, '交通', '渡船', '']])
    (project / 'data.js').write_text('module.exports='+json.dumps(data, ensure_ascii=False)+';\n', encoding='utf-8')
    (project / 'scenes.js').write_text(
        f"const SC=Array.from({{length:{len(days)+1}}},()=>({{layers:[['sky',at(960),0],'#']}}));\n",
        encoding='utf-8')
    (project / 'meta.json').write_text('{"sky":[0,0,1920,1080]}', encoding='utf-8')
    (project / 'lay/sky.svg').write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">'
        '<path fill="#91cddd" d="M0 0H1920V1080H0Z"/></svg>', encoding='utf-8')
    # 提供本機圖示，讓舊建置器不需要開瀏覽器截圖。
    (project / 'icon.png').write_bytes(ticket(42))
    engine = Path(__file__).resolve().parents[3]
    subprocess.run([sys.executable, engine / 'build.py', project, root / 'site'], check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, help='新的測試資料夾')
    parser.add_argument('--empty', action='store_true', help='改成一天，沒有預約、待辦、行李及票券')
    args = parser.parse_args()
    args.root.mkdir(parents=True, exist_ok=False)
    build(args.root, args.empty)
