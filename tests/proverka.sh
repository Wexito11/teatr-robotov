#!/usr/bin/env bash
# Быстрая проверка комплекта без роботов, видеокарты и интернета: bash tests/proverka.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PYTHONDONTWRITEBYTECODE=1
shag() { printf '\n== %s\n' "$*"; }

shag "Скрипты без синтаксических ошибок"
for f in *.sh tests/*.sh; do bash -n "$f"; echo "  $f"; done
python3 - <<'PY'
import ast, glob
for f in sorted(glob.glob("*.py") + glob.glob("x2/*.py") + glob.glob("unitree/*.py") + glob.glob("spektakl3d/*.py")):
    ast.parse(open(f, encoding="utf-8").read(), f)
    print(" ", f)
PY

shag "Все составы: роли и расстояния между роботами"
python3 director.py --selftest

shag "План и эмоции"
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
python3 director.py --gumanoidy g1_1,x2_1,t800,bumi --sobaki go2_1 --json "$t/plan.json" >/dev/null
python3 lico.py "$t/plan.json" --robot x2_1 --bez --speed 100000 >"$t/lico.txt"
echo "  смен лица у X2: $(wc -l <"$t/lico.txt")"

shag "Движения"
python3 - <<'PY'
import csv, glob, os, sys
bad = 0
for d in sorted(glob.glob("motions/csv/*")):
    r = os.path.basename(d); n = 7 + len(open(f"motions/joints/{r}.txt").read().split()); files = sorted(glob.glob(d + "/*.csv"))
    for f in files:
        with open(f) as h:
            if any(len(row) != n for row in csv.reader(h)):
                print("  неверное число столбцов:", f); bad += 1
    print(f"  {r}: {len(files)} движений, столбцов {n}")
sys.exit(bad > 0)
PY

shag "Страница совпадает с исходниками"
cp -r spektakl3d "$t/sp"; python3 "$t/sp/build.py" >/dev/null
cmp "$t/sp/index.html" spektakl3d/index.html && echo "  spektakl3d/index.html собран из src/"

shag "Ссылки в инструкциях"
python3 - <<'PY'
import glob, os, re, sys
bad = 0
for f in ["README.md"] + sorted(glob.glob("docs/*.md")):
    s = open(f, encoding="utf-8").read()
    for u in re.findall(r"\]\(([^)#\s]+)", s) + re.findall(r'src="([^"]+)"', s):
        if not u.startswith("http") and not os.path.exists(os.path.join(os.path.dirname(f), u)):
            print("  нет файла:", f, "→", u); bad += 1
print("  битых ссылок:", bad); sys.exit(bad > 0)
PY
printf '\nВсё в порядке\n'
