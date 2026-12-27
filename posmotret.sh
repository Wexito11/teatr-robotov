#!/usr/bin/env bash
# Ставит MuJoCo в отдельную папку .venv рядом с этим файлом и показывает движение.
#   bash posmotret.sh bumi talk     # одно движение
#   bash posmotret.sh g1 all        # все подряд
#   bash posmotret.sh bumi          # список движений
#   bash posmotret.sh politika rezultat_x2/politika talk   # обученный X2 с физикой, может и упасть
# Систему и ROS 2 не меняет. Удалить всё: rm -rf .venv
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
unset PYTHONPATH   # чтобы пакеты ROS 2 не мешали
if ! .venv/bin/python -c "import mujoco, numpy" 2>/dev/null; then
  echo "Первый запуск: ставлю MuJoCo..."
  python3 -m venv .venv || { rm -rf .venv; echo "Нужен модуль venv: sudo apt install python3-venv"; exit 1; }
  .venv/bin/python -m pip install -q --upgrade pip
  .venv/bin/python -m pip install -q mujoco numpy
fi
if [ "${1:-}" = politika ]; then
  p="${2:?укажите папку политики, например rezultat_x2/politika}"; k=.venv/loco-mujoco-real
  [ -f "$p/policy.npz" ] || { echo "В папке $p нет policy.npz"; exit 1; }
  if [ ! -d "$k/.git" ]; then echo "Скачиваю модель X2 и программу просмотра (около 60 МБ)"; git clone -q https://github.com/robfiras/loco-mujoco-real "$k"; fi
  git -C "$k" checkout -q dc9c4d0
  echo "Зелёные шары показывают образец. N — следующее движение, R — сначала, пробел — пауза, Q — выход."
  exec .venv/bin/python "$k/deployment/rollout_mujoco.py" --bundle "$p" --motion "${3:-talk}" --viewer
fi
exec .venv/bin/python view_motion.py "$@"
