"""python -B test/join.py [--no-browser]。比較接合前後的合成手冊、三種獎勵與升級回退。"""
import argparse
import io
import subprocess
import sys
import tarfile
from pathlib import Path
from tempfile import TemporaryDirectory

from fixtures.compat import make

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))
from tools.release import whitelist, read_files


def previous(root):
    # E21～E23 拆分前最後可用版本。只取引擎，用同一份測資建置。
    archive = subprocess.check_output(['git', 'archive', '41e4428:skills/trip-handbook/template'], cwd=ENGINE.parents[2])
    with tarfile.open(fileobj=io.BytesIO(archive)) as files:
        files.extractall(root, filter='data')


def build(engine, project, dest):
    subprocess.run([sys.executable, '-B', engine / 'build.py', project, dest], check=True)


AWARDS = """async () => {
 const click=k=>document.querySelector('[data-stop="0_'+k+'"]').click();
 const state=()=>JSON.parse(localStorage.getItem(DATA.trip.key));
 const wait=()=>new Promise(r=>setTimeout(r,900));
 let n=0;
 const observer=new MutationObserver(rs=>{
   for(const r of rs)for(const a of r.addedNodes)if(a.id==='award')n++;
 });
 observer.observe(document.querySelector('#app'),{childList:true});
 click(0);
 const partial=state().s0_0===true && !state().day0 &&
   (DATA.album.kind!=='book'||document.querySelectorAll('#album .seal.on').length===1);
 click(1);await wait();
 const done=state().day0===true && !!document.querySelector('#strip .fin') &&
   !!document.querySelector('.piece.got') && n===1 &&
   !!document.querySelector('#award .press,#award .peel');
 document.querySelector('#award').click();click(1);
 const undo=state().day0===false && !document.querySelector('#strip .fin,.piece.got');
 click(1);click(1);await wait();
 const cancel=n-1;
 click(1);click(1);click(1);await wait();
 observer.disconnect();
 return [partial,done,undo,cancel,n-1-cancel];
}"""


# 還原會整批重建日期頁。回到原頁即應能播放，不必先滑到別天再滑回來。
RESTORE = """() => {
 const click=s=>document.querySelector(s).click();
 click('#dock [data-go="prep"]');
 click('#prep [data-act="backup"]');
 document.querySelector('#imp').value=JSON.stringify({k:DATA.trip.key,hi:1,note0:'還原測試'});
 click('#dlg [data-act="imp"]');
 click('#dock [data-go="trip"]');
 const sky=document.querySelector('#pager .day .scene i');
 sky.classList.add('sway');
 const style=getComputedStyle(sky);
 return document.querySelector('[data-save="note0"]').value==='還原測試' &&
   style.animationName==='sway' && style.animationPlayState==='running';
}"""


def browser(root, kinds):
    from upgrade import run, handset, open_site, require
    result = run(root / 'base', root / 'book')
    print(result)
    require(not result['same_build'], '未驗到候選版')
    with handset() as (page, errors):
        for kind in kinds:
            open_site(page, root / kind)
            require(page.evaluate('DATA.album.kind') == kind, '相簿種類錯誤')
            result = page.evaluate(AWARDS)
            print(kind, result)
            require(result == [True, True, True, 0, 1] and not errors, f'{kind} 發獎錯誤 {errors}')
            page.evaluate('localStorage.removeItem(DATA.trip.key)')
        open_site(page, root / 'book')
        require(page.evaluate(RESTORE) and not errors, f'還原後場景未播放 {errors}')
        print('還原後原頁場景正常播放')


def check(root, no_browser):
    previous(root / 'engine')
    make.build(root, False)
    project = root / 'project'
    data = project / 'data.js'
    source = data.read_text(encoding='utf-8')
    kinds = ('map', 'picture', 'book')
    failed = []
    for kind in kinds:
        print(kind, flush=True)
        data.write_text(source + "module.exports.trip.album={kind:'" + kind + "',art:'sky'};", encoding='utf-8')
        build(root / 'engine', project, root / 'base')
        build(ENGINE, project, root / kind)
        result = subprocess.run(['node', ENGINE / 'test/progress.js', root / 'base/index.html',
                                 root / kind / 'index.html'])
        if result.returncode:
            failed.append(kind)
    if failed:
        raise RuntimeError(f'進度對照失敗 {failed}')
    files = read_files(ENGINE, whitelist()['files'])
    html = (root / 'book/index.html').read_bytes()
    for name in ('progress', 'album', 'playback', 'offline'):
        script = files[f'src/{name}.js'].replace(b'\r\n', b'\n').strip()
        if html.count(script) != 1:
            raise RuntimeError(f'{name} 未內嵌或有重複')
    print('白名單', len(files), '檔，4 個模組各內嵌一次')
    if not no_browser:
        browser(root, kinds)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--no-browser', action='store_true')
    with TemporaryDirectory(dir=ENGINE, suffix='.tmp') as tmp:
        check(Path(tmp), parser.parse_args().no_browser)
