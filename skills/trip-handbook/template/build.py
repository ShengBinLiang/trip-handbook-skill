"""用法：python build.py <專案資料夾> <輸出資料夾>"""
import sys
from pathlib import Path

# 鎖版副本只能有白名單內的檔案，避免匯入 lib 時在引擎內新增快取。
sys.dont_write_bytecode = True
from lib.input import Project
from lib.package import package


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    package(Project(Path(sys.argv[1]).absolute()), Path(sys.argv[2]).absolute())
