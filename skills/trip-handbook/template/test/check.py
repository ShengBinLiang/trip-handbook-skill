"""用法：python test/check.py <輸出資料夾> [pixel|s25|trip|offline ...]"""
import argparse
import json
import subprocess
import sys
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import nullcontext
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import Mock, patch

from playwright.sync_api import TimeoutError
from upgrade import SIZES, built, tab

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from browser import go_day, page, serve

KINDS = (*SIZES, 'trip', 'offline')
AUDIT = """() => {
  const o=[], v=document.querySelector('.view:not([hidden])');
  const r=v.id==='trip' ? document.querySelector('#pager').children[
    document.querySelector('#strip [aria-current="date"]').dataset.page] : v;
  if(r.scrollWidth>r.clientWidth+1)o.push('橫向溢出');
  for(const e of r.querySelectorAll('button,a,input,select')){
    const b=e.getBoundingClientRect();
    if(b.width&&(b.height<44||b.width<44)&&e.type!=='file')
      o.push('太小 '+(e.textContent||e.id).slice(0,12)+Math.round(b.width)+'x'+Math.round(b.height));
  }
  for(const e of r.querySelectorAll('h1,h2,h3,p,span,small,strong,b')){
    if(e.closest('.scene,.hs,#dish,#steam'))continue;
    const b=e.getBoundingClientRect();
    if(b.width&&(b.right>innerWidth+1||b.left<-1))o.push('跑出畫面 '+e.textContent.slice(0,14));
    if(parseFloat(getComputedStyle(e).fontSize)<13)o.push('字太小 '+e.textContent.slice(0,9));
  }
  return [...new Set(o)].slice(0,12);
}"""
SHEETS = r"""async () => {
  const bad=/undefined|\[object|NaN|null/, body=document.querySelector('#body');
  for(const [name,open,items] of [['預約',openBk,BOOK],['美食',openFood,FOOD],
      ['花費',openCost,COSTS],['下車點',openMap,MAPS],['飯店',openHotel,HOTELS],['航班',openFlight,FL]]){
    for(let i=0;i<items.length;i++){
      await open(i);
      if(bad.test(body.textContent))return name+i;
    }
  }
  return true;
}"""
BOTTOM = """() => {
  const v=document.querySelector('.view:not([hidden])');
  v.scrollTop=1e6;
  return v.querySelector('.pad').lastElementChild.getBoundingClientRect().bottom
    <= document.querySelector('#dock').getBoundingClientRect().top;
}"""
BROKEN = "[...document.images].filter(i=>i.src&&i.complete&&!i.naturalWidth).length"
SAVED = "JSON.parse(localStorage.getItem(DATA.trip.key))"

# 在第一站與下一站之間取樣，一天的旅程也能測，且不會跨到隔天。
TRIP_TIME = """() => {
  const {trip,cfg:{t0}}=DATA, d=Math.min(1,t0.length-1);
  const [first,next=1440]=t0[d], minute=Math.min(first+60,next-1);
  return [d+1,Date.parse(trip.start+'T00:00:00Z')+d*864e5+minute*6e4-trip.tz*36e5];
}"""


def check_trip(g, url, ok):
    g.goto(url)
    day, ms = g.evaluate(TRIP_TIME)
    g.clock.set_fixed_time(datetime.fromtimestamp(ms/1000, timezone.utc))
    g.reload()
    g.wait_for_selector('#boot', state='detached')
    ok('打開就是今天', g.locator('#strip [aria-current=date]').get_attribute('data-page') == str(day))
    ok('標出現在這站', g.evaluate("document.querySelector('.stop.cur')?.dataset.k==='0'"))


def check_offline(g, root, ok):
    with serve(root) as url:
        g.goto(url)
        # 用同步條件等首次開啟的頁面被接管且啟用完成，避免重載打斷接管。
        g.wait_for_function("() => navigator.serviceWorker.controller?.state==='activated'")
    g.context.set_offline(True)
    g.reload()
    g.wait_for_selector('#boot', state='detached')
    ok('沒網路也能打開', g.evaluate("document.querySelectorAll('.day').length===DATA.days.length+1"))
    go_day(g, 1)
    ok('離線圖片都在', g.evaluate(BROKEN) == 0)


