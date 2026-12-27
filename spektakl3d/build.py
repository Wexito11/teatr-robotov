#!/usr/bin/env python3
"""Собирает index.html из файлов в src/. Модели роботов и лицензии берёт из уже собранного index.html.

    python3 build.py        # из папки spektakl3d
"""
import pathlib
import re
import shutil
import subprocess
import sys

D = pathlib.Path(__file__).resolve().parent
page = (D / "index.html").read_text(encoding="utf-8")
models = re.search(r'<script type="application/octet-stream" id="rm">(.*?)</script>', page, re.S).group(1)
licenses = re.search(r"<!--\nМодели роботов.*?\n-->\n", page, re.S).group(0)

js = "".join(f.read_text(encoding="utf-8") for f in sorted((D / "src").glob("*.js")))
head = (D / "src" / "00_head.html").read_text(encoding="utf-8").replace("<style>", licenses + "<style>", 1)

if shutil.which("node"):  # проверка синтаксиса, если установлен Node.js
    r = subprocess.run(["node", "--check", "-"], input="{" + js + "}", capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr[:900])

(D / "index.html").write_text(
    head + '<script type="application/octet-stream" id="rm">' + models + "</script>\n<script>\n{\n" + js + "}\n</script>\n</body>\n</html>\n",
    encoding="utf-8",
)
print("Готово: spektakl3d/index.html")
