"""用法：python test/motion.py <輸出資料夾> <圖.png> [第幾景 ...]"""
import argparse
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from upgrade import SIZES, built

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from browser import ANIMATIONS, POPUP, go_day, save_grid, scene_page, screenshot

# 每景先看三個彈出時間點，再看長動作的四個相位。
PHASE = """([i,q]) => """ + ANIMATIONS + """.forEach(a=>{
    const t=a.effect.getComputedTiming();
    if(t.duration>5000){a.pause();a.currentTime=t.delay+t.duration*q}
})"""


def frames(g, index, w, h):
    go_day(g, index)
    # 相鄰滑動平常不重播彈出動畫。只在取樣時要求重播，保留原有著地檢查。
    g.evaluate('arrive(true)')
    g.wait_for_timeout(60)

    def shot():
        g.wait_for_timeout(70)
        return screenshot(g).crop((0, 0, w, int(h*.62))).resize((230, int(h*.62*230/w)))

    row = []
    g.evaluate(POPUP + '.forEach(a=>a.pause())')
    for ms in (260, 400, 560):
        g.evaluate(POPUP + f'.forEach(a=>a.currentTime={ms})')
        row.append(shot())
    g.evaluate(POPUP + '.forEach(a=>a.finish())')
    for q in (.2, .4, .6, .8):
        g.evaluate(PHASE, [index, q])
        row.append(shot())
    return row


def capture(root, pick, size):
    w, h, _ = SIZES[size]
    with scene_page(root, w, h) as g:
        scenes = pick or range(g.locator('#pager > .day').count())
        return [frames(g, i, w, h) for i in scenes]


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=built)
    parser.add_argument('out')
    parser.add_argument('pick', type=int, nargs='*')
    args = parser.parse_args()
    with ThreadPoolExecutor(2) as pool:
        batches = pool.map(lambda size: capture(args.root, args.pick, size), SIZES)
        rows = [row for batch in batches for row in batch]
    save_grid(rows, args.out, 6, 6)