def layout(g, days, ok):
    bad = {}
    for index in range(days+1):
        go_day(g, index)
        g.evaluate("document.querySelectorAll('.pre').forEach(e=>e.classList.remove('pre'))")
        g.wait_for_timeout(700)  # 等站點的位移動畫結束再量邊界。
        issues = g.evaluate(AUDIT)
        if issues:
            bad[f'第{index}頁'] = issues
    for name in ('food', 'book', 'prep', 'cash'):
        tab(g, name)
        g.wait_for_selector(f'#{name} .pad', state='attached')
        g.wait_for_timeout(500)
        issues = g.evaluate(AUDIT)
        if issues:
            bad[name] = issues
        if not g.evaluate(BOTTOM):
            bad[name+'底部'] = '被選單蓋住'
    ok('版面', bad or True)
    ok('每張面板都打得開', g.evaluate(SHEETS))
    g.evaluate("document.querySelector('#dlg').close()")
    tab(g, 'trip')


def celebrate(g, album):
    if not album:
        # 舊版可能有延遲出現的專屬演出，也可能只有彩紙。
        g.wait_for_timeout(1500)
        g.wait_for_selector('#award', state='detached', timeout=9600)
        return
    animation = '#award .press' if album == 'book' else '#award .peel'
    try:
        g.wait_for_selector(animation, state='attached', timeout=3000)
    except TimeoutError:
        return False, False
    try:
        g.wait_for_selector('#award', state='detached', timeout=9600)
    except TimeoutError:
        return True, False
    return True, True


def completion(g, ok):
    go_day(g, 1)
    # 由成品宣告的獎勵決定驗收項目。沒有相簿的旅程仍驗證完成與取消。
    kind = g.evaluate('DATA.album?.kind')
    album = kind if kind in ('book', 'map', 'picture') else None
    g.evaluate("""document.querySelectorAll('#pager [data-stop^="0_"]').forEach(e=>e.click())""")
    ok('勾完一天', g.evaluate(SAVED + ".day0===true&&document.querySelectorAll('#strip .fin').length===1"))

    award = celebrate(g, album)
    if album:
        ok('集章動畫', award[0])
        ok('慶祝畫面會自己關', award[1])
        ok('只完成一天', g.evaluate("""() => {
          const days=DATA.days, root=document.querySelector('#album');
          if(!root || !document.querySelector('#pager .day:nth-child(2) .piece.got'))return false;
          if(DATA.album.kind!=='book')
            return root.querySelectorAll('svg>path[fill="#f3ead8"]').length===days.length-1;
          const leaves=[...root.querySelectorAll('.leaf')];
          return leaves.length===days.length &&
            leaves.every((l,d)=>l.querySelectorAll('.on').length===(d?0:days[0][6].length));
        }"""))
    first = g.locator('#pager [data-stop="0_0"]')
    first.evaluate('b => b.click()')
    undone = g.evaluate(SAVED + ".day0===false&&!document.querySelector('#strip .fin')")
    if album:
        undone = undone and g.evaluate("!!document.querySelector('#pager .day:nth-child(2) .piece:not(.got)')")
    ok('取消打勾會退回', undone)
    first.evaluate('b => b.click()')
    celebrate(g, album)


def navigation(g, ok):
    if g.evaluate("DAYS.some(d=>d[6].some(s=>s[4]))"):
        ok('導航有地名', g.evaluate("""() => {
          const a=[...document.querySelectorAll('.stop a.btn')].map(a=>decodeURIComponent(a.href));
          return a.length>0 && a.every(x=>/(keyword|query)=[^&]+/.test(x));
        }"""))
    if not g.evaluate('HOTELS.length'):
        return
    g.evaluate('openHotel(0)')
    g.fill('#body [data-save=hotel0]', '測試飯店')
    g.fill('#body [data-save=addr0]', '測試路 1 號')
    taxi = g.evaluate('!!TRIP.taxi')
    ok('填飯店後出現按鈕', g.locator('#ha .btn').count() == (2 if taxi else 1))
    if taxi:
        g.locator('#ha [data-taxi]').click()
        ok('給司機看的卡片', bool(g.inner_text('.to')) or '空白')
    g.click('#x')


