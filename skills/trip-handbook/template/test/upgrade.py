"""python test/upgrade.py <舊版資料夾> [同一旅程的候選版資料夾]

省略候選版可先跑舊版重開基準。三個階段共用網址、分頁和暫存設定檔。
攔截網頁請求直接回傳本機成品，隔離 Service Worker，離線更新另由離線測試驗收。
"""
import argparse
import json
import os
import re
import sys
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import Error, sync_playwright
from fixtures.compat.make import saved, ticket

URL = 'http://127.0.0.1/'
SIZES = {'pixel': (412, 800, 2.625), 's25': (360, 680, 3)}


def built(value):
    root = Path(value).resolve()
    if not (root / 'index.html').is_file():
        raise argparse.ArgumentTypeError('請指定含 index.html 的建置資料夾')
    return root


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


@contextmanager
def handset(size='pixel'):
    w, h, scale = SIZES[size]
    want = os.environ.get('BROWSER')
    with sync_playwright() as p, TemporaryDirectory(prefix='handbook-') as profile:
        for channel in ([want] if want else ['msedge', 'chrome', None]):
            try:
                context = p.chromium.launch_persistent_context(
                    profile, channel=channel, headless=True, args=['--mute-audio'],
                    viewport={'width': w, 'height': h}, device_scale_factor=scale,
                    is_mobile=True, has_touch=True, service_workers='block')
                break
            except Error as exc:
                last = exc
        else:
            raise SystemExit(f'無法啟動瀏覽器：{last}')
        try:
            context.add_init_script("""
              document.addEventListener('play', e => {e.target.muted=true}, true);
              if(window.AudioContext) window.AudioContext=class extends AudioContext {
                constructor(...args){super(...args);this.suspend()}
                resume(){return Promise.resolve()}
              };
            """)
            page = context.pages[0] if context.pages else context.new_page()
            page.set_default_timeout(8000)
            page.set_default_navigation_timeout(30000)
            errors = []
            page.on('pageerror', lambda error: errors.append(error.name))
            yield page, errors
        finally:
            context.close()


def open_site(page, root):
    html = (root / 'index.html').read_bytes()
    digest = sha256(html).hexdigest()

    def respond(route):
        url = route.request.url
        if url == URL:
            return route.fulfill(body=html, content_type='text/html; charset=utf-8',
                                 headers={'Cache-Control': 'no-store', 'X-Build': digest})
        name = urlsplit(url).path.lstrip('/')
        if url.startswith(URL) and re.fullmatch(r'icon-(180|512)\.png|manifest\.webmanifest|webp-[\da-f]+\.json', name):
            path = root / name
            if path.is_file() and path.resolve().parent == root:
                return route.fulfill(path=path)
        route.abort()

    page.unroute('**/*')
    page.route('**/*', respond)
    response = page.goto(URL)
    require(response and response.headers.get('x-build') == digest, '載入版本錯誤')
    page.wait_for_selector('#pager .day')
    page.wait_for_selector('#boot', state='detached')
    return digest


# 只比較影響索引的內容，輸出不含旅程名稱、存檔鍵或路徑。
LAYOUT = """() => {
  const {trip,days,source,luggage,flights}=DATA, {booking,todo,costs}=source;
  return {key:trip.key, stops:days.map(d=>d[6].length), costs:costs.length+days.length,
    lists:{book:booking.length,todo:todo.length,pack:luggage.length},
    order:[days.map(d=>d[6].map(s=>s[1])),booking.map(b=>[b.id,b.k,b.n]),
           todo,luggage,costs,trip.hotels,flights],
    ids:[...new Set([...flights.map((_,i)=>'f'+i),...trip.hotels.map((_,i)=>'h'+i),
                     ...booking.map((b,i)=>b.k||'b'+i)])].sort()};
}"""

# 直接依舊版契約存取，避免引擎和測試一起改名後仍通過。只在第一次寫入測資。
WALLET = """async ({key,seed}) => {
  const request = r => new Promise((ok,no)=>{
    r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error);
    r.onupgradeneeded=()=>r.transaction.abort();
  });
  const db=await request(indexedDB.open(key+'-wallet',1));
  try {
    const t=db.transaction('tickets',seed?'readwrite':'readonly'), s=t.objectStore('tickets');
    const done=new Promise((ok,no)=>{t.oncomplete=()=>ok();t.onabort=()=>no(t.error)});
    if(seed) for(const [k,bytes] of Object.entries(seed))
      s.put(new File([Uint8Array.from(bytes)],'paper.png',{type:'image/png'}),k);
    const [keys,files]=await Promise.all([request(s.getAllKeys()),request(s.getAll()),done]);
    return Object.fromEntries(await Promise.all(files.map(async(f,i)=>
      [keys[i],Array.from(new Uint8Array(await f.arrayBuffer()))])));
  } finally {db.close()}
}"""


def storage(page, state, images):
    key = state['k']
    raw = page.evaluate('k=>localStorage.getItem(k)', key)
    # Python 直接比較會把 true 與 1 視為相等。排序後比對 JSON，保留型別。
    require(raw and json.dumps(json.loads(raw), sort_keys=True) == json.dumps(state, sort_keys=True),
            'localStorage 欄位、型別或值改變')
    require(page.evaluate(WALLET, {'key': key}) == images, '票券識別碼或圖片位元組改變')


