"""python test/swipe.py <建置資料夾> [--cpu-rate 6] [--verify | --diagnose] [--out 報告.json]

原速、CPU 降速各量兩種尺寸，相鄰頁面來回各五次。瀏覽器模擬不等於手機實測。
"""
import argparse
import json
import math
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import Mock, patch

from upgrade import SIZES, built, handset, open_site, require

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from browser import go_day

REPEATS = 5
DEFAULT_CPU_RATE = 6

# 使用手冊原有的原生平滑捲動。第一個 rAF 發動翻頁，最後一次位移為樣本終點。
# 中途停頓也算；等日期及粒子畫布換頁只是確認停滑，不把後續靜止畫格算進去。
SWIPE = """([from,to]) => new Promise((resolve,reject)=>{
  const p=document.querySelector('#pager'), w=p.clientWidth, target=to*w;
  const arrived=i=>p.children[i].querySelector('.hero .fx') &&
    document.querySelector('#strip [aria-current="date"]')?.dataset.page===String(i);
  if(!w || Math.abs(p.scrollLeft-from*w)>1 || !arrived(from))
    return reject(new Error('翻頁起點錯誤'));
  let id, lastX=p.scrollLeft, lastTime, end=0, moved=false;
  const gaps=[];
  const timeout=setTimeout(()=>{
    cancelAnimationFrame(id);
    reject(new Error('翻頁未抵達或未停穩'));
  },8000);
  function frame(t){
    if(lastTime===undefined){
      p.scrollTo({left:target,behavior:'smooth'});
    } else {
      gaps.push(t-lastTime);
      const x=p.scrollLeft;
      if(x!==lastX){
        lastX=x; end=gaps.length;
        if(Math.abs(x-target)>1) moved=true;
      } else if(end && Math.abs(x-target)<=1 && arrived(to)){
        clearTimeout(timeout);
        if(!moved) return reject(new Error('沒有滑動過程，無法量測'));
        return resolve(gaps.slice(0,end));
      }
    }
    lastTime=t;
    id=requestAnimationFrame(frame);
  }
  id=requestAnimationFrame(frame);
})"""


def stats(gaps):
    ordered = sorted(gaps)
    require(ordered and ordered[0] > 0 and math.isfinite(ordered[-1]), '畫格間隔無效')
    return dict(intervals=len(gaps), p95_ms=round(ordered[math.ceil(.95*len(gaps))-1], 3),
                over_50ms=sum(ms > 50 for ms in gaps), max_ms=round(ordered[-1], 3))


def routes(days):
    return [(i, i+1) for i in range(days)] + [(i, i-1) for i in range(days, 0, -1)]


def measure(root, size, cpu_rate=1):
    with handset(size) as (page, errors):
        digest = open_site(page, root)
        days = page.locator('#pager > .day').count()-1
        require(days > 0, '沒有可翻的行程頁')
        go_day(page, 0)
        # 只降速量測分頁，避免把啟動時間算進去。CDP 失敗時讓整次量測失敗。
        samples = {pair: [] for pair in routes(days)}
        session = page.context.new_cdp_session(page) if cpu_rate != 1 else None
        try:
            if session:
                session.send('Emulation.setCPUThrottlingRate', {'rate': cpu_rate})
            for _ in range(REPEATS):
                for pair, runs in samples.items():
                    runs.append(page.evaluate(SWIPE, list(pair)))
                    require(not errors, f'{size} {pair} 程式錯誤 {len(errors)} 筆')
        finally:
            if session:
                session.detach()
        report = []
        for (start, end), runs in samples.items():
            report.append(dict(start=start, end=end, runs=[stats(r) for r in runs],
                               **stats([ms for r in runs for ms in r])))
        return dict(sha256=digest, browser=page.evaluate('navigator.userAgent'),
                    size=SIZES[size], cpu_rate=cpu_rate, routes=report)


def slowdown(value):
    rate = float(value)
    if not math.isfinite(rate) or rate <= 1:
        raise argparse.ArgumentTypeError('CPU 降速倍率須為大於 1 的有限數字')
    return rate


