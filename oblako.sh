#!/usr/bin/env bash
# Обучение движений для роботов спектакля на арендованном сервере с видеокартой NVIDIA.
#
#   bash oblako.sh drayver          # поставить драйвер NVIDIA на чистую Ubuntu (Yandex Cloud)
#   bash oblako.sh proverka         # подходит ли сервер
#   bash oblako.sh x2               # AgiBot X2 Ultra: одна политика на все движения
#   bash oblako.sh g1               # Unitree G1: то же и тем же кодом, политику можно запускать на роботе
#   bash oblako.sh vse              # Unitree G1: быстрая проверка в симуляции, одна политика на все движения (BlinkMimic)
#   bash oblako.sh t800             # то же для других роботов: r1, h2 (Unitree), t800 (EngineAI), t1 (Booster), bumi (Noetix)
#   bash oblako.sh ochered x2 vse t800   # учить по очереди, потом выключить сервер. Идущее обучение дождётся конца
#   bash oblako.sh hod              # посмотреть, как идёт обучение
#   bash oblako.sh odno talk        # Unitree G1: одно движение кодом Unitree, для запуска на роботе
#   bash oblako.sh odno talk 23     # то же для G1 с 23 суставами
#
# Сколько часов учить: CHASOV=4 bash oblako.sh x2. Без CHASOV: x2 и g1 учатся 3 часа, vse около получаса, остальные по полтора часа.
# В очереди можно задать время каждому: bash oblako.sh ochered x2:4 vse:1 t800
# VYKL=1: выключить сервер через 5 минут после окончания, даже если была ошибка.
# Если x2, g1 или odno прервали, та же команда продолжит с последнего сохранения. Начать заново: ZANOVO=1
# Запускайте внутри tmux, чтобы обрыв связи не остановил обучение.
# Нужны Ubuntu 22.04 или новее, драйвер NVIDIA и около 40 ГБ на диске.
# Результат: архив rezultat_*.tar.gz рядом с этим файлом. Скачайте его и удалите сервер.
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORK="${WORK:-$HOME/teatr_obuchenie}"
CSV29="$KIT/motions/csv/unitree_g1_29dof"
CSV23="$KIT/motions/csv/unitree_g1_23dof"
CSVX2="$KIT/motions/csv/agibot_x2_ultra"
# куда складывать архивы с результатом: на сервере Yandex их ждёт папка teatr_robotov, даже если скрипт запущен из другой
[ -n "${KUDA:-}" ] || { [ -d "$HOME/teatr_robotov" ] && KUDA="$HOME/teatr_robotov" || KUDA="$KIT"; }
BLINK_COMMIT=d264658      # версии, по которым написан этот скрипт
MJLAB_COMMIT=9a8e131
LMR_COMMIT=dc9c4d0
LMR_DATA=2026-12-01       # пакеты Python для X2 и G1 берём не новее этой даты
DRIVER_PKG=nvidia-driver-580-server   # ветка 580 с долгой поддержкой, подходит для CUDA 12.8
PCI="${PCI:-/sys/bus/pci/devices}"
SUDO=""; [ "$(id -u)" = 0 ] || SUDO=sudo
say() { printf '\n== %s\n' "$*"; }
die() { echo "СТОП: $*" >&2; exit 1; }
usage() { sed -n '2,20p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 2; }

paket() {  # установка пакетов без вопросов; ждёт, если Ubuntu в это время обновляется сама
  $SUDO env DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a apt-get -o DPkg::Lock::Timeout=600 "$@"
}

drayver() {
  say "Драйвер NVIDIA"
  local v
  if v=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader 2>/dev/null | head -1) && [[ "${v%%.*}" =~ ^[0-9]+$ ]]; then
    [ "${v%%.*}" -ge 570 ] && { echo "Драйвер $v уже работает, ставить ничего не нужно."; return; }
    die "в образе уже стоит старый драйвер $v. Не обновляйте его поверх: создайте сервер из обычного образа Ubuntu 22.04 LTS и повторите"
  fi
  grep -qsi 0x10de "$PCI"/*/vendor || die "видеокарты NVIDIA на этом сервере нет. Проверьте, что при создании выбрана платформа с GPU"
  paket update -qq
  paket install -y -qq "linux-headers-$(uname -r)" build-essential python3-dev tmux unzip "$DRIVER_PKG" || die "драйвер не установился, текст ошибки выше"
  echo "Драйвер установлен. Перезагрузите сервер: sudo reboot"
}

proverka() {
  say "Проверка сервера"
  command -v nvidia-smi >/dev/null || die "нет драйвера NVIDIA. Поставьте его: bash oblako.sh drayver, затем sudo reboot"
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader || die "видеокарта не отвечает. Если драйвер только что поставлен, нужна перезагрузка: sudo reboot"
  local drv mem free nado=35
  compgen -G "$WORK/*/.venv" >/dev/null && nado=15   # часть программ уже стоит
  drv=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1 | cut -d. -f1)
  mem=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits | head -1)
  free=$(df --output=avail -BG "$HOME" | tail -1 | tr -dc 0-9)
  [ "$drv" -ge 570 ] || die "драйвер $drv старый, для CUDA 12.8 нужен 570 или новее. Возьмите обычный образ Ubuntu 22.04 LTS и выполните: bash oblako.sh drayver"
  [ "$mem" -ge 11000 ] || echo "ВНИМАНИЕ: памяти ${mem} МБ. Настройки рассчитаны на 24 ГБ, может не хватить."
  [ "$free" -ge "$nado" ] || die "свободно ${free} ГБ, нужно хотя бы $nado"
  local need=()
  for c in git curl python3 ffmpeg tar; do command -v "$c" >/dev/null || need+=("$c"); done
  command -v g++ >/dev/null || need+=(build-essential)
  # заголовки Python: без них PyTorch не соберёт ускоренный код (torch.compile через Triton)
  python3 -c 'import os,sys,sysconfig; sys.exit(not os.path.exists(os.path.join(sysconfig.get_paths()["include"], "Python.h")))' 2>/dev/null || need+=(python3-dev)
  if [ ${#need[@]} -gt 0 ]; then
    echo "Ставлю: ${need[*]}"
    paket update -qq && paket install -y -qq "${need[@]}"
  fi
  # для рисования видео без монитора
  ldconfig -p | grep -q libEGL.so.1 || paket install -y -qq libegl1 libgl1
  export PATH="$HOME/.local/bin:$PATH"
  command -v uv >/dev/null || { echo "Ставлю uv"; curl -LsSf https://astral.sh/uv/install.sh | sh; }
  command -v uv >/dev/null || die "uv не установился"
  echo "Сервер подходит."
}

nastroyki_karty() {  # T4 и V100 не умеют bf16, на них считаем в обычной точности
  local cap; cap=$(nvidia-smi --query-gpu=compute_cap --format=csv,noheader 2>/dev/null | head -1 | tr -dc 0-9.) || true
  case "$cap" in ''|[0-7].*) echo "--amp none" ;; esac
}

skachat() {  # skachat <репозиторий> <папка> <версия>
  [ -d "$2/.git" ] || git clone -q --filter=blob:none "https://github.com/$1" "$2"
  git -C "$2" checkout -q "$3"
}

model_g1() {  # официальная модель G1 для BlinkMimic, без танцев LAFAN1
  local d="$1/data/g1_description" t="$WORK/unitree_ros"
  [ -f "$d/g1_29dof.xml" ] && return
  mkdir -p "$d"
  [ -d "$t/.git" ] || git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/unitreerobotics/unitree_ros "$t"
  git -C "$t" sparse-checkout set --no-cone '/robots/g1_description/g1_29dof_rev_1_0.urdf' '/robots/g1_description/meshes/'
  git -C "$t" checkout -q HEAD
  cp -r "$t/robots/g1_description/g1_29dof_rev_1_0.urdf" "$t/robots/g1_description/meshes" "$d/"
  (cd "$1" && uv run python tools/urdf_to_mjcf.py)
}

popravka_blink() {  # BlinkMimic рассчитан на записи по несколько минут, наши движения длятся 4–8 секунд.
  # Без правки обучение может начать эпизод с последнего кадра последнего движения и выйти за конец массива (CUDA error 710).
  python3 - "$1/src/blinkmimic" <<'PY' || die "код BlinkMimic изменился, правка для коротких движений не подошла"
import sys
d = sys.argv[1]
def pravka(name, old, new, n):
    p = f"{d}/{name}"; s = open(p, encoding="utf-8").read()
    if s.count(new) == n: return
    assert s.count(old) == n and new not in s, (name, s.count(old))
    open(p, "w", encoding="utf-8").write(s.replace(old, new))
pravka("env.py", "        start = m.bin_start[bins]\n",
       "        start = torch.minimum(m.bin_start[bins], m.clip_end[m.bin_clip[bins]] - 1)\n", 1)
pravka("train.py", "    f1 = f + 1\n", "    f1 = torch.clamp(f + 1, max=motion.num_frames - 1)\n", 2)
print("Правка для коротких движений на месте.")
PY
}

BLINK="r1 h2 t800 t1 bumi"   # кого, кроме G1, учит BlinkMimic
uchim_blink() { case " $BLINK " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }
csv_robota() {  # папка с движениями робота
  local d; case "$1" in g1) d=unitree_g1_29dof ;; t800) d=engineai_t800 ;; t1) d=booster_t1_23dof ;; bumi) d=noetix_bumi ;; *) d="unitree_$1" ;; esac
  echo "$KIT/motions/csv/$d"
}

