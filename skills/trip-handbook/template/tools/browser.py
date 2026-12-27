"""建置與檢查共用的靜音瀏覽器。只相依建置工具，鎖版後也能單獨使用。"""
import io
import os
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from PIL import Image
from playwright.sync_api import Error, sync_playwright

MUTE = """
document.addEventListener('play', e => { e.target.muted = true }, true);
for (const key of ['AudioContext', 'webkitAudioContext']) {
  if (window[key]) window[key] = class extends window[key] {
    constructor(...args) { super(...args); this.suspend() }
    resume() { return Promise.resolve() }
  };
}
"""


def launch(p):
    want = os.environ.get('BROWSER')
    for channel in ([want] if want else ['msedge', 'chrome', None]):
        try:
            return p.chromium.launch(channel=channel, args=['--mute-audio'])
        except Error as exc:
            last = exc
    raise SystemExit(f'找不到瀏覽器：裝 Edge 或 Chrome，或跑 python -m playwright install chromium\n{last}')


@contextmanager
def page(w=412, h=800, scale=1, *, errors=None, **options):
    with sync_playwright() as p:
        browser = launch(p)
        try:
            context = browser.new_context(viewport={'width': w, 'height': h},
                                          device_scale_factor=scale, **options)
            context.add_init_script(MUTE)
            g = context.new_page()
            g.set_default_timeout(8000)
            g.set_default_navigation_timeout(30000)
            g.on('pageerror', lambda e: print('ERR', e) if errors is None else errors.append(str(e)[:300]))
            yield g
        finally:
            browser.close()


class _QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(root):
    """每次使用獨立的本機網址，離開區塊就關站，讓離線重開可驗證。"""
    handler = partial(_QuietHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = Thread(target=server.serve_forever, args=(.05,), daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            thread.join()


def go_day(g, index):
    """由日期列換頁，等捲動、日期、粒子畫布與跨頁轉場都到位。"""
    g.locator(f'#strip [data-page="{index}"]').evaluate('b => b.click()')
    g.wait_for_function("""i => {
      const p = document.querySelector('#pager');
      return p.clientWidth && Math.abs(p.scrollLeft - i * p.clientWidth) <= 1 &&
        document.querySelector('#strip [aria-current="date"]')?.dataset.page === String(i) &&
        p.children[i]?.querySelector('.hero .fx') &&
        !document.querySelector('#iris')?.getAnimations().some(a => a.playState === 'running');
    }""", arg=index)


POPUP = "document.getAnimations().filter(a=>a.animationName==='popup')"
ANIMATIONS = """document.querySelector('#pager').children[i].querySelector('.scene')
    .getAnimations({subtree:true}).filter(a=>a.animationName!=='popup')"""


@contextmanager
def scene_page(root, w=412, h=800, scale=1):
    with page(w, h, scale, is_mobile=True, has_touch=True) as g:
        g.goto((root / 'index.html').as_uri())
        g.wait_for_selector('#pager > .day')
        g.wait_for_selector('#boot', state='detached')
        yield g


def screenshot(g, **options):
    return Image.open(io.BytesIO(g.screenshot(**options))).convert('RGB')


def save_grid(rows, out, gap_x, gap_y):
    w = max(image.width for row in rows for image in row) + gap_x
    h = max(image.height for row in rows for image in row) + gap_y
    grid = Image.new('RGB', (w * max(map(len, rows)), h * len(rows)))
    for y, row in enumerate(rows):
        for x, image in enumerate(row):
            grid.paste(image, (x * w, y * h))
    grid.save(out)
    print(out, grid.size)