def cash_and_tickets(g, root, ok):
    tab(g, 'cash')
    currency = g.evaluate('CUR&&CUR.code')
    if currency:
        g.click(f'[data-cy="{currency}"]')
        g.fill('#rate', '4.5')
    g.fill('#amt', '100')
    g.fill('#memo', '晚餐')
    g.click('[data-act=addcost]')
    g.wait_for_timeout(1100)
    total = g.inner_text('#sum')
    ok('記帳換匯', total == ('NT$ 450' if currency else 'NT$ 100') or total)

    tab(g, 'book')
    g.wait_for_selector('#passes', state='attached')
    tickets = g.locator('#book [data-tk]:visible')
    if not g.evaluate('!!(FL.length || HOTELS.length || BOOK.length)'):
        return False
    tickets.first.click()
    g.set_input_files('#pick', root / 'icon-180.png')
    g.wait_for_selector('#dlg .tix')
    ok('放入憑證', g.locator('.tix').count() == 1)
    g.click('#x')
    return True


def draw(g, ok):
    tab(g, 'food')
    if g.evaluate("FOOD.some(f=>f.g!=='禮')"):
        start = time.perf_counter()
        g.click('.draw .btn')
        g.wait_for_selector('#body h2', state='visible')
        elapsed = time.perf_counter() - start
        ok('抽餐廳有完整動畫', elapsed > 1.2 or f'{elapsed:.1f} 秒就出結果')
        g.click('#x')


def backup(g, ticket, ok):
    saved = g.evaluate('localStorage.getItem(DATA.trip.key)')
    g.reload()
    g.wait_for_selector('#boot', state='detached')
    tab(g, 'cash')
    ok('重開後資料還在', g.evaluate("""!!document.querySelector('#strip [data-page="1"].fin')
       && document.querySelectorAll('#cash [data-del]').length===1"""))
    ok('憑證還在', g.evaluate("tdb('keys').then(k=>k.length)") == int(ticket))

    # 清除本次測試的旅程再重載，從準備頁操作還原，不改寫記憶體中的狀態。
    g.evaluate('localStorage.removeItem(DATA.trip.key)')
    g.reload()
    g.wait_for_selector('#boot', state='detached')
    tab(g, 'prep')
    g.click('#prep [data-act=backup]')
    g.fill('#imp', saved)
    g.click('[data-act=imp]')
    ok('備份可還原', g.evaluate(SAVED + """.day0===true &&
       !!document.querySelector('#strip [data-page="1"].fin')"""))
    g.click('#prep [data-act=backup]')
    g.fill('#imp', json.dumps({'k': json.loads(saved)['k']+'-other', 'todo0': True}))
    g.click('[data-act=imp]')
    ok('別趟旅程的備份會擋下', g.is_visible('#dlg[open] #imp') and g.evaluate('!' + SAVED + '.todo0'))
    g.click('#x')


def turn(g, days, ok):
    # 保留原有的停滑後 2 秒 FPS 門檻；滑動期間的逐格數據由 swipe.py 記錄。
    go_day(g, days-1)
    g.evaluate("""i => {
      const p=document.querySelector('#pager');
      p.scrollTo({left:i*p.clientWidth,behavior:'smooth'});
    }""", days)
    g.wait_for_timeout(1300)
    current = g.locator('#strip [aria-current=date]').get_attribute('data-page')
    ok('左右滑換天', current == str(days) or current)
    fps = g.evaluate("""new Promise(r=>{
      let n=0,t=performance.now();
      (function k(){n++;performance.now()-t<2000?requestAnimationFrame(k):r(n/2)})()
    })""")
    ok(f'流暢度 {fps:.0f} fps', fps >= 50 or f'{fps:.0f}')
    ok('沒有破圖', g.evaluate(BROKEN) == 0)