model_robota() {  # model_robota <папка blinkmimic> <робот>: модель для обучения
  local t="$WORK/unitree_modeli"
  case "$2" in r1|h2)
    [ -d "$t/.git" ] || git clone -q --filter=blob:none --no-checkout https://github.com/unitreerobotics/unitree_rl_mjlab "$t"
    git -C "$t" sparse-checkout set --no-cone /LICENSE /src/assets/robots/unitree_r1/ /src/assets/robots/unitree_h2/
    git -C "$t" checkout -q "$MJLAB_COMMIT" ;;
  esac
  python3 "$KIT/blink/podgotovka.py" "$1" "$t" "$2" || die "модель $2 не подключилась"
}

blink_gotov() {  # скачивает BlinkMimic и подключает модель робота
  proverka; mkdir -p "$WORK"
  say "Скачиваю BlinkMimic и зависимости (несколько гигабайт)"
  skachat fuyichen0725/blinkmimic "$1" "$BLINK_COMMIT"
  popravka_blink "$1"
  (cd "$1" && uv sync)
  case "$2" in g1) model_g1 "$1" ;; *) model_robota "$1" "$2" ;; esac
}

itog_proverki() {  # itog_proverki <файл>: коротко по-русски, что получилось
  python3 - "$1" "$2" <<'PY' || true
import json, re, sys
s = open(sys.argv[1], encoding="utf-8", errors="replace").read()
r = json.loads(re.search(r'\{\s*"norm_return".*?\n\}', s, re.S)[0])
plokho = r["failed"]
print(f"\n{sys.argv[2].upper()}: точность {r['norm_return'] * 100:.0f} из 100, не удержал движений: {len(plokho)}" + (f" ({', '.join(plokho)})" if plokho else ""))
PY
}

