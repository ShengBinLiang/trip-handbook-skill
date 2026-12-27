"""離線檢查與鎖版。只有 apply 會寫入目標專案。

python tools/pin.py check <專案或版本包>
python tools/pin.py preview <版本包> <專案>
python tools/pin.py apply <版本包> <專案>
"""
import argparse
import json
import re
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from release import LOCK, VENDOR, check_lock, folder, local, read_files, sha, summary, validate, write_copy


def check_browser_cache(cache):
    # 向量建置會匯入 browser.py。僅容許它的 CPython 快取，不納入鎖版或複製。
    validate(cache.is_dir(), '瀏覽器工具的快取目錄異常')
    for path in cache.iterdir():
        validate(re.fullmatch(r'browser\.cpython-3\d{1,2}t?(?:\.opt-[12])?\.pyc', path.name)
                 and local(cache, path.name).is_file(), f'快取目錄有未知項目：{path.name}')


def inspect_copy(root, optional=False):
    validate(not root.exists() or root.is_dir(), '專案必須是資料夾')
    record = local(root, LOCK)
    engine = local(root, VENDOR)
    if optional and not record.exists() and not engine.exists():
        return None, {}
    validate(record.is_file() and engine.is_dir(), '缺少 engine.lock 或 vendor/handbook，不覆蓋未受管理的副本')
    lock = json.loads(record.read_text(encoding='utf-8'))
    check_lock(lock)
    expected = lock['files']
    # 只巡覽鎖內記載的目錄，未知檔案、額外目錄和連結都不能在升級時被移除。
    dirs = {Path(name).parent.as_posix() for name in expected}
    for name in sorted(dirs):
        directory = local(engine, name)
        validate(directory.is_dir(), f'缺少目錄：{name}')
        for path in directory.iterdir():
            rel = path.relative_to(engine).as_posix()
            if rel == 'tools/__pycache__' and 'tools/browser.py' in expected:
                check_browser_cache(local(engine, rel))
                continue
            validate(rel in expected or rel in dirs, f'副本出現未鎖定的項目：{rel}')
    files = read_files(engine, expected)
    changed = [name for name, data in files.items() if sha(data) != expected[name]]
    validate(not changed, '副本與鎖版不符：'+', '.join(changed))
    return lock, files


def install(root, old, new, files):
    root.mkdir(parents=True, exist_ok=True)
    dest = root / VENDOR
    with TemporaryDirectory(dir=root, prefix='.pin-') as tmp:
        stage = Path(tmp)
        write_copy(stage, new, files)
        # 暫存完成後再確認一次，避免蓋掉預覽以來的手改。
        current, _ = inspect_copy(root, optional=True)
        validate(current == old, '目標版本已改變，請重新預覽')
        if old and old['files'] == new['files']:
            (stage / LOCK).replace(root / LOCK)
            return
        dest.parent.mkdir(exist_ok=True)
        # 復原也失敗時保留原副本，不讓暫存目錄清理把它一起刪掉。
        previous = stage.with_name(stage.name+'-previous')
        if old:
            validate(not previous.exists() and not previous.is_symlink(), '舊版暫存位置已被使用')
            dest.rename(previous)
        try:
            (stage / VENDOR).rename(dest)
            (stage / LOCK).replace(root / LOCK)
        except BaseException:
            if not (stage / VENDOR).exists():
                dest.rename(stage / VENDOR)
            if old:
                previous.rename(dest)
            raise
        if old:
            previous.rename(stage / 'previous')


def pin(package, root, apply=False):
    new, files = inspect_copy(package)
    old, before = inspect_copy(root, optional=True)
    if old and old['version'] == new['version']:
        validate(old == new, '同一版本有不同來源或內容，請使用新版本號')
    added = sorted(files.keys() - before.keys())
    removed = sorted(before.keys() - files.keys())
    modified = sorted(k for k in before.keys() & files.keys() if before[k] != files[k])
    changes = len(added) + len(removed) + len(modified) + int(old != new)
    if apply and changes:
        install(root, old, new, files)
    return dict(action='apply' if apply else 'preview', current=summary(old) if old else None,
                target=summary(new), added=added, removed=removed, modified=modified,
                lock_changed=old != new, changes=changes)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest='action', required=True)
    commands.add_parser('check', help='比對副本與 engine.lock').add_argument('root', type=folder)
    for name in ('preview', 'apply'):
        command = commands.add_parser(name)
        command.add_argument('package', type=folder)
        command.add_argument('root', type=folder)
    args = parser.parse_args()
    try:
        if args.action == 'check':
            result = summary(inspect_copy(args.root)[0])
        else:
            result = pin(args.package, args.root, args.action == 'apply')
        print(json.dumps(result, indent=2))
    except (OSError, ValueError, KeyError, TypeError) as exc:
        sys.exit(f'鎖版失敗：{exc}')
