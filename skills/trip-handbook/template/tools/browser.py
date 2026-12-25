import os
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
def launch(p):
    want=os.environ.get('BROWSER'); err=None
    for ch in([want] if want else['msedge','chrome',None]):
        try: return p.chromium.launch(channel=ch,args=['--mute-audio'])
        except Exception as e: err=e
    raise SystemExit(f'找不到瀏覽器：裝 Edge 或 Chrome，或跑 python -m playwright install chromium\n{err}')
@contextmanager
def page(w=412,h=800,scale=1,**k):
    with sync_playwright() as p:
        b=launch(p); g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,**k).new_page(); g.on('pageerror',lambda e:print('ERR',e))
        try: yield g
        finally: b.close()
