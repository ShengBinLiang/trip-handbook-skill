"""python tools/release.py <引擎版本> <新資料夾>

只收白名單內與來源 commit 一致的建置程式。輸出 engine.lock 和 vendor/handbook/，
不帶 Git 目錄、旅程、測資、圖層、字型或本機路徑。這個步驟不發布。
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

ENGINE = Path(__file__).resolve().parents[1]
VENDOR = 'vendor/handbook'
LOCK = 'engine.lock'
PRIVATE_PATH = re.compile(rb'\b[a-z]:[\\/]|file://|[\\/](?:users|home|private)[\\/]', re.I)


def validate(ok, message):
    if not ok:
        raise ValueError(message)


def local(root, name):
    path = root
    for part in name.split('/'):
        path = path / part
        validate(not path.is_symlink() and not path.is_junction(), f'拒絕連結：{name}')
    return path


def folder(value):
    root = Path(os.path.abspath(value))
    validate(root.resolve() == root, '資料夾路徑含有連結')
    return root


def whitelist():
    config = json.loads(local(ENGINE, 'engine-files.json').read_text(encoding='utf-8'))
    names = config['files']
    validate(type(config['trip_format']) is int and config['trip_format'] > 0, '旅程格式版本錯誤')
    validate(isinstance(names, list) and len(names) == len(set(names)), '白名單格式錯誤或有重複檔案')
    for name in names:
        validate(re.fullmatch(r'build\.py|normalize\.js|tools/(?:browser\.py|flat\.js)|'
                              r'(?:src|lib)/[a-z][a-z0-9_-]*\.(?:js|css|html|py)', name)
                 and Path(name).stem not in {'data', 'scenes', 'character', 'parts', 'stickers', 'rewards'},
                 f'禁止封裝：{name}')
    validate({'build.py', 'normalize.js', 'src/app.js'} <= set(names), '白名單缺少引擎入口')
    return config


def sha(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(hashes):
    # 用排序後的相對檔名和逐檔雜湊識別內容，不受版本號、目錄及時間影響。
    return sha(json.dumps(hashes, sort_keys=True, separators=(',', ':')).encode())


def check_lock(lock):
    validate(isinstance(lock, dict) and set(lock) == {'version', 'source_commit', 'trip_format', 'sha256', 'files'},
             'engine.lock 欄位錯誤')
    validate(re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,63}', lock['version']), '引擎版本格式錯誤')
    validate(re.fullmatch(r'[0-9a-f]{40}(?:[0-9a-f]{24})?', lock['source_commit']), '來源 commit 格式錯誤')
    validate(type(lock['trip_format']) is int and lock['trip_format'] > 0, '旅程格式版本錯誤')
    hashes = lock['files']
    validate(isinstance(hashes, dict) and
             {'build.py', 'normalize.js', 'src/app.js'} <= hashes.keys() <= set(whitelist()['files']),
             'engine.lock 缺少入口或包含未授權檔案')
    validate(all(re.fullmatch('[0-9a-f]{64}', h) for h in hashes.values()) and
             lock['sha256'] == fingerprint(hashes), 'engine.lock 內容雜湊不符')


def read_files(root, names):
    files = {}
    for name in names:
        path = local(root, name)
        validate(path.is_file(), f'缺少引擎檔案：{name}')
        data = path.read_bytes()
        validate(not PRIVATE_PATH.search(data), f'引擎含有本機路徑：{name}')
        files[name] = data
    return files


def write_copy(root, lock, files):
    for name, data in files.items():
        path = root / VENDOR / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    (root / LOCK).write_text(json.dumps(lock, indent=2, sort_keys=True)+'\n', encoding='utf-8', newline='\n')


def summary(lock):
    return {**lock, 'files': len(lock['files'])}


def release(version, dest):
    validate(not dest.exists(), '請指定新的版本包資料夾')
    config = whitelist()
    files = read_files(ENGINE, config['files'])

    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ENGINE)

    commit = git('rev-parse', 'HEAD').decode().strip()
    for name, data in files.items():
        validate(git('cat-file', 'blob', f'{commit}:./{name}') == data, f'與來源 commit 不符：{name}')
    hashes = {name: sha(data) for name, data in files.items()}
    lock = dict(version=version, source_commit=commit, trip_format=config['trip_format'],
                sha256=fingerprint(hashes), files=hashes)
    check_lock(lock)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=dest.parent) as tmp:
        staged = Path(tmp) / 'package'
        write_copy(staged, lock, files)
        staged.rename(dest)
    return summary(lock)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('version')
    parser.add_argument('dest', type=folder)
    args = parser.parse_args()
    try:
        print(json.dumps(release(args.version, args.dest), indent=2))
    except (OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        sys.exit(f'無法封裝：{exc}')
