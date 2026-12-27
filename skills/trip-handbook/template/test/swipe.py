"""python test/swipe.py <建置資料夾>。兩種尺寸依序跑，每個相鄰頁面來回各五次。"""
import argparse
import json
import math
import sys

from upgrade import SIZES, built, handset, open_site, require

REPEATS = 5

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


def measure(root, size):
    with handset(size) as (page, errors):
        digest = open_site(page, root)
        days = page.locator('#pager > .day').count()-1
        require(days > 0, '沒有可翻的行程頁')
        page.evaluate("""() => document.querySelector('#strip [data-page="0"]').click()""")
        page.wait_for_function("""() => document.querySelector('#pager').scrollLeft===0 &&
          document.querySelector('#pager .day:first-child .hero .fx') &&
          !document.querySelector('#iris').getAnimations().some(a=>a.playState==='running')""")
        samples = {pair: [] for pair in routes(days)}
        for _ in range(REPEATS):
            for pair, runs in samples.items():
                runs.append(page.evaluate(SWIPE, list(pair)))
                require(not errors, f'{size} {pair} 程式錯誤 {len(errors)} 筆')
        report = []
        for (start, end), runs in samples.items():
            report.append(dict(start=start, end=end, runs=[stats(r) for r in runs],
                               **stats([ms for r in runs for ms in r])))
        return dict(sha256=digest, browser=page.evaluate('navigator.userAgent'),
                    size=SIZES[size], routes=report)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=built)
    args = parser.parse_args()
    results = {name: measure(args.root, name) for name in SIZES}
    require(len({r['sha256'] for r in results.values()}) == 1, '兩種尺寸載入的版本不同')
    print(json.dumps(results, indent=2))