def compare(root, cpu_rate=DEFAULT_CPU_RATE):
    # 同一倍率的兩個尺寸平行跑。等原速全數跑完，再用新瀏覽器量降速。
    with ThreadPoolExecutor(2) as pool:
        def batch(rate):
            jobs = {name: pool.submit(measure, root, name, rate) for name in SIZES}
            return {name: job.result() for name, job in jobs.items()}

        results = batch(1)
        slow = batch(cpu_rate)
    require(len({r['sha256'] for r in [*results.values(), *slow.values()]}) == 1,
            '不同尺寸或倍率載入的版本不同')
    for name, baseline in results.items():
        require(baseline['browser'] == slow[name]['browser'], '原速和降速使用不同瀏覽器')
        # 沿用原本的 pixel.routes、s25.routes，方便與降速功能加入前的基準對照。
        baseline['throttled'] = dict(slow[name], note='瀏覽器 CPU 降速模擬慢手機，不等於手機實機測試。')
    return results


def verify(results):
    slow = [results[size]['throttled'] for size in SIZES]
    require(all(r['cpu_rate'] == 6 for r in slow), '驗收須用六倍降速')
    rows = [route for r in slow for route in r['routes']]
    worst = max(row['p95_ms'] for row in rows)
    count = sum(row['over_50ms'] for row in rows)
    print(f'降速六倍，{len(rows)} 條路徑，最高 P95 {worst} ms，超過 50 ms 共 {count} 格', file=sys.stderr)
    require(worst < 50 and count <= 10, '翻頁未達標')


# 另開一輪量測。觀察器和 getAnimations 不進正式的畫格測試。
PROBE = """
window.__tripMeasure=(k,d)=>(window.ms[k]??=[]).push(d);
function resetProbe(){
  window.ms={};window.writes={};window.transitions={};
}
resetProbe();
const count=(obj,k)=>obj[k]=(obj[k]||0)+1;
new MutationObserver(rs=>{
  for(const {target:e} of rs)count(writes,e.id || e.classList[0] || e.localName);
}).observe(document,{subtree:true,attributes:true,attributeFilter:['style']});
document.addEventListener('transitionrun',e=>{
  const root=e.target.closest('#strip,#dock,#toast,#back,#paper');
  if(root)count(transitions,root.id+' '+e.propertyName);
});
window.census=()=>{
  const running={},paused={};
  for(const a of document.getAnimations()){
    if(a.effect.getTiming().iterations!==Infinity)continue;
    count(a.playState==='paused'?paused:running,a.animationName);
  }
  return {running,paused};
};
"""


def diagnose(root, cpu_rate):
    with handset('s25') as (page, errors):
        page.add_init_script(PROBE)
        digest = open_site(page, root)
        go_day(page, 0)
        session = page.context.new_cdp_session(page)
        session.send('Performance.enable')
        session.send('Emulation.setCPUThrottlingRate', {'rate': cpu_rate})

        def metrics():
            return {m['name']: m['value'] for m in session.send('Performance.getMetrics')['metrics']}

        rows = []
        try:
            for pair in routes(page.locator('#pager > .day').count()-1):
                animations = page.evaluate('() => {resetProbe();return census()}')
                before = metrics()
                gaps = page.evaluate(SWIPE, list(pair))
                after = metrics()
                detail = page.evaluate('() => ({ms,writes,transitions})')
                costs = {k: round((after[k]-before[k])*1000, 2)
                         for k in ('LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration')}
                phases = {k: dict(count=len(v), max_ms=round(max(v), 2)) for k, v in detail.pop('ms').items()}
                rows.append(dict(pair=pair, animations=animations, costs_ms=costs, phases=phases,
                                 **stats(gaps), **detail))
                require(not errors, f'{pair} 程式錯誤 {errors}')
        finally:
            session.detach()
        return dict(sha256=digest, size=SIZES['s25'], cpu_rate=cpu_rate, routes=rows)