vse() {  # vse [g1|r1|h2|t800|t1|bumi]
  local r="${1:-g1}" b="$WORK/blinkmimic" csv imya run ck out srok=() chasov="${CHASOV:-}"
  csv=$(csv_robota "$r"); [ "$r" = g1 ] && imya=vse || { imya="$r"; chasov="${CHASOV:-1.5}"; }
  blink_gotov "$b" "$r"
  cd "$b"
  run="logs/teatr_${imya}_$(date +%m%d_%H%M)"
  [ -z "$chasov" ] || srok=(--iterations 320000 --max_hours "$chasov")
  say "Обучение ${r^^}: движений $(ls "$csv"/*.csv | wc -l), $([ -n "$chasov" ] && echo "$chasov ч" || echo "3500 итераций")"
  # shellcheck disable=SC2046,SC2086
  bash scripts/train.sh "$run" --robot "$r" --motion_dir "$csv" --seed 0 "${srok[@]}" $(nastroyki_karty) ${DOP:-}
  ck=$(ls "$run"/ckpt_*.pt 2>/dev/null | sort | tail -1) || true
  [ -n "$ck" ] || die "обучение не дошло до первого сохранения, ошибка выше. Полный текст: $b/$run/stdout.log"
  say "Проверка в симуляции: какие движения робот выдержал"
  PYTHONPATH=src uv run python -m blinkmimic.evaluate --robot "$r" --run_dir "$run" --ckpt "$ck" --motion_dir "$csv" --record "$run/proverka.npz" | tee "$run/proverka.txt"
  itog_proverki "$run/proverka.txt" "$r"
  say "Видео: робот и полупрозрачный образец"
  PYTHONPATH=src MUJOCO_GL=egl uv run python tools/render.py "$run/proverka.npz" "$run/video.mp4" --robot "$r" --clips super_jump star_jump jump_turn side_jumps high_kick squat_dance dance_step talk --seconds 6 \
    || echo "Видео не записалось, политика при этом сохранена."
  say "Экспорт в ONNX"
  mkdir -p "$run/onnx"
  for f in ${ONNX:-talk knock build horovod super_jump star_jump}; do   # другой список: ONNX="bow clap" bash oblako.sh vse
    PYTHONPATH=src uv run python tools/export_onnx.py --robot "$r" --ckpt "$ck" --motion "$csv/$f.csv" --out "$run/onnx/$f.onnx" >/dev/null || echo "Не удалось экспортировать $f"
  done
  out="$KUDA/rezultat_${imya}_$(date +%m%d_%H%M).tar.gz"
  cp "data/${r}_description/imena_sustavov.txt" "$run/" 2>/dev/null || true   # как суставы называются у производителя
  local files=(); for f in proverka.txt imena_sustavov.txt video.mp4 onnx stdout.log args.json "$(basename "$ck")"; do [ -e "$run/$f" ] && files+=("$f"); done
  tar -czf "$out" -C "$run" "${files[@]}"
  say "Готово: $out"
}

proba() {  # proba <робот>: всё скачать и проверить модель на процессоре, видеокарту не занимает
  local b="$WORK/blinkmimic" mem
  uchim_blink "${1:-}" || die "проверять можно: $BLINK"
  blink_gotov "$b" "$1"
  mem=$(awk '/MemAvailable/{printf "%d", $2/1024}' /proc/meminfo)
  if [ "$mem" -lt "${MEM_NUZHNO:-4500}" ]; then echo "Свободной памяти ${mem} МБ, проверку ${1^^} пропускаю, чтобы не мешать идущему обучению."; return 0; fi
  say "Проверяю ${1^^} в симуляторе на процессоре, 3–10 минут"
  (cd "$b" && PYTHONPATH=src nice -n 15 uv run python "$KIT/blink/proverka_modeli.py" "$1" "$(csv_robota "$1")")
}

idet_obuchenie() { pgrep -f '^bash ([^ ]*/)?oblako\.sh (x2|g1|vse|odno|r1|h2|t800|t1|bumi)( |$)' >/dev/null || pgrep -f 'train_supermimic\.py|blinkmimic\.(train|evaluate)' >/dev/null; }

