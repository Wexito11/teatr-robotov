#!/usr/bin/env bash
# Запускает kamera.py и при первом запуске ставит OpenCV рядом, в .venv. Команды: bash kamera.sh --help
set -euo pipefail
papka="$PWD"; cd "$(dirname "${BASH_SOURCE[0]}")"
export PYTHONNOUSERSITE=1; unset PYTHONPATH
if ! .venv/bin/python -c "import cv2; cv2.aruco.CharucoDetector" 2>/dev/null; then
  echo "Первый запуск: ставлю OpenCV"
  [ -x .venv/bin/python ] || python3 -m venv .venv || { echo "СТОП: нужен модуль venv: sudo apt install python3-venv" >&2; exit 1; }
  .venv/bin/python -m pip install -q "opencv-python>=4.8" || { echo "СТОП: OpenCV не установился, причина выше" >&2; exit 1; }
fi
py="$PWD/.venv/bin/python"; prog="$PWD/kamera.py"; cd "$papka"
exec "$py" "$prog" "$@"