class SwipeTest(unittest.TestCase):
    """不開瀏覽器的對照測試：python -B -m unittest discover -s test -p swipe.py"""

    def setUp(self):
        self.traces = []

        @contextmanager
        def fake_handset(size):
            page = Mock()
            page.locator.return_value.count.return_value = self.days + 1
            cdp = page.context.new_cdp_session.return_value
            pairs = []

            def evaluate(script, arg=None):
                if script == SWIPE:
                    pairs.append(tuple(arg))
                    return [8, 50, 51, 9]
                if script == 'navigator.userAgent':
                    return 'synthetic'

            page.evaluate.side_effect = evaluate
            self.traces.append((size, pairs, cdp))
            yield page, []

        fake = patch.dict(globals(), handset=fake_handset, open_site=lambda *_: 'same')
        fake.start()
        self.addCleanup(fake.stop)

    def test_routes_and_runs(self):
        for self.days, expected in [(1, [(0, 1), (1, 0)]),
                                    (2, [(0, 1), (1, 2), (2, 1), (1, 0)])]:
            for size in ('pixel', 's25'):
                report = measure(None, size)
                self.assertEqual(self.traces[-1][1], expected * 5)
                self.assertEqual([(r['start'], r['end']) for r in report['routes']], expected)
                for route in report['routes']:
                    self.assertEqual(len(route['runs']), 5)
                    self.assertEqual((route['intervals'], route['over_50ms'], route['max_ms']), (20, 5, 51))

    def test_percentile_and_threshold(self):
        self.assertEqual(stats([80] + [50] * 18 + [8]),
                         dict(intervals=20, p95_ms=50, over_50ms=1, max_ms=80))
        for gaps in ([], [0], [-1], [math.inf]):
            with self.assertRaises(RuntimeError):
                stats(gaps)

    def test_cpu_comparison(self):
        self.days = 2
        result = compare(None, 4.5)
        self.assertEqual(set(result), {'pixel', 's25'})
        for size, baseline in result.items():
            slow = baseline['throttled']
            self.assertEqual((baseline['cpu_rate'], slow['cpu_rate']), (1, 4.5))
            self.assertIn('實機', slow['note'])
            self.assertEqual(baseline['routes'], slow['routes'])
            traces = [(pairs, cdp) for name, pairs, cdp in self.traces if name == size]
            self.assertEqual([len(pairs) for pairs, _ in traces], [20, 20])
            traces[0][1].send.assert_not_called()
            traces[1][1].send.assert_any_call('Emulation.setCPUThrottlingRate', {'rate': 4.5})
            traces[1][1].detach.assert_called_once()

    def test_invalid_rate(self):
        for value in ('-2', '0', '1', 'nan', 'inf'):
            with self.assertRaises(argparse.ArgumentTypeError):
                slowdown(value)

    def test_slow_gate(self):
        def report(worst, count):
            row = dict(p95_ms=worst, over_50ms=count)
            return {size: dict(throttled=dict(cpu_rate=6, routes=[row])) for size in SIZES}
        verify(report(49.9, 5))
        for result in (report(50, 0), report(49.9, 6)):
            with self.assertRaises(RuntimeError):
                verify(result)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=built)
    parser.add_argument('--cpu-rate', type=slowdown, default=DEFAULT_CPU_RATE,
                        help='CPU 降速倍率，預設 %(default)s，另保留原速 1 倍')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--verify', action='store_true', help='輸出報告後檢查六倍降速門檻')
    mode.add_argument('--diagnose', action='store_true', help='S25 單輪分段量測，不作為驗收成績')
    parser.add_argument('--out', type=Path, help='另存 UTF-8 JSON')
    args = parser.parse_args()
    result = diagnose(args.root, args.cpu_rate) if args.diagnose else compare(args.root, args.cpu_rate)
    report = json.dumps(result, indent=2, ensure_ascii=False)
    if args.out:
        args.out.write_text(report+'\n', encoding='utf-8')
    else:
        print(report)
    if args.verify:
        verify(result)
