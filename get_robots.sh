#!/usr/bin/env bash
# Скачивает 3D-модели (URDF/MJCF + сетки), SDK и код обучения для всех роботов театра.
# Ничего не устанавливает и не запускает на роботах: только git clone и проверка файлов.
#
#   ./get_robots.sh                 # модели + SDK + обучение в ~/robots
#   ./get_robots.sh models          # только модели
#   DEST=/data/robots ./get_robots.sh all
#
# Повторный запуск докачивает недостающее. Нужны git 2.25+ и python3.
set -uo pipefail
DEST="${DEST:-$HOME/robots}"
WHAT="${1:-all}"
case "$WHAT" in all|models|sdk|train) ;; *) echo "Использование: $0 [all|models|sdk|train]"; exit 2;; esac
command -v git >/dev/null || { echo "Нет git: sudo apt install git"; exit 1; }
mkdir -p "$DEST" || exit 1
FAIL=()

# get <папка> <репозиторий> [шаблоны файлов...]  — без шаблонов берёт репозиторий целиком
get() {
  local dir="$DEST/$1" repo="$2"; shift 2
  if [ -d "$dir/.git" ] && git -C "$dir" rev-parse -q --verify HEAD >/dev/null && [ -f "$dir/.ok" ]; then
    echo "есть     ${dir#"$DEST"/}"; return
  fi
  rm -rf "$dir"
  echo "качаю    $repo"
  if ! GIT_TERMINAL_PROMPT=0 git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$repo" "$dir"; then
    FAIL+=("$repo"); return
  fi
  if [ $# -gt 0 ]; then git -C "$dir" sparse-checkout set --no-cone "$@"; fi
  if GIT_LFS_SKIP_SMUDGE=1 git -C "$dir" checkout -q HEAD; then touch "$dir/.ok"; else FAIL+=("$repo"); fi
}

if [ "$WHAT" = all ] || [ "$WHAT" = models ]; then
  echo "== Модели"
  get models/unitree   unitreerobotics/unitree_ros \
      '/LICENSE' '/robots/g1_description/' '/robots/h1_description/' '/robots/h2_description/' '/robots/r1_description/' '/robots/r1_air_description/' '/robots/go2_description/'
  get models/agibot_x2 AgibotTech/agibot_x2_urdf
  get models/t800      engineai-robotics/engineai_robotics_native_sdk '/LICENSE' '/assets/resource/'
  get models/bumi      Noetix-Robotics/noetix_bumi_lab '/LICENSE' '/source/NoetixBumi/NoetixBumi/assets/robots/'
  get models/booster   BoosterRobotics/booster_assets
fi

if [ "$WHAT" = all ] || [ "$WHAT" = sdk ]; then
  echo "== SDK"
  get sdk/unitree_sdk2         unitreerobotics/unitree_sdk2          # G1, H1, H2, R1, Go2 (C++)
  get sdk/unitree_sdk2_python  unitreerobotics/unitree_sdk2_python   # то же на Python
  get sdk/engineai_native_sdk  engineai-robotics/engineai_robotics_native_sdk
  get sdk/noetix_sdk_bumi      Noetix-Robotics/noetix_sdk_bumi
  get sdk/booster_deploy       BoosterRobotics/booster_deploy
  echo "         SDK для AgiBot X2 (AimDK) скачивается вручную: https://x2-aimdk.agibot.com/en/latest/get_sdk/index.html"
fi

if [ "$WHAT" = all ] || [ "$WHAT" = train ]; then
  echo "== Обучение"
  get train/GMR                 YanjieZe/GMR                          # движение человека -> робот
  get train/loco-mujoco         robfiras/loco-mujoco                  # G1, H1, T1, Go2 и SuperMimic
  get train/loco-mujoco-real    robfiras/loco-mujoco-real             # G1 и X2 Ultra: обучение и перенос на робота
  get train/unitree_rl_mjlab    unitreerobotics/unitree_rl_mjlab      # G1 (танцы), H2, R1, Go2
  get train/blinkmimic          fuyichen0725/blinkmimic               # G1: все движения одной политикой
  get train/booster_train       BoosterRobotics/booster_train         # K1, T1
  get train/noetix_bumi_lab     Noetix-Robotics/noetix_bumi_lab       # Bumi
  get train/bumi_supermimic     xiaohu97/Bumi-imitation-learning-supermimic
  get train/SAM3DBody-cpp       AmmarkoV/SAM3DBody-cpp                # видео -> BVH
  get train/apriltag_ros        christianrauch/apriltag_ros           # камера над сценой
fi

if [ -d "$DEST/models" ] && command -v python3 >/dev/null; then
  echo; echo "== Проверка моделей"
  python3 -I - "$DEST/models" <<'PY'
import os, sys, xml.etree.ElementTree as ET
root = sys.argv[1]
MAIN = [("Unitree G1", "unitree/robots/g1_description/g1_29dof_rev_1_0.urdf"),
        ("Unitree G1 (23)", "unitree/robots/g1_description/g1_23dof_rev_1_0.urdf"),
        ("Unitree H1", "unitree/robots/h1_description/urdf/h1.urdf"),
        ("Unitree H2", "unitree/robots/h2_description/H2.urdf"),
        ("Unitree R1", "unitree/robots/r1_description/R1.urdf"),
        ("Unitree R1 Air", "unitree/robots/r1_air_description/R1_AIR.urdf"),
        ("Unitree Go2", "unitree/robots/go2_description/urdf/go2_description.urdf"),
        ("AgiBot X2 Ultra", "agibot_x2/X2_URDF-v1.3.0/x2_ultra.urdf"),
        ("AgiBot X2 Ultra -N", "agibot_x2/X2_URDF-v1.4.0/X2-Ultra.urdf"),
        ("AgiBot X2 EDU", "agibot_x2/X2_URDF-v1.4.0/X2-EDU.urdf"),
        ("EngineAI T800", "t800/assets/resource/robot/t800/urdf/serial_t800.urdf"),
        ("Noetix Bumi", "bumi/source/NoetixBumi/NoetixBumi/assets/robots/bumi/urdf/bumi.urdf"),
        ("Booster K1", "booster/robots/K1/K1_22dof.urdf"),
        ("Booster T1", "booster/robots/T1/T1_23dof.urdf")]
files = {}
for d, _, fs in os.walk(root):
    top = os.path.relpath(d, root).split(os.sep)[0]
    files.setdefault(top, set()).update(f for f in fs if os.path.getsize(os.path.join(d, f)) > 200)
bad = 0
for name, p in MAIN:
    f = os.path.join(root, p)
    if not os.path.exists(f):
        print(f"  {name:<20} НЕТ ФАЙЛА {p}"); bad += 1; continue
    r = ET.parse(f).getroot()
    dof = sum(j.get("type") in ("revolute", "continuous", "prismatic") for j in r.findall("joint"))
    mass = sum(float(m.get("value")) for m in r.findall("link/inertial/mass"))
    mesh = {os.path.basename(m.get("filename")) for m in r.iter("mesh")}
    miss = mesh - files[p.split("/")[0]]
    bad += bool(miss)
    print(f"  {name:<20} суставов {dof:>2}   масса {mass:5.1f} кг   сеток {len(mesh):>2}"
          + (f"   НЕ ХВАТАЕТ {len(miss)}" if miss else "   всё на месте"))
sys.exit(bool(bad))
PY
  [ $? -eq 0 ] || FAIL+=("проверка моделей")
fi

echo; du -sh "$DEST"/* 2>/dev/null
if [ ${#FAIL[@]} -gt 0 ]; then printf 'НЕ УДАЛОСЬ: %s\n' "${FAIL[@]}"; echo "Запустите скрипт ещё раз."; exit 1; fi
echo "Готово: $DEST"
