#!/usr/bin/env bash
# Репетиция запуска AgiBot X2 и Unitree G1 на своём компьютере. Команды идут как настоящему роботу, а отвечает на них MuJoCo.
# К настоящему роботу этот скрипт не подключается.
#
#   bash repetitsiya.sh talk bow cheer          # X2: движения подряд, в окне MuJoCo
#   bash repetitsiya.sh g1 talk bow cheer       # то же для G1. Так же: g1 vse, g1 ruchnaya talk
#   bash repetitsiya.sh vse                     # все движения без окна, минут 10. Отчёт: rezultat_repetitsiya.txt
#   bash repetitsiya.sh ruchnaya talk bow       # всё с клавиатуры, как это будет с роботом
#
# Нужен архив rezultat_x2_*.tar.gz или rezultat_g1_*.tar.gz, для X2 ещё ROS 2 (Humble или Jazzy). Другая политика: POLITIKA=папка bash repetitsiya.sh talk
# Всё ставится в папку .repetitsiya рядом с этим файлом. Удалить: rm -rf .repetitsiya
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
die() { echo "СТОП: $*" >&2; exit 1; }
usage() { sed -n '2,12p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 2; }
R="$PWD/.repetitsiya"; PY="${PY:-/usr/bin/python3}"
export PYTHONNOUSERSITE=1

robot=x2; case "${1:-}" in x2|g1) robot="$1"; shift ;; esac
case "$robot" in x2) imya="AgiBot X2"; csv=motions/csv/agibot_x2_ultra ;; g1) imya="Unitree G1"; csv=motions/csv/unitree_g1_29dof ;; esac
rezhim=--okno; dv=()
case "${1:-}" in
  ""|-h|--help) usage ;;
  vse) rezhim=""; for f in "$csv"/*.csv; do dv+=("$(basename "$f" .csv)"); done ;;
  ruchnaya) rezhim=--ruchnaya; shift; dv=("$@"); [ $# -gt 0 ] || die "какие движения: bash repetitsiya.sh ruchnaya talk bow" ;;
  *) dv=("$@") ;;
esac
for d in "${dv[@]}"; do [ -f "$csv/$d.csv" ] || die "движения $d нет. Список: ls $csv"; done

# без настроек из других рабочих папок
unset PYTHONPATH AMENT_PREFIX_PATH CMAKE_PREFIX_PATH COLCON_PREFIX_PATH LD_LIBRARY_PATH ROS_DISTRO RMW_IMPLEMENTATION VIRTUAL_ENV CYCLONEDDS_URI CYCLONEDDS_HOME
mkdir -p "$R"

sreda_x2() {
ros=""; for d in ${ROS_PAPKA:-/opt/ros}/{humble,jazzy,*}; do [ ! -f "$d/setup.bash" ] || { ros="$d"; break; }; done
[ -n "$ros" ] || die "ROS 2 не найден в /opt/ros. Пришлите вывод команды: ls /opt/ros; lsb_release -d"
set +u
# shellcheck disable=SC1091
source "$ros/setup.bash"
set -u

# пять сообщений X2 собираются из описания в x2/soobshcheniya
S="$R/soobshcheniya_$(basename "$ros")"
if [ ! -f "$S/gotovo" ] || [ x2/soobshcheniya -nt "$S/gotovo" ]; then
  command -v cmake >/dev/null && command -v g++ >/dev/null || die "нужны программы для сборки: sudo apt install -y cmake g++"
  echo "Собираю сообщения X2 для ROS 2 $(basename "$ros"), около минуты"
  rm -rf "$S"; mkdir -p "$S"
  if ! { cmake -S x2/soobshcheniya -B "$S/sborka" -DCMAKE_INSTALL_PREFIX="$S/install" -DPython3_EXECUTABLE="$PY" -DBUILD_TESTING=OFF \
    && cmake --build "$S/sborka" -j2 && cmake --install "$S/sborka"; } >"$R/sborka.txt" 2>&1; then
    tail -25 "$R/sborka.txt"; die "сообщения не собрались. Пришлите эти строки"
  fi
  touch "$S/gotovo"
fi
for d in "$S"/install/{,local/}lib/python3*/{site,dist}-packages; do [ ! -d "$d" ] || PYTHONPATH="$d:${PYTHONPATH:-}"; done
export PYTHONPATH AMENT_PREFIX_PATH="$S/install:$AMENT_PREFIX_PATH" LD_LIBRARY_PATH="$S/install/lib:${LD_LIBRARY_PATH:-}"

# MuJoCo отдельно от системы. ROS 2 нужен numpy первой версии
if ! "$R/venv/bin/python" -c "import mujoco, numpy; assert numpy.__version__ < '2'" 2>/dev/null; then
  echo "Первый запуск: ставлю MuJoCo"
  rm -rf "$R/venv"; "$PY" -m venv --system-site-packages "$R/venv" || die "нужен модуль venv: sudo apt install python3-venv"
  "$R/venv/bin/python" -m pip install -q "numpy==1.26.4" "mujoco>=3.3" || die "MuJoCo не установился, причина выше"