def tab(page, name):
    page.click(f'#dock [data-go="{name}"]')


def check_ui(page, state, layout, images, edit):
    actual = page.evaluate("""() => Object.fromEntries([
      ...Array.from(document.querySelectorAll('#pager [data-stop]'),b=>['s'+b.dataset.stop,b.ariaChecked==='true']),
      ...Array.from(document.querySelectorAll('#strip [data-page]')).slice(1).map((b,i)=>['day'+i,b.classList.contains('fin')]),
      ...Array.from(document.querySelectorAll('#pager textarea[data-save^=note]'),e=>[e.dataset.save,e.value])
    ])""")
    require(actual == {k: v for k, v in state.items() if re.fullmatch(r's\d+_\d+|(?:day|note)\d+', k)},
            '站點、每日完成或筆記顯示不符')
    if edit:
        state['note0'] += '\n候選版新增'
        page.fill('#pager [data-save=note0]', state['note0'])

    tab(page, 'prep')
    for group, count in layout['lists'].items():
        page.click(f'#prep [data-pm={group}]')
        actual = page.evaluate("""group => Object.fromEntries(group==='book'
          ? Array.from(document.querySelectorAll('#prep [data-bk]'),b=>['book'+b.dataset.bk,b.classList.contains('ok')])
          : Array.from(document.querySelectorAll('#prep [data-chk]'),b=>[b.dataset.chk,b.ariaChecked==='true']))""", group)
        require(actual == {group+str(i): state[group+str(i)] for i in range(count)}, group+' 勾選顯示不符')
        if group != 'book':
            require(page.input_value(f'#prep [data-save=extra{group}]') == state['extra'+group], group+' 補充不符')
    page.click('#prep [data-act=backup]')
    page.fill('#imp', json.dumps({'k': state['k']+'-other'}))
    page.click('[data-act=imp]')
    require(page.is_visible('#dlg[open] #imp'), '接受了其他旅程的備份')
    page.click('#x')

    tab(page, 'cash')
    # 125 實付覆蓋預估 200，第二筆未實付時採預估 40，另加 37.5。
    total = 'NT$ 203' if layout['costs'] > 1 else 'NT$ 163'
    page.wait_for_function("v=>document.querySelector('#sum')?.textContent===v", arg=total)
    require(page.input_value('#cash [data-save=people]') == '2' and
            page.text_content('#cash [data-del="0"] span') == state['exp'][0]['n'], '分帳或記帳項目不符')

    tab(page, 'book')
    page.wait_for_selector('#book #passes', state='attached')
    ids = page.locator('#book [data-tk]').evaluate_all('a=>a.map(b=>b.dataset.tk).sort()')
    require(ids == layout['ids'], '票券按鈕識別碼不符')
    if ids:
        key = ids[0]
        page.evaluate("k=>Array.from(document.querySelectorAll('#book [data-tk]')).find(b=>b.dataset.tk===k).click()", key)
        image = page.locator('#dlg .tix')
        actual = image.evaluate("""async e=>{await e.decode();
          return Array.from(new Uint8Array(await (await fetch(e.src)).arrayBuffer()))}""")
        require(actual == images[key], '出示的票券圖片不符')
        if edit:
            new = ticket(len(ids)+1)
            images[key] = list(new)
            before = image.get_attribute('src')
            page.set_input_files('#pick', {'name': 'new.png', 'mimeType': 'image/png', 'buffer': new})
            page.wait_for_function("u=>{const e=document.querySelector('#dlg .tix');return e && e.src!==u}", arg=before)
        page.click('#x')


def run(old, candidate):
    with handset() as (page, errors):
        original = open_site(page, old)
        layout = page.evaluate(LAYOUT)
        state = saved(layout['key'], layout['stops'], layout['lists'], layout['costs'])
        # 沒有憑證按鈕的手冊仍驗證資料庫，另列實際可出示的張數。
        images = {k: list(ticket(i)) for i, k in enumerate(layout['ids'] or ['compat-only'])}
        page.evaluate('s=>localStorage.setItem(s.k,JSON.stringify(s))', state)
        page.evaluate(WALLET, {'key': layout['key'], 'seed': images})
        stages = []
        for name, root in [('old', old), ('candidate', candidate), ('rollback', old)]:
            digest = open_site(page, root)
            if name != 'candidate':
                require(digest == original, '舊版在檢查中變動')
            require(page.evaluate(LAYOUT) == layout, name+' 存檔鍵或行程索引改變')
            storage(page, state, images)
            check_ui(page, state, layout, images, name == 'candidate')
            storage(page, state, images)
            require(not errors, f'{name} 程式錯誤 {len(errors)} 筆')
            stages.append(dict(stage=name, sha256=digest, differences=0))
        return dict(stages=stages, same_build=original == stages[1]['sha256'],
                    fields=len(state), stops=sum(layout['stops']), lists=layout['lists'],
                    tickets=len(images), ticket_buttons=len(layout['ids']), page_errors=len(errors))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('old', type=built)
    parser.add_argument('candidate', type=built, nargs='?')
    args = parser.parse_args()
    print(json.dumps(run(args.old, args.candidate or args.old), indent=2))