def check_phone(g, root, url, ok):
    g.goto(url, wait_until='commit')
    try:
        g.wait_for_selector('#boot', state='attached')
        boot = True
    except TimeoutError:
        boot = False
    ok('開場動畫', boot)
    g.wait_for_load_state()
    g.wait_for_selector('#boot', state='detached')
    days = g.evaluate('DATA.days.length')
    layout(g, days, ok)
    completion(g, ok)
    navigation(g, ok)
    ticket = cash_and_tickets(g, root, ok)
    draw(g, ok)
    backup(g, ticket, ok)
    # 還原會重建行程與日期列，重開後再由可見的日期按鈕操作。
    g.reload()
    g.wait_for_selector('#boot', state='detached')
    turn(g, days, ok)


def run(root, kind):
    out, errors = [], []

    def ok(name, value):
        prefix = 'OK  ' if value is True else 'FAIL'
        detail = '' if value is True else f' → {value}'
        out.append(f'{prefix} {kind} {name}{detail}')

    w, h, dpr = SIZES.get(kind, SIZES['pixel'])
    with page(w, h, dpr if kind in SIZES else 1, errors=errors, is_mobile=True, has_touch=True,
              reduced_motion='reduce' if kind == 's25' else 'no-preference') as g:
        if kind == 'offline':
            check_offline(g, root, ok)
        else:
            with serve(root) as url:
                if kind == 'trip':
                    check_trip(g, url, ok)
                else:
                    check_phone(g, root, url, ok)
        ok('沒有程式錯誤', errors or True)
    return out


class OfflineTest(unittest.TestCase):
    """不開瀏覽器的對照測試：python -B -m unittest discover -s test -p check.py"""

    def check_states(self, *states):
        # 每一格是 (active.state, 這頁是否已被接管)。直接跑檢查用的 JS。
        def wait(script):
            nonlocal states
            # Playwright 先判斷回傳值是否為真，Promise 即使解出 false 也會停止輪詢。
            probe = """
              for(const [i,[state,claimed]] of %s.entries()){
                const active=state && {state};
                const navigator={serviceWorker:{getRegistration:async()=>({active}),
                  controller:claimed ? active : null}};
                if((%s)()){console.log(i); break}
              }
            """ % (json.dumps(states), script)
            hit = subprocess.check_output(['node', '-e', probe], text=True).strip()
            if not hit:
                raise TimeoutError(script)
            states = states[int(hit):]

        def reload():
            nonlocal states
            if not g.context.set_offline.called and states[0][0] != 'activated':
                # 模擬提早重載，claim 發生在兩頁交替時，新頁一直沒有 controller。
                states = [('activated', False)]
            else:
                g.context.set_offline.assert_called_once_with(True)
                self.assertEqual(states[0], ('activated', True))

        self.g = g = Mock()
        g.wait_for_function.side_effect = wait
        g.reload.side_effect = reload
        g.evaluate.side_effect = [True, 0]
        with patch.dict(globals(), serve=lambda _: nullcontext('http://localhost/'), go_day=Mock()):
            check_offline(g, None, Mock())
        g.reload.assert_called_once_with()

    def test_slow_install(self):
        self.check_states((None, False), ('activating', False), ('activating', True), ('activated', True))

    def test_late_controller(self):
        self.check_states(('activated', False), ('activated', True))

    def test_not_ready(self):
        for state in [(None, False), ('activating', True), ('activated', False)]:
            with self.subTest(state=state):
                with self.assertRaises(TimeoutError):
                    self.check_states(state)
                self.g.context.set_offline.assert_not_called()
                self.g.reload.assert_not_called()


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=built)
    parser.add_argument('kinds', nargs='*', choices=KINDS)
    args = parser.parse_args()
    with ThreadPoolExecutor(2) as pool:
        reports = pool.map(lambda kind: run(args.root, kind), args.kinds or KINDS)
        results = [line for report in reports for line in report]
    print('\n'.join(results))
    sys.exit(any(line.startswith('FAIL') for line in results))