fi
"$R/venv/bin/python" -c "import rclpy, mujoco; from aimdk_msgs.msg import JointCommandArray, JointStateArray; from sensor_msgs.msg import Imu; Imu()" \
  || die "ROS 2 и MuJoCo не заработали вместе. Пришлите строки выше"
V="$R/venv"
}

sreda_g1() {  # библиотека Unitree работает с Python не новее 3.10, на Ubuntu 24.04 он ставится рядом, система не меняется
  V="$R/venv_g1"
  if ! "$V/bin/python" -c "import mujoco, cyclonedds" 2>/dev/null; then
    echo "Первый запуск: ставлю Python 3.10, MuJoCo и связь Unitree, несколько минут"
    rm -rf "$V"
    if "$PY" -c 'import sys; sys.exit(sys.version_info[:2] > (3, 10))'; then
      "$PY" -m venv "$V" || die "нужен модуль venv: sudo apt install python3-venv"
      "$V/bin/python" -m pip install -q "cyclonedds==0.10.2" "mujoco>=3.3" numpy || die "библиотеки не установились, причина выше"
    else
      [ -x "$R/venv_uv/bin/uv" ] || { "$PY" -m venv "$R/venv_uv" && "$R/venv_uv/bin/python" -m pip install -q uv; } || die "программа uv не установилась, причина выше"
      export UV_PYTHON_INSTALL_DIR="$R/python" UV_CACHE_DIR="$R/uv"
      "$R/venv_uv/bin/uv" venv -q --python 3.10 "$V" && "$R/venv_uv/bin/uv" pip install -q --python "$V/bin/python" "cyclonedds==0.10.2" "mujoco>=3.3" numpy \
        || die "библиотеки не установились, причина выше"
    fi
  fi
  if [ ! -d "$R/unitree_sdk2_python/.git" ]; then echo "Скачиваю библиотеку Unitree"; git clone -q https://github.com/unitreerobotics/unitree_sdk2_python "$R/unitree_sdk2_python"; fi
  git -C "$R/unitree_sdk2_python" checkout -q 814556d
  export PYTHONPATH="$R/unitree_sdk2_python"
  "$V/bin/python" -c "import mujoco; from unitree_sdk2py.utils.crc import CRC; CRC()" || die "библиотека Unitree не заработала. Пришлите строки выше"
}
"sreda_$robot"

# программа управления и модель робота
K=.venv/loco-mujoco-real; [ -d "$K/.git" ] || K="$R/loco-mujoco-real"
if [ ! -d "$K/.git" ]; then echo "Скачиваю программу управления (около 60 МБ)"; git clone -q https://github.com/robfiras/loco-mujoco-real "$K"; fi
git -C "$K" checkout -q dc9c4d0

p="${POLITIKA:-}"
if [ -z "$p" ]; then
  a=$(ls -t {.,rezultaty}/rezultat_"$robot"_[0-9]*.tar.gz 2>/dev/null | head -1) || true
  [ -n "$a" ] || die "нет архива rezultat_${robot}_*.tar.gz. Скачать: bash yandex.sh zabrat"
  p="$R/$(basename "$a" .tar.gz)"
  [ -d "$p/politika" ] || { rm -rf "$p" "$p.chast"; mkdir "$p.chast"; tar -xzf "$a" -C "$p.chast" ./politika; mv "$p.chast" "$p"; }
  p="$p/politika"; echo "Политика из $(basename "$a")"
fi
[ -f "$p/policy.npz" ] || die "в папке $p нет policy.npz"

if [ "$rezhim" = --ruchnaya ]; then
  cat <<'T'

Сейчас откроется окно MuJoCo с роботом на подвесе. Порядок такой же, как с настоящим роботом:
  1. Дождитесь здесь строки «holding»: робот принял первую позу.
  2. В окне MuJoCo нажмите 9 два-три раза, чтобы опустить робота на пол.
  3. Здесь нажмите Enter: политика включится и начнёт держать равновесие.
  4. В окне MuJoCo нажмите 7: подвес отпущен.
  5. Здесь: Enter — играть движение, n и p — следующее и прошлое, Ctrl+C — отключить моторы и выйти.
Подтолкнуть робота: двойной щелчок по нему в окне, затем Ctrl и правая кнопка мыши.

T
fi
echo "$imya: репетиция, это не настоящий робот"
exec "$V/bin/python" x2/repetitsiya.py "$K" "$p" "$PWD" --robot "$robot" ${rezhim:+"$rezhim"} -- "${dv[@]}"