hod() {  # как идёт обучение сейчас, ничего не трогает
  local x l
  x=$(ls -t "$WORK"/{x2,g1}_obuchenie/popytka.txt 2>/dev/null | head -1) || true
  if [ -s "$x" ]; then
    l=$(basename "$(dirname "$x")"); l="${l%%_*}"
    say "${l^^}, последнее изменение $(date -r "$x" '+%d.%m %H:%M')"
    l=$(tr '\r' '\n' <"$x" | grep -aE '^it +[0-9]' || true)
    if [ -n "$l" ]; then echo "$l" | awk 'NR==1' ; echo "…"; echo "$l" | tail -n 4; echo "return — оценка за движение, length — сколько шагов робот держится. Оба числа должны расти."
    else tail -n 3 "$x"; fi
  fi
  l=$(ls -td "$WORK"/blinkmimic/logs/teatr_*/ 2>/dev/null | head -1) || true
  if [ -n "$l" ] && [ -s "$l/stdout.log" ]; then say "$(basename "$l")"; grep -aE '^it [0-9]' "$l/stdout.log" | tail -n 3 || true; fi
  idet_obuchenie && say "Обучение идёт, на часах сервера $(date +%H:%M)" || say "Обучение сейчас не идёт"
}

ochered() {  # ochered x2:4 vse r1: новые модели проверить сейчас, учить после того, как закончится идущее обучение
  local r ch gotovy=()
  [ $# -gt 0 ] || die "кого учить: bash oblako.sh ochered x2 vse r1"
  if [ -z "${TMUX:-}" ] && [ -t 1 ] && command -v tmux >/dev/null; then   # чтобы закрытое окно ничего не остановило
    exec tmux new-session -A -s ochered "KUDA='$KUDA' VYKL='${VYKL:-}' CHASOV='${CHASOV:-}' DOP='${DOP:-}' bash '$KIT/oblako.sh' ochered $*; echo; read -rp 'Нажмите Enter, чтобы закрыть окно '"
  fi
  exec > >(tee -a "$KUDA/rezultat_ochered.txt") 2>&1
  for r in "$@"; do
    [[ "$r" =~ ^[a-z0-9]+(:[0-9]+([.][0-9]+)?)?$ ]] && { [[ "${r%%:*}" =~ ^(x2|g1|vse)$ ]] || uchim_blink "${r%%:*}"; } \
      || die "в очередь можно поставить x2, g1, vse, ${BLINK// /, }, со временем или без: x2:4. Непонятно: $r"
  done
  for r in "$@"; do
    case "${r%%:*}" in x2|g1|vse) gotovy+=("$r"); continue ;; esac   # эти уже учились, проверять нечего
    if CHASOV="" VYKL="" bash "$KIT/oblako.sh" proba "${r%%:*}"; then gotovy+=("$r"); else echo "ВНИМАНИЕ: ${r%%:*} проверку не прошёл, в очередь не ставлю. Ошибка выше."; fi
  done
  [ ${#gotovy[@]} -gt 0 ] || die "учить некого. Идущее обучение это не трогает"
  if idet_obuchenie; then
    say "Всё готово. Жду, когда закончится идущее обучение, потом сам начну: ${gotovy[*]^^}"
    echo "Это окно можно закрыть. Посмотреть, как идёт: bash $KIT/oblako.sh hod"
    while idet_obuchenie; do sleep "${PAUZA:-15}"; done
  fi
  VYKL="${VYKL:-1}"; trap itog EXIT
  $SUDO shutdown -c >/dev/null 2>&1 || true   # прошлое обучение могло назначить выключение
  for r in "${gotovy[@]}"; do
    ch="${CHASOV:-}"; [ "$r" = "${r%%:*}" ] || ch="${r##*:}"
    CHASOV="$ch" VYKL="" bash "$KIT/oblako.sh" "${r%%:*}" || echo "ВНИМАНИЕ: обучение ${r%%:*} закончилось с ошибкой, она выше"
  done
  say "Очередь закончена"
}

nomer() { ls "$1" | sed -n 's/^model_\([0-9]*\)\.pt$/\1/p' | sort -n | tail -1; }  # последняя сохранённая итерация

poslednee() {  # свежая папка обучения <движение>_<суставы>, где сохранилось больше нуля итераций
  local d n best=""
  for d in logs/rsl_rl/*_tracking/????-??-??_??-??-??_"$1"; do
    [ -d "$d" ] || continue
    n=$(nomer "$d"); [ "${n:-0}" -gt 0 ] && best="$d"
  done
  echo "$best"
}

odno() {
  local move="${1:?укажите движение, например talk}" dof="${2:-29}" src task robot dir m="$WORK/unitree_rl_mjlab" log out
  local vsego="${ITER:-10001}" run gotovo=0 ostalos prod=() srok=()
  if [ -n "${CHASOV:-}" ]; then vsego="${ITER:-1000001}"; srok=(timeout --foreground -s INT -k 120 "${CHASOV}h"); fi
  case "$dof" in
    29) src="$CSV29"; task=Unitree-G1-Tracking-No-State-Estimation; robot=g1 ;;
    23) src="$CSV23"; task=Unitree-G1-23DOF-Tracking-No-State-Estimation; robot=g1_23dof ;;
    *) die "суставов может быть 29 или 23" ;;
  esac
  [ -f "$src/$move.csv" ] || die "нет движения $move. Список: ls $src"
  proverka; mkdir -p "$WORK"
  say "Скачиваю код Unitree и зависимости (несколько гигабайт)"
  skachat unitreerobotics/unitree_rl_mjlab "$m" "$MJLAB_COMMIT"
  cd "$m"
  paket install -y -qq libyaml-cpp-dev libboost-all-dev libeigen3-dev libspdlog-dev libfmt-dev
  [ -d .venv ] || uv venv -q --python 3.11 .venv
  # shellcheck disable=SC1091
  source .venv/bin/activate
  uv pip install -q -e .
  dir="src/assets/motions/$robot"; mkdir -p "$dir"; cp "$src/$move.csv" "$dir/teatr_$move.csv"
  say "Готовлю движение $move"
  python scripts/csv_to_npz.py --input-file "$dir/teatr_$move.csv" --output-name "teatr_$move.npz" --input-fps 30 --output-fps 50 --robot "$robot"
  run="${move}_${dof}"
  if [ -z "${ZANOVO:-}" ]; then
    log=$(poslednee "$run")
    if [ -n "$log" ]; then gotovo=$(nomer "$log"); fi
  fi
  ostalos=$((vsego - gotovo))
  if [ "$gotovo" -gt 0 ]; then
    ostalos=$((ostalos - 1))
    [ "$ostalos" -gt 0 ] || die "движение $move уже обучено ($gotovo итераций). Дольше: ITER=20001 bash oblako.sh odno $move $dof. Заново: ZANOVO=1 bash oblako.sh odno $move $dof"
    prod=(--agent.resume=True "--agent.load-run=^$(basename "$log")\$" "--agent.load-checkpoint=^model_$gotovo\.pt\$")
    say "Продолжаю с итерации $gotovo, осталось $ostalos"
  fi
  say "Обучение${CHASOV:+, $CHASOV ч}. Можно остановить через Ctrl+C: политика сохраняется каждые 500 итераций"
  trap 'echo; echo "Останавливаю обучение"' INT
  "${srok[@]}" python scripts/train.py "$task" --motion_file="$dir/teatr_$move.npz" --env.scene.num-envs="${ENVS:-4096}" --agent.max-iterations="$ostalos" --agent.run-name="$run" "${prod[@]}" || true
  trap - INT
  log=$(poslednee "$run"); [ -n "$log" ] || die "обучение остановилось раньше первого сохранения, текст ошибки выше"
  local ck; ck="$log/model_$(nomer "$log").pt"
  echo "Беру политику с итерации $(nomer "$log")"
  say "Видео из симуляции"
  MUJOCO_GL=egl python scripts/play.py "$task" --motion_file="$dir/teatr_$move.npz" --checkpoint_file="$ck" --video True --video-length 400 --num-envs 1 --viewer viser &
  local pid=$!; for _ in $(seq 90); do sleep 2; compgen -G "$log/videos/play/*.mp4" >/dev/null && break; kill -0 $pid 2>/dev/null || break; done; sleep 3; kill $pid 2>/dev/null || true
  out="$KUDA/rezultat_${move}_$(date +%m%d_%H%M).tar.gz"
  local files=(); for f in policy.onnx params videos "$(basename "$ck")"; do [ -e "$log/$f" ] && files+=("$f"); done
  tar -czf "$out" -C "$log" "${files[@]}" -C "$PWD/$dir" "teatr_$move.npz"
  say "Готово: $out"
}

popravka_sm() {  # добавляет в цикл обучения остановку по времени и по Ctrl+C, плавное снижение скорости обучения к концу
  # и возврат к лучшему сохранению, если оценка обвалилась
  if grep -q TEATR_KONEC "$1/training/supermimic.py" && ! grep -q OTKAT "$1/training/supermimic.py"; then git -C "$1" checkout -q -- training/supermimic.py; fi
  python3 - "$1/training/supermimic.py" <<'PY' || die "код loco-mujoco-real изменился, правка для остановки по времени не подошла"
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
if "TEATR_KONEC" not in s:
    def pravka(old, new):
        global s
        assert s.count(old) == 1, old
        s = s.replace(old, new)
    pravka("    while int(state.iteration) < min(int(e.num_iterations), max_iterations):\n        t0 = time.time()\n",
           "    import signal\n"
           "    konec, porciya, stop = float(os.environ.get('TEATR_KONEC', 'inf')), 0.0, []\n"
           "    signal.signal(signal.SIGINT, lambda *_: stop.append(1))\n"
           "    while int(state.iteration) < min(int(e.num_iterations), max_iterations):\n"
           "        if stop or time.time() + porciya > konec:\n"
           "            break\n"
           "        t0 = time.time()\n")
    pravka("        seconds = time.time() - t0\n", "        seconds = time.time() - t0\n        porciya = min(seconds, 300.0)\n")
    # скорость обучения падает по косинусу и доходит до конца как раз к концу отведённого времени
    pravka("    env, traj = _make_env(exp)\n",
           "    ck0, ost = out / 'SuperMimicJax_saved.pkl', float(os.environ.get('TEATR_KONEC', 'inf')) - time.time()\n"
           "    nachalo = int(SuperMimicJax.load_agent(ck0)[1].iteration) if ck0.exists() else 0\n"
           "    if ost < 1e7:\n"
           "        plan = nachalo + max(ost, 600.0) * float(os.environ.get('TEATR_TEMP', '10'))\n"
           "        exp.total_timesteps = float(plan / float(exp.lr_decay_fraction) * int(exp.num_envs))\n"
           "        print(f'TEATR: начинаю с итерации {nachalo}, скорость обучения дойдёт до минимума к итерации {int(plan)}', flush=True)\n"
           "    plokho = 0\n"
           "    env, traj = _make_env(exp)\n")
    # в сохранении лежит старое расписание скорости, ставим новое
    pravka("        _, state = SuperMimicJax.load_agent(checkpoint)\n",
           "        _, state = SuperMimicJax.load_agent(checkpoint)\n"
           "        state = state.replace(actor_state=state.actor_state.replace(tx=agent_conf.actor_tx),\n"
           "                              critic_state=state.critic_state.replace(tx=agent_conf.critic_tx),\n"
           "                              wm_state=state.wm_state.replace(tx=agent_conf.wm_tx))\n")
    pravka("        if not finite:\n            raise RuntimeError(",
           "        plokho = plokho + 1 if best > 1.0 and last['mean_episode_return'] < 0.5 * best else 0\n"
           "        if plokho >= 3:\n"
           "            shutil.copy(out / 'SuperMimicJax_best.pkl', checkpoint)\n"
           "            print(f\"OTKAT: оценка упала до {last['mean_episode_return']:.1f} при лучшей {best:.1f}, возвращаюсь к лучшему сохранению\", flush=True)\n"
           "            raise SystemExit(7)\n"
           "        if not finite:\n            raise RuntimeError(")
    open(p, "w", encoding="utf-8").write(s)
print("Остановка по времени на месте.")
PY
}

supermimic() {  # supermimic <x2|g1>: одна политика на все движения, которую можно запускать на роботе
  local r="$1" imya sreda sustavy csv
  case "$r" in
    x2) imya="AgiBot X2 Ultra"; sreda=X2UltraReal; csv="$CSVX2"; sustavy=agibot_x2_ultra ;;
    g1) imya="Unitree G1"; sreda=G1Real; csv="$CSV29"; sustavy=unitree_g1_29dof ;;
  esac
  local chasov="${CHASOV:-3}" m="$WORK/loco_mujoco_real" dv="$WORK/${r}_dvizheniya" run="$WORK/${r}_obuchenie" gotov="$KUDA/rezultat_${r}_prodolzhenie.tar.gz"
  local ck mem envs konec popytka=0 rc f puti="" out arhiv kadrov luchshee nabor dop=()
  proverka; mkdir -p "$WORK"
  say "Скачиваю код обучения $imya и зависимости (несколько гигабайт)"
  skachat robfiras/loco-mujoco-real "$m" "$LMR_COMMIT"
  popravka_sm "$m"
  paket install -y -qq libgl1 libglib2.0-0
  cd "$m"
  [ -d .venv ] || uv venv -q --python 3.12 .venv
  # shellcheck disable=SC1091
  source .venv/bin/activate
  uv pip install --exclude-newer "$LMR_DATA" "loco-mujoco>=1.2.0,<1.3" "jax[cuda12]<=0.10.1,!=0.10.0" -e .
  loco-mujoco-add-variable --name LOCOMUJOCO_CUSTOM_ROBOT_CONF_PATH --value "$m/lmj_real/smpl_robot_confs"
  JAX_PLATFORMS=cuda python -c 'import jax; print("Видеокарта для JAX:", jax.devices()[0].device_kind)' || die "JAX не видит видеокарту, ошибка выше"
  say "Готовлю движения $imya"
  JAX_PLATFORMS=cpu python "$KIT/x2/dvizheniya.py" "$csv" "$KIT/motions/joints/$sustavy.txt" "$dv" "$sreda"
  kadrov=$(cat "$csv"/*.csv | wc -l); kadrov=$(((kadrov * 5 / 3 + 5000) / 1000 * 1000))   # в CSV 30 кадров в секунду, при обучении 50
  for f in "$csv"/*.csv; do puti+=",$dv/$(basename "$f" .csv).lmj.npz"; done

  if [ -n "${ZANOVO:-}" ] && [ -d "$run" ]; then mv "$run" "${run}_do_$(date +%m%d_%H%M%S)"; fi
  mkdir -p "$run"; ck="$run/SuperMimicJax_saved.pkl"; luchshee="$run/SuperMimicJax_best.pkl"
  if [ ! -e "$ck" ] && [ -z "${ZANOVO:-}" ] && [ -e "$gotov" ]; then echo "Беру прошлое обучение из $(basename "$gotov")"; tar -xzf "$gotov" -C "$run"; fi
  # продолжаем с лучшего сохранения, а не с последнего: последнее могло быть испорчено
  if [ -e "$luchshee" ]; then echo "Продолжаю с лучшего сохранения, его оценка $(cut -c1-5 "$run/best_return.txt" 2>/dev/null || echo неизвестна)"; cp "$luchshee" "$ck"; fi
  # другие движения — другая оценка, лучшее считаем заново
  nabor=$(cd "$csv" && ls | md5sum | cut -c1-12); [ "$(cat "$run/nabor" 2>/dev/null)" = "$nabor" ] || rm -f "$run/best_return.txt"; echo "$nabor" >"$run/nabor"
  mem=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits | head -1)
  envs=2048; [ "$mem" -ge 20000 ] || envs=1024; [ "$mem" -lt 40000 ] || envs=4096
  envs="${ENVS:-$envs}"; [ ! -e "$ck" ] || envs=$(cat "$run/razmer" 2>/dev/null || echo "$envs")
  case "$(nvidia-smi --query-gpu=compute_cap --format=csv,noheader 2>/dev/null | head -1)" in [0-7].*) dop+=(experiment.net_dtype=float32) ;; esac
  konec=$(awk -v n="$(date +%s)" -v h="$chasov" 'BEGIN{printf "%.0f", n + h * 3600}')
  say "Обучение $imya: $(ls "$csv"/*.csv | wc -l) движений, $chasov ч, закончится около $(date -d "@$konec" +%H:%M) по часам сервера"
  echo "Первая строка «it ... return ...» появится минут через 5–15, пока видеокарта готовит программу."
  echo "Ctrl+C остановит обучение после сохранения, это до нескольких минут."
  trap 'echo; echo "Останавливаю обучение"' INT
  while :; do
    popytka=$((popytka + 1)); rc=0; echo "$envs" >"$run/razmer"; rm -f "$run/config.yaml"
    JAX_PLATFORMS=cuda PYTHONUNBUFFERED=1 TEATR_KONEC="$konec" python "training/$r/train_supermimic.py" "hydra.run.dir=$run" \
      experiment.task_factory.params.lafan1_dataset_conf=null "+experiment.task_factory.params.custom_dataset_conf={paths:[${puti#,}]}" \
      "experiment.env_params.th_params.max_n_trajs=$(ls "$csv"/*.csv | wc -l)" "experiment.env_params.th_params.max_n_samples=$kadrov" \
      "experiment.num_envs=$envs" "experiment.env_params.naconmax=$((envs * 70000 / 2048))" "experiment.imag_batch_size=$((envs / 2))" \
      experiment.iterations_per_chunk=500 "experiment.seed=$popytka" "experiment.max_iterations=${ITER:-600000}" experiment.keep_every_steps=0 "${dop[@]}" 2>&1 \
      | tee -i "$run/popytka.txt" || rc=$?
    cat "$run/popytka.txt" >>"$run/zhurnal.txt"
    [ "$rc" != 0 ] || break
    if grep -q "on-finite" "$run/popytka.txt"; then [ -e "$luchshee" ] && cp "$luchshee" "$ck" || break; fi   # испорченные числа: назад к лучшему
    [ "$popytka" -lt 6 ] && [ "$(date +%s)" -lt $((konec - 600)) ] || break
    if [ ! -e "$ck" ]; then
      grep -qiE "RESOURCE_EXHAUSTED|out of memory|failed to allocate" "$run/popytka.txt" && [ "$envs" -gt 256 ] || break
      envs=$((envs / 2)); say "Памяти видеокарты не хватило, пробую с $envs роботами одновременно"
    elif [ "$rc" = 7 ]; then say "Оценка обвалилась, продолжаю с лучшего сохранения"
    else say "Обучение прервалось, продолжаю с последнего сохранения"; fi
  done
  trap - INT
  [ "$rc" = 0 ] || echo "ВНИМАНИЕ: обучение закончилось раньше срока с ошибкой, она выше и в rezultat_zhurnal.txt"
  if [ -e "$luchshee" ]; then ck="$luchshee"; say "Беру лучшее сохранение, оценка $(cut -c1-5 "$run/best_return.txt" 2>/dev/null)"; fi
  [ -e "$ck" ] || die "обучение не дошло до первого сохранения, ошибка выше"

  out="$WORK/${r}_itog"; rm -rf "$out"; mkdir -p "$out"
  say "Сохраняю политику для MuJoCo и робота"
  JAX_PLATFORMS=cpu python deployment/export_bundle.py --checkpoint "$ck" --output "$out/politika" | tee "$out/eksport.txt"
  JAX_PLATFORMS=cpu python deployment/validate_bundle.py --bundle "$out/politika" --checkpoint "$ck" >>"$out/eksport.txt" 2>&1 \
    && echo "Сверка с обучением прошла." || echo "ВНИМАНИЕ: сверка политики с обучением не прошла, подробности в eksport.txt. На робота такую политику не ставить."
  say "Проверка: каждое движение от начала до конца, с видео"
  MUJOCO_GL=egl python "$KIT/x2/proverka_x2.py" "$m" "$out/politika" "$out" --video --imya "$imya" || echo "Проверка прервалась, политика при этом сохранена."
  cp "$run/metrics.csv" "$run/zhurnal.txt" "$out/" 2>/dev/null || true
  arhiv="$KUDA/rezultat_${r}_$(date +%m%d_%H%M).tar.gz"
  tar -czf "$arhiv" -C "$out" .
  tar -czf "$gotov.tmp" -C "$run" --transform "s/$(basename "$ck")/SuperMimicJax_saved.pkl/" "$(basename "$ck")" razmer && mv "$gotov.tmp" "$gotov"
  say "Готово: $arhiv"
  echo "Для продолжения на другом сервере: $(basename "$gotov")"
}

otpravit() {  # кладёт результаты в хранилище Yandex по временным ссылкам из ~/.teatr_sklad, их туда записывает yandex.sh
  local s="$HOME/.teatr_sklad" bylo="$HOME/.teatr_sklad_bylo" nov k u a f imya novoe="" spisok_u="" rc=0
  [ -s "$s" ] || return 0
  nov=$(mktemp); echo "zadanie ${ZID:-0} $(date +%s)" >"$nov"; touch "$bylo"
  while read -r k u; do
    a=""
    case "$k" in
      spisok) spisok_u="$u"; continue ;;
      zhurnal) a="${ZHURNAL:-$(ls -t "$KUDA"/rezultat_*.txt 2>/dev/null | head -1)}" || true
        if [ -s "$a" ]; then tail -c 400000 "$a" >"$nov.zh"; curl -sf -m 120 --retry 3 -o /dev/null -T "$nov.zh" "$u" || true; rm -f "$nov.zh"; fi; continue ;;
      prodolzhenie) a="$KUDA/rezultat_x2_prodolzhenie.tar.gz" ;;
      prodolzhenie_g1) a="$KUDA/rezultat_g1_prodolzhenie.tar.gz" ;;
      odno) for f in $(ls -t "$KUDA"/rezultat_*_[0-9]*.tar.gz 2>/dev/null); do   # самое свежее одиночное движение
          case "$(basename "$f")" in rezultat_x2_*|rezultat_g1_*|rezultat_vse_*|rezultat_r1_*|rezultat_h2_*|rezultat_t800_*|rezultat_t1_*|rezultat_bumi_*) ;; *) a="$f"; break ;; esac
        done ;;
      *) a=$(ls -t "$KUDA/rezultat_${k}"_[0-9]*.tar.gz 2>/dev/null | head -1) || true ;;
    esac
    [ -s "$a" ] || continue
    imya="$k $(basename "$a") $(stat -c '%s %Y' "$a")"
    if grep -qxF "$imya" "$bylo"; then echo "$imya" >>"$nov"
    elif curl -sSf -m 3600 --retry 5 --retry-all-errors -o /dev/null -T "$a" "$u"; then echo "$imya" >>"$nov"; novoe=1
    else rc=1; echo "ВНИМАНИЕ: $(basename "$a") в хранилище не загрузился, на сервере он цел"; fi
  done <"$s"
  if [ -n "$spisok_u" ] && curl -sSf -m 120 --retry 5 --retry-all-errors -o /dev/null -T "$nov" "$spisok_u"; then
    [ -z "$novoe" ] || say "Результаты отправлены в хранилище, забрать на компьютере: bash yandex.sh zabrat"
  else rc=1; echo "ВНИМАНИЕ: хранилище не ответило, результаты остались только на сервере"; fi
  mv "$nov" "$bylo"; return "$rc"
}

itog() {  # отправляет результаты, а при VYKL=1 ещё и выключает сервер после обучения, удачного или нет
  local rc=$?; trap - EXIT
  otpravit || true
  if [ "${VYKL:-}" = 1 ]; then
    [ "$rc" = 0 ] || say "Обучение закончилось с ошибкой"
    say "Сервер выключится через 5 минут. Оставить его включённым: sudo shutdown -c"
    $SUDO shutdown -h +5 || echo "Выключить сервер не получилось, он продолжает оплачиваться"
  fi
  exit "$rc"
}

case "${1:-}" in x2|g1|vse|odno|r1|h2|t800|t1|bumi)
  [[ "${CHASOV:-1}" =~ ^[0-9]+([.][0-9]+)?$ ]] && awk -v h="${CHASOV:-1}" 'BEGIN{exit !(h>0)}' || die "CHASOV — это число часов, например 4 или 0.5"
  $SUDO shutdown -c >/dev/null 2>&1 || true   # отменить выключение, назначенное прошлым обучением
  trap itog EXIT ;;
esac
case "${1:-}" in
  drayver) drayver ;;
  proverka) proverka ;;
  x2|g1) supermimic "$1" ;;
  vse) vse g1 ;;
  r1|h2|t800|t1|bumi) vse "$1" ;;
  proba) proba "${2:-}" ;;
  ochered) shift; ochered "$@" ;;
  hod) hod ;;
  otpravit) otpravit ;;
  odno) shift; odno "$@" ;;
  *) usage ;;
esac
