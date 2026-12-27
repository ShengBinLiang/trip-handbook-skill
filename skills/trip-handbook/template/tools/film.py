"""用法：python tools/film.py <輸出資料夾> <圖.png> <景:起秒:格距秒:格數[:z]> ..."""
import argparse
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from browser import ANIMATIONS, POPUP, go_day, save_grid, scene_page, screenshot

SEEK = '([i,t]) => ' + ANIMATIONS + '.forEach(a=>{a.pause();a.currentTime=t*1000})'


def row(root, spec):
    i, t, d, n, *z = spec.split(':')
    index, start, step = int(i), float(t), float(d)
    clip = dict(x=95, y=165, width=240, height=227) if z else dict(x=0, y=60, width=412, height=390)
    with scene_page(root, scale=3 if z else 1.6) as g:
        go_day(g, index)
        # 部分舊版沒有移動鏡頭。只在有鏡頭的取樣頁面固定它。
        g.evaluate("if(typeof camera==='function') camera=()=>{}")
        g.evaluate(POPUP + '.forEach(a=>a.finish())')
        shots = []
        for k in range(int(n)):
            g.evaluate(SEEK, [index, start + k*step])
            g.wait_for_timeout(50)
            shots.append(screenshot(g, clip=clip).resize((330, 312)))
        return shots


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('out')
    parser.add_argument('spec', nargs='+')
    args = parser.parse_args()
    with ThreadPoolExecutor(3) as pool:
        rows = list(pool.map(lambda spec: row(args.root.resolve(), spec), args.spec))
    save_grid(rows, args.out, 4, 4)
