#!/usr/bin/env bash
# Сервер с видеокартой в Yandex Cloud. Запускайте на своём компьютере, не на сервере.
#
#   bash yandex.sh poisk             # найти свободную видеокарту во всех зонах и создать сервер
#   ZHDAT=3 bash yandex.sh poisk     # если свободных нет, повторять поиск 3 часа
#   bash yandex.sh nastroit          # закончить настройку, если она прервалась
#   VYKL=1 bash yandex.sh pusk ochered x2:4 vse:1 t800   # учить по очереди, потом выключить сервер. Подключаться к нему не нужно
#   bash yandex.sh hod               # как идёт обучение, запущенное через pusk
#   CHASOV=4 VYKL=1 bash yandex.sh uchit x2   # то же через SSH, с терминалом сервера. Другие команды и настройки как у oblako.sh
#   bash yandex.sh vojti             # открыть терминал сервера
#   bash yandex.sh zabrat            # скачать результаты в эту папку
#   bash yandex.sh papka /media/я/Диск/teatr   # хранить архивы результатов на другом диске
#   bash yandex.sh stop              # остановить: платится только диск
#   bash yandex.sh udalit            # удалить сервер вместе с диском
#
# Карты по порядку предпочтения: KARTY="t4i v100 t4". Только прерываемые: DESHEVO=1 bash yandex.sh poisk
# Одна карта в одной зоне: GPU=t4 ZONES=ru-central1-d bash yandex.sh kvoty, потом так же sozdat
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NAME=teatr-gpu
CORES=8; DISK=100; SVOI_RAM="${RAM:-}"
read -ra ZONES <<<"${ZONES:-ru-central1-a}"   # для kvoty и sozdat, можно несколько через пробел
ZAKRYTY=" ru-central1-b "   # Yandex отвечает, что зона недоступна
NET_KARTY=""   # где Yandex ответил, что такой карты не бывает: туда больше не стучимся
ARH="$KIT"            # где лежат архивы результатов, другую папку задаёт команда papka
PAPKAF="$HOME/.teatr_papka"
LOG="$KIT/yandex_log.txt"   # полные ответы Yandex на попытки создать сервер
KEY="$HOME/.ssh/teatr_yandex"
SSH=(-i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile="$HOME/.ssh/teatr_yandex_hosts" -o ConnectTimeout=15 -o ServerAliveInterval=10
  -o ControlMaster=auto -o ControlPath="$HOME/.ssh/teatr_%C" -o ControlPersist=15m)   # все команды идут через одно подключение
zakryt_ssh() { ssh "${SSH[@]}" -O exit "yc-user@$IP" >/dev/null 2>&1 </dev/null || true; }
RD=teatr_robotov      # папка комплекта на сервере
VKLYUCHIL=""          # 1, если сервер включил этот запуск скрипта
karta() {  # цены с НДС за GPU, vCPU и ГБ памяти в час: обычная машина и прерываемая, документация Yandex, декабрь 2026
  case "$1" in
    t4i)  PLATFORM=standard-v3-t4i; GPU_QUOTA=compute.instanceT4IGpus.count; RAM=32; OBYCH="158.11 1.15 0.3074"; PRER="21.09 1.15 0.3074" ;;
    t4)   PLATFORM=standard-v3-t4;  GPU_QUOTA=compute.instanceT4Gpus.count;  RAM=32; OBYCH="70.27 1.15 0.3074";  PRER="17.56 0.3184 0.0768" ;;
    v100) PLATFORM=gpu-standard-v2; GPU_QUOTA=compute.instanceGpus.count;    RAM=48; OBYCH="261.28 1.24 0.3246"; PRER="65.34 0.335 0.0733" ;;
    *) echo "СТОП: карта может быть t4i, t4 или v100" >&2; exit 2 ;;
  esac
  RAM="${SVOI_RAM:-$RAM}"
}
cena() {  # cena <карта> <1 = прерываемая>: рублей в час вместе с диском и адресом
  local t; karta "$1"; [ -n "$2" ] && t="$PRER" || t="$OBYCH"
  awk -v v="$CORES" -v r="$RAM" -v d="$DISK" '{printf "%.0f", $1+$2*v+$3*r+d*0.0199+0.26}' <<<"$t"
}
karta "${GPU:=t4i}"
say() { printf '\n== %s\n' "$*"; }
die() { echo "СТОП: $*" >&2; exit 1; }
usage() { sed -n '2,17p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 2; }
da() {  # da <вопрос> [да]: понимает и русские ответы, набранные в английской раскладке. Второе слово: что считать ответом, если его нет
  local a n
  for n in 1 2 3; do
    read -rp "$1 [да/нет] " a || break
    case "$a" in
      да|Да|ДА|дА|д|Д|lf|Lf|LF|l|L|y|Y|yes|Yes|YES|si|Si) return 0 ;;
      нет|Нет|НЕТ|н|Н|ytn|Ytn|YTN|n|N|no|No|NO) echo "Хорошо, не делаю."; return 1 ;;
      *) echo "Не понял ответ «$a». Напишите да или нет" ;;
    esac
  done
  if [ "${2:-}" = да ]; then return 0; fi
  echo "Отменено."; return 1
}

SET='DeadlineExceeded|Unavailable|deadline exceeded|connection re|no such host|i/o timeout|TLS handshake|network is unreachable'
yc_chitat() {  # yc для чтения: при обрыве связи пробует три раза. VIDNO=1 сразу показывает сообщения yc
  local n e rc; e=$(mktemp); SBOY=
  for n in 1 2 3; do
    rc=0
    if [ -n "${VIDNO:-}" ]; then yc "$@" 2> >(tee "$e" >&2) || rc=$?; sleep 0.2; else yc "$@" 2>"$e" || rc=$?; fi
    SBOY=; if [ "$rc" = 0 ] || ! grep -qE "$SET" "$e"; then break; fi
    SBOY=1
    [ "$n" = 3 ] || { echo "Yandex Cloud не ответил, пробую ещё раз" >&2; sleep "${PAUZA:-5}"; }
  done
  [ "$rc" = 0 ] || [ -n "${VIDNO:-}" ] || cat "$e" >&2
  rm -f "$e"; return "$rc"
}

vhod() {
  command -v yc >/dev/null || [ ! -x "$HOME/yandex-cloud/bin/yc" ] || export PATH="$HOME/yandex-cloud/bin:$PATH"
  command -v yc >/dev/null || die "нет программы yc. Установка: curl -sSL https://storage.yandexcloud.net/yandexcloud-yc/install.sh | bash, затем откройте новый терминал и выполните yc init"
  CLOUD=$(yc config get cloud-id 2>/dev/null || true)
  [ -n "$CLOUD" ] || die "yc не настроен. Выполните yc init и выберите облако и каталог default"
  # yc может попросить войти в браузере, поэтому его сообщения видны
  VIDNO=1 yc_chitat resource-manager cloud get "$CLOUD" >/dev/null && return 0
  [ -z "$SBOY" ] || die "Yandex Cloud не отвечает по сети. Входить заново не нужно. Повторите команду через минуту, а если не поможет, включите или выключите VPN или смените сеть"
  die "нет доступа к облаку $CLOUD, причина выше. Войдите заново: yc init"
}

# --- квоты: идентификатор, нужное значение, как показать ---
nuzhno() {
  echo "$GPU_QUOTA 1 1"
  local z; for z in "${ZONES[@]}"; do
    echo "compute.instanceCores.count.$z $CORES 1"
    echo "compute.instanceMemory.size.$z $((RAM * 1073741824)) 1073741824"
    echo "compute.ssdDisks.size.$z $((DISK * 1073741824)) 1073741824"
  done
}

kvoty_spisok() {  # печатает таблицу, недостающие складывает в NEHVATAET
  NEHVATAET=(); local id need unit out have
  echo "квота                                              сейчас    нужно"
  while read -r id need unit; do
    if ! out=$(yc_chitat quota-manager quota-limit get --quota-id="$id" --resource-id="$CLOUD" --resource-type=resource-manager.cloud </dev/null); then
      die "не удалось прочитать квоту $id"
    fi
    have=$(awk '$1=="limit:"{print $2; exit}' <<<"$out"); have="${have:-0}"
    awk -v i="$id" -v h="$have" -v n="$need" -v u="$unit" 'BEGIN{printf "%-48s %8g %8g%s\n", i, h/u, n/u, (h+0<n+0) ? "  мало" : ""}'
    awk -v h="$have" -v n="$need" 'BEGIN{exit !(h+0<n+0)}' && NEHVATAET+=("$id=$need") || true
  done < <(nuzhno)
  echo "Память и диск указаны в ГБ."
}

proverka() {
  vhod; say "Облако $CLOUD"
  kvoty_spisok
  [ ${#ZONES[@]} -lt 2 ] || echo "Процессоры, память и диск нужны хотя бы в одной из зон."
  if [ ${#NEHVATAET[@]} -gt 0 ]; then echo "Не хватает: ${#NEHVATAET[@]}. Запросить: bash yandex.sh kvoty"; else echo "Квот достаточно. Дальше: bash yandex.sh sozdat"; fi
}

kvoty() {
  vhod; say "Квоты облака $CLOUD"
  kvoty_spisok
  [ ${#NEHVATAET[@]} -gt 0 ] || { echo "Запрашивать нечего, квот достаточно."; return; }
  da "Отправить в Yandex Cloud запрос на увеличение этих квот?" || return 0
  local a=() q; for q in "${NEHVATAET[@]}"; do a+=(--desired-limit "quota-id=${q%=*},value=${q#*=}"); done
  yc quota-manager quota-request create --resource-type resource-manager.cloud --resource-id "$CLOUD" "${a[@]}"
  echo "Запрос отправлен. Решение видно в консоли на странице квот, вкладка с историей запросов, или в: bash yandex.sh proverka"
}

# --- машина ---
pole() { python3 -c '
import json, sys
d = json.load(sys.stdin)
if sys.argv[1] == "status": print(d.get("status", ""))
else: print(d["network_interfaces"][0].get("primary_v4_address", {}).get("one_to_one_nat", {}).get("address", ""))' "$1"; }
est() {  # есть ли машина; описание в J. Любая другая ошибка останавливает скрипт, чтобы не принять сбой связи за «машины нет»
  local e; e=$(mktemp)
  if J=$(yc_chitat compute instance get "$NAME" --format json 2>"$e"); then rm -f "$e"; return 0; fi
  if grep -qi "not found" "$e"; then rm -f "$e"; return 1; fi
  cat "$e" >&2; rm -f "$e"; die "Yandex Cloud не ответил, состояние сервера неизвестно. Проверьте его в консоли"
}
klyuch() { [ -f "$KEY" ] || { mkdir -p "$HOME/.ssh"; chmod 700 "$HOME/.ssh"; ssh-keygen -q -t ed25519 -N "" -C teatr -f "$KEY"; }; }

podset() {  # подсеть зоны $1 в SUB; если её нет, создаёт бесплатную подсеть в той же сети
  local j; j=$(yc_chitat vpc subnet list --format json) || die "не удалось получить список подсетей, сервер не создан"
  SUB=$(python3 -c 'import json,sys; print(next((s["id"] for s in json.load(sys.stdin) if s.get("zone_id")==sys.argv[1]), ""))' "$1" <<<"$j")
  [ -z "$SUB" ] || return 0
  local net; net=$(python3 -c 'import json,sys; d=json.load(sys.stdin); print(d[0]["network_id"] if d else "")' <<<"$j")
  [ -n "$net" ] || return 1
  SUB=$(yc vpc subnet create --name "teatr-$1" --zone "$1" --network-id "$net" --range "10.21$(($(printf %d "'${1: -1}") - 97)).0.0/24" --format json 2>>"$LOG" \
    | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])' 2>/dev/null) || return 1
}

ubrat_disk() {  # после неудачи может остаться пустой диск, созданный этой же попыткой
  local d; d=$(yc_chitat compute disk get "$NAME-disk" --format json 2>/dev/null) || return 0
  python3 -c 'import json,sys; sys.exit(bool(json.load(sys.stdin).get("instance_ids")))' <<<"$d" || return 0
  yc compute disk delete "$NAME-disk" >>"$LOG" 2>&1 || echo "Остался диск $NAME-disk, удалите его в консоли."
}

popytka() {  # popytka <карта> <зона> <1 = прерываемая>; 0 — машина создана
  local out opt=(); karta "$1"; [ -z "$3" ] || opt=(--preemptible)
  podset "$2" || { echo "нет подсети"; return 1; }
  if out=$(yc compute instance create --name "$NAME" --zone "$2" --platform "$PLATFORM" --cores "$CORES" --memory "$RAM" --gpus 1 \
      --network-interface "subnet-id=$SUB,nat-ip-version=ipv4" \
      --create-boot-disk "name=$NAME-disk,image-folder-id=standard-images,image-family=ubuntu-2204-lts,type=network-ssd,size=$DISK,auto-delete=true" \
      --ssh-key "$KEY.pub" ${opt[@]+"${opt[@]}"} --format json 2>&1 </dev/null); then echo "СОЗДАН"; return 0; fi
  { echo "=== $(date '+%F %T') $1 $2 ${3:+прерываемая}"; echo "$out"; } >>"$LOG"
  if est; then echo "ошибка"; echo "$out"; die "машина $NAME создана с ошибкой и может оплачиваться. Удалите её: bash yandex.sh udalit"; fi
  ubrat_disk
  case "$out" in
    *"Not enough resources"*) echo "нет свободных" ;;
    *[Qq]uota*|*"limit on"*) echo "не хватает квоты" ;;
    *PermissionDenied*|*Unauthenticated*|*[Bb]illing*|*"payment"*) echo "отказ"; echo "$out"; die "Yandex не разрешает создавать платные ресурсы. Проверьте, что облако $CLOUD привязано к платёжному аккаунту с грантом: https://center.yandex.cloud/billing/accounts" ;;
    *"not available"*|*"not allowed"*|*"not supported"*|*[Pp]latform*) echo "такой карты здесь нет"; NET_KARTY+="|$1 $2|" ;;
    *) grep -qE "$SET" <<<"$out" && echo "Yandex не ответил" || { echo "ошибка"; grep -m1 ERROR <<<"$out" || true; } ;;
  esac
  return 1
}

adres() {  # запускает остановленную машину и ждёт SSH; адрес в IP
  est || die "сервера $NAME нет. Создать: bash yandex.sh sozdat"
  vklyuchit
  IP=$(pole ip <<<"$J"); [ -n "$IP" ] || die "у сервера нет публичного адреса, его состояние: $(pole status <<<"$J")"
  zhdat_ssh
}
vklyuchit() {  # включает остановленную машину. Видеокарту за это время могли занять, тогда ждёт
  local n out
  while [ "$(pole status <<<"$J")" = STOPPING ]; do echo "Сервер выключается, жду"; sleep "${PAUZA:-10}"; est; done
  [ "$(pole status <<<"$J")" = STOPPED ] || return 0
  say "Сервер выключен, включаю"
  for n in $(seq 30); do
    if out=$(yc compute instance start "$NAME" 2>&1); then VKLYUCHIL=1; est; return 0; fi
    grep -q "Not enough resources" <<<"$out" || { echo "$out"; die "сервер не включился, причина выше. Файлы на его диске целы"; }
    [ "$n" = 30 ] || { echo "Свободной видеокарты сейчас нет, пробую снова через минуту ($n из 30). Остановить: Ctrl+C"; sleep "${PAUZA:-60}"; }
  done
  die "видеокарту за полчаса не дали. Файлы на диске сервера целы, повторите позже. Только скачать можно и без карты: в консоли Yandex откройте машину $NAME, «Изменить», выберите платформу Intel Ice Lake без GPU, сохраните и повторите zabrat"
}
zhdat_ssh() {
  local n p; for n in $(seq 25); do
    ssh "${SSH[@]}" -o BatchMode=yes "yc-user@$IP" true 2>/dev/null </dev/null && return
    zakryt_ssh
    [ "$n" = 1 ] && echo "Жду ответа сервера $IP (до 20 минут). Не отвечает дольше 3 минут: Ctrl+C и другая сеть, например интернет с телефона"
    p=5; [ "$n" -le 8 ] || p=45   # частые попытки некоторые сети принимают за атаку и продлевают блокировку
    sleep "${PAUZA:-$p}"
  done
  die "сервер $IP не отвечает по SSH"
}
na() { ssh "${SSH[@]}" "yc-user@$IP" "$@"; }
nadezhno() {  # команда на сервере; при обрыве связи (код 255) ждёт сервер и повторяет. Только для команд, которые можно повторять
  local n rc
  for n in 1 2 3 4 5; do
    rc=0; na "$@" </dev/null || rc=$?
    [ "$rc" = 255 ] || return "$rc"
    [ "$n" = 5 ] || { echo "Связь с сервером прервалась, пробую ещё раз"; sleep "${PAUZA:-5}"; zhdat_ssh; }
  done
  return 255
}

FAYLY=(--exclude=./.venv --exclude=./.repetitsiya --exclude='./rezultat_*' --exclude=./rezultaty --exclude='*.zip' --exclude=./yandex_log.txt --exclude=./.git --exclude=./.github --exclude=./docs --exclude=./tests --exclude=./spektakl3d --exclude=__pycache__)
versiya() { tar -C "$KIT" "${FAYLY[@]}" --sort=name --mtime=@0 --owner=0 --group=0 -cf - . | md5sum | cut -c1-32; }
obnovit() {  # если комплект на компьютере новее, чем на сервере, загружает его
  local tam; tam=$(nadezhno "cat $RD/.versiya 2>/dev/null || echo net" | tail -1) || die "связь с сервером пропала"
  [ "$tam" = "$(versiya)" ] || zagruzit
}
zagruzit() {
  say "Загружаю комплект на сервер"
  local n; for n in 1 2 3 4 5; do
    if tar -C "$KIT" "${FAYLY[@]}" -czf - . | na "mkdir -p $RD && tar -xzf - -C $RD && echo $(versiya) >$RD/.versiya"; then return 0; fi
    [ "$n" = 5 ] || { echo "Загрузка прервалась, пробую ещё раз"; sleep "${PAUZA:-5}"; zhdat_ssh; }
  done
  die "не удалось загрузить комплект на сервер. Сервер оплачивается. Продолжить: bash yandex.sh nastroit"
}

sozdat() {  # одна карта, зоны из ZONES
  vhod; net_mashiny
  say "Новый сервер: $PLATFORM, $CORES vCPU, $RAM ГБ памяти, SSD $DISK ГБ, Ubuntu 22.04${DESHEVO:+, прерываемый}"
  echo "Около $(cena "$GPU" "${DESHEVO:-}") ₽ в час вместе с диском и адресом."
  da "Создать? С этого момента начнётся оплата" || return 0
  klyuch; local z
  for z in "${ZONES[@]}"; do
    printf '%s: ' "$z"; if popytka "$GPU" "$z" "${DESHEVO:-}"; then nastroit; return; fi
  done
  die "сервер не создан, деньги не списываются. Поиск по всем зонам и картам: bash yandex.sh poisk"
}
net_mashiny() { if est; then die "сервер $NAME уже есть. Закончить настройку: bash yandex.sh nastroit. Удалить: bash yandex.sh udalit"; fi; }

plan() {  # читает список квот; «nehvataet» — чего не хватает, «gotovo» — в каких зонах можно создавать
  yc_chitat quota-manager quota-limit list --service=compute --resource-type=resource-manager.cloud --resource-id="$CLOUD" --format json </dev/null \
  | python3 -c '
import json, sys
mode, cores, ram, disk, closed, gpus = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) << 30, int(sys.argv[4]) << 30, sys.argv[5].split(), sys.argv[6:]
d = json.load(sys.stdin)
q = {}
for x in d.get("quota_limits") or d.get("quotaLimits") or []:
    q[x.get("quota_id") or x.get("quotaId")] = float(x.get("limit") or 0) - float(x.get("usage") or 0)
P = "compute.instanceCores.count."
zones = sorted(k[len(P):] for k in q if k.startswith(P) and k[len(P):] not in closed)
need = {}
for g in gpus: need[g] = 1
for z in zones:
    need[P + z] = cores
    need["compute.instanceMemory.size." + z] = ram
    need["compute.ssdDisks.size." + z] = disk
    if "compute.instanceT4Gpus.count" in gpus and "compute.instanceT4Gpus.count." + z in q: need["compute.instanceT4Gpus.count." + z] = 1
if mode == "zony": print(*zones)
elif mode == "nehvataet":
    for k, v in need.items():
        if q.get(k, 0) < v: print(f"{k}={v}")
else:
    for z in zones:
        if q.get(P + z, 0) >= cores and q.get("compute.ssdDisks.size." + z, 0) >= disk:
            print("zona", z, int(q.get("compute.instanceMemory.size." + z, 0)) >> 30)
    for g in gpus:
        if q.get(g, 0) >= 1: print("gpu", g)
' "$1" "$CORES" "$2" "$DISK" "$ZAKRYTY" "${@:3}"
}

rezhim() { [ -n "$1" ] && echo "прерываемая" || echo "обычная    "; }

poisk() {
  local spisok k z m ram=0 gq=() vse kand="" q a=() modes=(1 "") konec prohod=0
  [ -z "${DESHEVO:-}" ] || modes=(1)
  read -ra spisok <<<"${KARTY:-t4i v100 t4}"
  for k in "${spisok[@]}"; do karta "$k"; gq+=("$GPU_QUOTA"); [ "$RAM" -le "$ram" ] || ram="$RAM"; done
  vhod; net_mashiny
  say "Ищу видеокарту в облаке $CLOUD"
  vse=$(plan zony "$ram" "${gq[@]}") || die "не удалось прочитать квоты"
  [ -n "$vse" ] || die "Yandex не показал ни одной доступной зоны"
  echo "Зоны: $vse"; echo "Варианты, по порядку:"
  for m in "${modes[@]}"; do for k in "${spisok[@]}"; do
    printf '  %-5s %s  около %s ₽ в час\n' "$k" "$(rezhim "$m")" "$(cena "$k" "$m")"
  done; done
  echo "Прерываемую машину Yandex может остановить в любой момент и всегда останавливает через 24 часа."
  mapfile -t NEHVATAET < <(plan nehvataet "$ram" "${gq[@]}")
  [ ${#NEHVATAET[@]} -eq 0 ] || echo "Сначала запрошу недостающие квоты (${#NEHVATAET[@]} шт.), это бесплатно."
  da "Искать и создать первый доступный сервер? Оплата начнётся, когда он будет создан" || return 0
  if [ ${#NEHVATAET[@]} -gt 0 ]; then
    for q in "${NEHVATAET[@]}"; do a+=(--desired-limit "quota-id=${q%=*},value=${q#*=}"); done
    if yc quota-manager quota-request create --resource-type resource-manager.cloud --resource-id "$CLOUD" "${a[@]}" >>"$LOG" 2>&1; then
      echo "Запрос на квоты отправлен."; sleep "${PAUZA:-10}"
    else echo "Запрос на квоты не принят, ищу с теми, что есть. Подробности в yandex_log.txt"; fi
  fi
  klyuch
  konec=$(($(date +%s) + ${ZHDAT:-0} * 3600))
  while :; do
    prohod=$((prohod + 1)); say "Проход $prohod, $(date +%H:%M)"
    kand=$(plan gotovo "$ram" "${gq[@]}") || kand=""
    for m in "${modes[@]}"; do for k in "${spisok[@]}"; do for z in $vse; do
      case "$NET_KARTY" in *"|$k $z|"*) continue ;; esac
      karta "$k"; printf '%-5s %s  %-14s ' "$k" "$(rezhim "$m")" "$z"
      if ! grep -qx "gpu $GPU_QUOTA" <<<"$kand"; then echo "нет квоты на карту"; continue; fi
      if ! awk -v z="$z" -v r="$RAM" '$1=="zona" && $2==z && $3+0>=r {f=1} END{exit !f}' <<<"$kand"; then echo "нет квоты в зоне"; continue; fi
      if popytka "$k" "$z" "$m"; then printf '\a'; echo "Цена около $(cena "$k" "$m") ₽ в час."; nastroit; return; fi
    done; done; done
    [ "$(date +%s)" -lt "$konec" ] || break
    echo "Свободных карт пока нет. Следующая попытка через 5 минут, остановить: Ctrl+C"; sleep "${PAUZA:-300}"
  done
  die "свободных карт сейчас нет, сервер не создан, деньги не списываются. Повторять поиск самостоятельно 3 часа: ZHDAT=3 bash yandex.sh poisk"
}

drayver_rabotaet() { nadezhno "nvidia-smi >/dev/null 2>&1"; }
nastroit() {  # комплект, драйвер, перезагрузка, проверка. Можно запускать повторно: сделанное пропускает
  local boot novyi="" dalshe="Сервер работает и оплачивается. Продолжить: bash yandex.sh nastroit. Удалить: bash yandex.sh udalit"
  adres; zagruzit
  if ! drayver_rabotaet; then
    nadezhno "bash $RD/oblako.sh drayver" || die "драйвер не установился. $dalshe"
    say "Перезагружаю сервер"
    boot=$(nadezhno "cat /proc/sys/kernel/random/boot_id" | tail -1) || die "связь с сервером пропала. $dalshe"
    na "sudo reboot" 2>/dev/null </dev/null || true
    zakryt_ssh
    for _ in $(seq 60); do
      sleep "${PAUZA:-5}"
      novyi=$(ssh "${SSH[@]}" -o BatchMode=yes "yc-user@$IP" "cat /proc/sys/kernel/random/boot_id" 2>/dev/null </dev/null) || { zakryt_ssh; continue; }
      [ "$novyi" = "$boot" ] || break
      zakryt_ssh
    done
    [ -n "$novyi" ] && [ "$novyi" != "$boot" ] || die "сервер не вернулся после перезагрузки. $dalshe"
  fi
  nadezhno "bash $RD/oblako.sh proverka" || die "сервер не прошёл проверку. $dalshe"
  say "Готово. Обучение X2: CHASOV=4 VYKL=1 bash yandex.sh uchit x2. Обучение G1: CHASOV=4 VYKL=1 bash yandex.sh uchit g1"
  napomnit
}

proverit_zadanie() {  # проверяет параметры обучения, настройки складывает в ZADANIE
  local a v; ZADANIE=""; for a in "$@"; do [[ "$a" =~ ^[a-z0-9_]+(:[0-9.]+)?$ ]] || die "непонятный параметр $a"; done
  case "$1" in x2|g1|vse|r1|h2|t800|t1|bumi|odno|ochered) ;; *) die "учить можно x2, g1, vse, r1, h2, t800, t1, bumi, odno или ochered, а не $1" ;; esac
  [[ "${CHASOV:-1}" =~ ^[0-9]+([.][0-9]+)?$ ]] || die "CHASOV — это число часов, например 4 или 0.5"
  for v in CHASOV VYKL ITER ENVS ZANOVO DOP ONNX; do [ -z "${!v:-}" ] || ZADANIE+="$v=$(printf %q "${!v}") "; done
}
uchit() {
  [ $# -gt 0 ] || die "что учить: bash yandex.sh uchit x2, uchit vse, uchit ochered x2 t800 или uchit odno talk"
  local cmd; proverit_zadanie "$@"; cmd="$ZADANIE"
  vhod; adres
  if ! drayver_rabotaet; then say "Сервер ещё не настроен, заканчиваю настройку"; nastroit; fi
  if nadezhno "pgrep -f 'oblako[.]sh (x2|g1|vse|odno|r1|h2|t800|t1|bumi|ochered)'" >/dev/null; then
    die "на сервере уже идёт обучение. Посмотреть: bash yandex.sh vojti"
  fi
  obnovit
  if sklad && ssylki_dlya_servera 2>/dev/null | na "umask 077; cat >.teatr_sklad; rm -f .teatr_sklad_bylo"; then echo "Результаты сервер сам положит в хранилище."; fi
  echo "Обучение идёт на сервере. Когда оно начнётся, это окно можно просто закрыть. Вернуться: bash yandex.sh vojti"
  [ "${VYKL:-}" = 1 ] || echo "После обучения сервер останется включённым. Чтобы он выключился сам, запускайте с VYKL=1"
  sleep "${PAUZA:-3}"
  na -t "tmux has-session -t teatr 2>/dev/null || tmux new-session -d -s teatr -c ~/$RD; tmux pipe-pane -t teatr 'cat >~/$RD/rezultat_zhurnal.txt'; tmux send-keys -t teatr C-u; tmux send-keys -t teatr 'cd ~/$RD && $cmd bash oblako.sh $*' Enter; tmux attach -t teatr" || true
  napomnit
}
napomnit() { echo; [ "${VYKL:-}" != 1 ] || echo "Сервер выключится сам через 5 минут после обучения. На выключенном платится только диск."; echo "Пока сервер включён, он оплачивается. Скачать результат: bash yandex.sh zabrat. Удалить сервер: bash yandex.sh udalit"; }

vojti() { vhod; adres; na -t "tmux new-session -A -s teatr -c ~/$RD" || true; napomnit; }

# --- обучение без SSH: задание едет в метаданных машины, результат сервер отдаёт по ссылке ---
WEBF="$HOME/.ssh/teatr_yandex_web"   # секретная часть ссылки
taina() { [ -s "$WEBF" ] || { mkdir -p "$HOME/.ssh"; (umask 077; od -An -N12 -tx1 /dev/urandom | tr -d ' \n' >"$WEBF"); }; cat "$WEBF"; }
ekran() { yc_chitat compute instance get-serial-port-output "$NAME" 2>/dev/null | tr '\r' '\n' | sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g' || true; }

# Хранилище Yandex: сервер кладёт туда результаты, компьютер забирает. Прямая связь между ними не нужна.
SVEZHEE="spisok zhurnal x2 g1 vse r1 h2 t800 t1 bumi odno prodolzhenie prodolzhenie_g1"   # что сервер может туда положить
sklad() {  # закрытое хранилище этого каталога, имя в BUCKET. sklad sozdat: создать, если его ещё нет
  local f; [ -z "${BUCKET:-}" ] || return 0
  f=$(yc config get folder-id 2>/dev/null) || f=""; [ -n "$f" ] || return 1
  if ! yc_chitat storage bucket get "teatr-$f" >/dev/null 2>&1; then
    [ "${1:-}" = sozdat ] || return 1
    echo "Чтобы забирать результаты без подключения к серверу, нужно закрытое хранилище в вашем облаке. До 1 ГБ в месяц бесплатно, предел ставлю 5 ГБ."
    da "Создать его?" || return 1
    yc storage bucket create "teatr-$f" --max-size 5368709120 >/dev/null || { echo "Хранилище не создалось, причина выше"; return 1; }
  fi
  BUCKET="teatr-$f"
}
ssylka() {  # ssylka <GET|PUT> <имя> <секунд>: временная ссылка на один файл хранилища
  local o; o=$(yc_chitat storage s3 presign "s3://$BUCKET/$2" --expires-in "$3" --http-method "$1") || return 1
  grep -oE 'https://[^[:space:]"]+' <<<"$o" | head -1
}
ssylki_dlya_servera() {  # по строке «имя ссылка»: по ним можно только записать эти файлы, срок 30 дней
  local k u; for k in $SVEZHEE; do u=$(ssylka PUT "$k" 2592000) && [ -n "$u" ] || return 1; echo "$k $u"; done
}
iz_sklada() { local u; u=$(ssylka GET "$1" 3600) && [ -n "$u" ] && curl -sf -m 60 --retry 3 "$u"; }   # печатает небольшой файл
so_sklada() {  # скачивает из хранилища то, чего ещё нет на компьютере, с докачкой
  local k f n t u i spisok rc=0; spisok=$(iz_sklada spisok) || return 1
  while read -r k f n t; do
    [[ "$f" =~ ^rezultat_[A-Za-z0-9_]+[.]tar[.]gz$ && "$n" =~ ^[0-9]+$ && "$t" =~ ^[0-9]+$ ]] || continue
    if [[ "$k" = prodolzhenie* ]]; then [ "$(stat -c '%s %Y' "$ARH/$f" 2>/dev/null || true)" != "$n $t" ] || continue   # у этого файла имя всегда одно
    else [ "$(stat -c %s "$ARH/$f" 2>/dev/null || echo 0)" != "$n" ] || continue; fi
    echo "$f, $((n / 1048576 + 1)) МБ"
    for i in 1 2 3 4 5 6; do
      u=$(ssylka GET "$k" 3600) && curl -f -C - --connect-timeout 20 --progress-bar -o "$ARH/$f.chast" "$u" </dev/null || true
      [ "$(stat -c %s "$ARH/$f.chast" 2>/dev/null || echo 0)" != "$n" ] || break
      [ "$i" != 6 ] || { rm -f "$ARH/$f.chast"; echo "$f не скачался, повторите команду позже"; rc=2; continue 2; }
      [ "$(stat -c %s "$ARH/$f.chast" 2>/dev/null || echo 0)" -lt "$n" ] || rm -f "$ARH/$f.chast"   # остаток от другого файла
      sleep "${PAUZA:-5}"
    done
    touch -d "@$t" "$ARH/$f.chast"; mv "$ARH/$f.chast" "$ARH/$f"
  done <<<"$spisok"
  return "$rc"
}

repozitoriy() {  # откуда сервер возьмёт комплект с движениями
  local u; u=$(git -C "$KIT" remote get-url origin 2>/dev/null | sed -E 's#^git@github\.com:#https://github.com/#; s#//[^/@]*@#//#') || u=""
  case "$u" in https://github.com/*) echo "$u" ;; *) echo "https://github.com/Wexito11/teatr-robotov" ;; esac
}

v_metadannye() {  # v_metadannye <команда>: сервер выполнит её при следующем включении и отдаст результаты; номер задания в ZID
  local cmd="$1" w u id
  w=$(mktemp -d); id=$(date +%s); mkdir -p "$w/z/x2" "$w/z/blink"
  cp "$KIT/oblako.sh" "$w/z/"; cp "$KIT"/x2/*.py "$w/z/x2/"; cp "$KIT"/blink/*.py "$w/z/blink/"
  printf 'ID=%s\nTAINA=%s\nREPO=%q\nCMD=%q\n' "$id" "$(taina)" "$(repozitoriy)" "$cmd" >"$w/z/zadanie.env"
  if [ -n "${BUCKET:-}" ]; then
    echo "Готовлю ссылки в хранилище"
    iz_sklada spisok >/dev/null || echo "SBROS=1" >>"$w/z/zadanie.env"   # хранилище новое: сервер отправит всё заново
    (umask 077; ssylki_dlya_servera >"$w/z/sklad") || { rm -f "$w/z/sklad"; BUCKET=""; echo "Хранилище не дало ссылок, причина выше. Результаты можно будет забрать только прямо с сервера"; }
  fi
  cat >"$w/z/ustanovka.sh" <<'SH'
#!/bin/bash
# запускается при каждом включении сервера от имени root
. /opt/teatr/zadanie.env
mkdir -p "/opt/teatr/web/$TAINA"; : >/opt/teatr/web/index.html
cat >/etc/systemd/system/teatr-web.service <<U
[Unit]
After=network-online.target
Wants=network-online.target
[Service]
User=yc-user
AmbientCapabilities=CAP_NET_BIND_SERVICE
ExecStart=/usr/bin/python3 -m http.server 80 --directory /opt/teatr/web
Restart=always
RestartSec=5
U
cat >/etc/systemd/system/teatr-uchit.service <<U
[Unit]
After=network-online.target
Wants=network-online.target
[Service]
ExecStart=/bin/bash /opt/teatr/uchit.sh
U
systemctl daemon-reload
systemctl start --no-block teatr-web.service teatr-uchit.service
SH
  cat >"$w/z/uchit.sh" <<'SH'
#!/bin/bash
. /opt/teatr/zadanie.env
D="${D:-/home/yc-user}"; K="$D/teatr_git"; R="$D/teatr_robotov"
V="/opt/teatr/web/$TAINA"; J="$V/zhurnal.txt"; EKR="${EKR:-/dev/ttyS0}"
na_ekran() { sed -u -E 's/^/TEATR /' >>"$EKR" 2>/dev/null || cat >/dev/null; }
ot_yc() { runuser -u yc-user -- env HOME="$D" USER=yc-user PYTHONUNBUFFERED=1 KUDA="$R" ZHURNAL="$J" ZID="$ID" "$@"; }
echo "$ID zadanie prinyato" | na_ekran
[ ! -e "/opt/teatr/gotovo_$ID" ] || { echo "$ID uzhe vypolneno" | na_ekran; exit 0; }
[ -e "$J.$ID" ] || { printf '\xef\xbb\xbf' >"$J"; : >"$J.$ID"; }   # отметка UTF-8, чтобы браузер показал русские буквы
mkdir -p "$R"; chown yc-user: "$R"
if [ -s /opt/teatr/sklad ]; then
  [ -z "${SBROS:-}" ] || rm -f "$D/.teatr_sklad_bylo"
  cp /opt/teatr/sklad "$D/.teatr_sklad"; chown yc-user: "$D/.teatr_sklad"; chmod 600 "$D/.teatr_sklad"
  u=$(sed -n 's/^zhurnal //p' /opt/teatr/sklad)
  while sleep 120; do tail -c 400000 "$J" >/opt/teatr/zh; curl -s -m 60 -o /dev/null -T /opt/teatr/zh "$u"; done &   # хранилище не принимает файл без длины, поэтому через копию
  zhurnal=$!
fi
if [ "$CMD" != : ]; then   # свежий комплект с движениями из GitHub, поверх него — скрипты с компьютера
  command -v git >/dev/null || apt-get -o DPkg::Lock::Timeout=600 install -y -qq git >>"$J" 2>&1
  for n in 1 2 3 4 5; do
    if [ -d "$K/.git" ]; then ot_yc git -C "$K" fetch -q --depth 1 origin HEAD && ot_yc git -C "$K" reset -q --hard FETCH_HEAD && break
    else rm -rf "$K"; ot_yc git clone -q --depth 1 "$REPO" "$K" && break; fi
    sleep 10
  done >>"$J" 2>&1
fi
[ -d "$K/motions" ] || K="$R"
mkdir -p "$K/x2" "$K/blink"
cp /opt/teatr/oblako.sh "$K/"; cp /opt/teatr/x2/*.py "$K/x2/"; cp /opt/teatr/blink/*.py "$K/blink/"; chown -R yc-user: "$K/oblako.sh" "$K/x2" "$K/blink"
[ "$CMD" = : ] || ot_yc bash "$K/oblako.sh" otpravit 2>&1 | tee -a "$J" | na_ekran   # прошлые результаты можно забрать, не дожидаясь конца обучения
if [ "$CMD" = : ] || [ -d "$K/motions" ]; then
  ot_yc bash -c "cd '$K' && $CMD" 2>&1 </dev/null | tee -a "$J" \
    | grep --line-buffered -aE '^(== |it +[0-9]|СТОП|ВНИМАНИЕ|Готово)|return|rror' | na_ekran
else echo "СТОП: комплект с движениями не скачался из $REPO" | tee -a "$J" | na_ekran; fi
for f in "$R"/rezultat_*; do [ -f "$f" ] && ln -f "$f" "$V/" && chmod a+r "$f"; done
[ -z "${zhurnal:-}" ] || kill "$zhurnal"
ot_yc bash "$K/oblako.sh" otpravit 2>&1 | tee -a "$J" | na_ekran
rm -f "$J.$ID"; : >"/opt/teatr/gotovo_$ID"
echo "$ID konec" | na_ekran
SH
  u="$w/user-data"; { printf '#cloud-boothook\n#!/bin/sh\nmkdir -p /opt/teatr\nbase64 -d >/opt/teatr/zadanie.tgz <<KONEC\n'; tar -czf - -C "$w/z" . | base64; printf 'KONEC\ntar -xzf /opt/teatr/zadanie.tgz -C /opt/teatr\nbash /opt/teatr/ustanovka.sh\n'; } >"$u"
  [ "$(wc -c <"$u")" -lt 200000 ] || die "задание слишком большое для метаданных"
  yc compute instance add-metadata "$NAME" --metadata-from-file "user-data=$u" >/dev/null; rm -rf "$w"
  ZID="$id"
}
prinyal() {  # ждёт, пока на экране сервера появится отметка о задании
  local n; for n in $(seq 30); do ! ekran | grep "TEATR $ZID zadanie prinyato" >/dev/null || return 0; sleep "${PAUZA:-10}"; done; return 1
}

pusk() {
  [ $# -gt 0 ] || die "что учить: bash yandex.sh pusk x2, pusk ochered x2:4 vse:1 t800 или pusk odno talk"
  proverit_zadanie "$@"; vhod; est || die "сервера $NAME нет. Создать: bash yandex.sh poisk"
  echo "Сервер перезагрузится и начнёт учиться сам. Если на нём уже идёт обучение, оно прервётся."
  da "Запустить?" || return 0
  sklad sozdat || echo "Без хранилища результаты придётся забирать прямо с сервера."
  say "Передаю задание серверу"; v_metadannye "$ZADANIE bash oblako.sh $*"
  est; if [ "$(pole status <<<"$J")" = RUNNING ]; then yc compute instance restart "$NAME" >/dev/null; est; else vklyuchit; fi
  IP=$(pole ip <<<"$J"); echo "Жду, пока сервер включится и примет задание, до 5 минут"
  if prinyal; then
    say "Сервер принял задание и работает сам. Ноутбук можно выключить"
    echo "Ход обучения: bash yandex.sh hod"
    echo "Журнал и результаты в браузере: http://$IP/$(taina)/"
    echo "Ссылку никому не давайте. После выключения и включения сервера адрес может измениться."
    napomnit; return
  fi
  echo "Последние строки с экрана сервера:"; ekran | tail -15
  die "сервер не подтвердил, что взял задание. Пришлите эти строки"
}

hod() {
  vhod; est || die "сервера $NAME нет"
  local st; st=$(pole status <<<"$J"); echo "Состояние сервера: $st"
  if sklad && iz_sklada zhurnal >/tmp/teatr_zhurnal.$$ 2>/dev/null; then
    say "Журнал, обновляется каждые две минуты"
    tr '\r' '\n' </tmp/teatr_zhurnal.$$ | sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g' | grep -aE '^(== |it +[0-9]|СТОП|ВНИМАНИЕ)|точность|rror' | tail -20 || true
  else ekran | grep -a "TEATR " | sed 's/^.*TEATR //' | tail -25 || true; fi
  rm -f /tmp/teatr_zhurnal.$$
  if [ "$st" = RUNNING ]; then echo; echo "Журнал и результаты: http://$(pole ip <<<"$J")/$(taina)/"; fi
}

po_ssylke() {  # скачивает результаты по HTTP; 1, если сервер так не отвечает
  [ -s "$WEBF" ] || return 1
  local u l f n; u="http://$IP/$(taina)/"
  for n in 1 2 3 4 5 6; do l=$(curl -sfm 15 "$u") && break; [ "$n" = 6 ] && return 1; sleep "${PAUZA:-10}"; done
  for f in $(grep -oE 'href="rezultat_[A-Za-z0-9_.]+"' <<<"$l" | cut -d'"' -f2) zhurnal.txt; do
    if [ "$f" = zhurnal.txt ]; then ! grep -q rezultat_zhurnal <<<"$l" || continue; curl -sf -o "$ARH/rezultat_zhurnal.txt" "$u$f" || true; continue; fi
    n=$(curl -sfI "$u$f" | tr -d '\r' | awk 'tolower($1)=="content-length:"{print $2}')
    [ "$(stat -c %s "$ARH/$f" 2>/dev/null || echo 0)" != "$n" ] || continue
    echo "$f"; rm -f "$ARH/$f"; curl -f --retry 10 --retry-all-errors --progress-bar -o "$ARH/$f" "$u$f" || return 1
  done
}

itogi() {  # коротко, что внутри скачанных архивов: имена архивов по одному в строке на входе
  python3 -c '
import json, re, sys, tarfile
for a in sys.stdin.read().split():
    try:
        with tarfile.open(sys.argv[1] + "/" + a) as t:
            f = next((m for m in t if m.name.lstrip("./") == "proverka.txt"), None)
            s = t.extractfile(f).read().decode("utf-8", "replace") if f else ""
        r = re.search(r"\{\s*.norm_return.*?\n\}", s, re.S)
        if r:
            r = json.loads(r[0]); n = r["failed"]; o = r["norm_return"] * 100; kto = ": " + ", ".join(n) if n else ""
            print(f"  {a}: точность {o:.0f} из 100, не удержал движений {len(n)}{kto}")
        elif s: print(f"  {a}: " + "; ".join(s.splitlines()[:2]))
        else: print(f"  {a}")
    except (OSError, EOFError, ValueError, KeyError, tarfile.TarError): print(f"  {a}: файл повреждён, удалите его и повторите zabrat")
' "$ARH"
}
arhivy() { (cd "$ARH" && stat -c '%n %s %Y' rezultat_*.tar.gz 2>/dev/null | sort) || true; }
cherez_sklad() {  # просит сервер при включении отправить результаты в хранилище и ждёт их
  local n; v_metadannye ":"; [ -n "${BUCKET:-}" ] || return 1
  if [ "$(pole status <<<"$J")" = RUNNING ]; then yc compute instance restart "$NAME" >/dev/null; est; else vklyuchit; fi
  echo "Жду, пока сервер включится и отправит результаты, обычно 3–5 минут"
  for n in $(seq 60); do
    ! iz_sklada spisok 2>/dev/null | grep -q "^zadanie $ZID " || { so_sklada; return; }
    sleep "${PAUZA:-15}"
  done
  echo "Сервер за 15 минут ничего не отправил. Последние строки с его экрана:"; ekran | tail -8; return 1
}
s_servera() {  # прямое подключение: по ссылке или одним SSH на всё, с докачкой, потому что некоторые сети обрывают второе подключение
  local n rc=0 e; IP=$(pole ip <<<"$J"); [ -n "$IP" ] || die "у сервера нет публичного адреса"
  ! po_ssylke || return 0
  command -v rsync >/dev/null || die "нет программы rsync. Установка: sudo apt install -y rsync"
  e=$(mktemp)
  for n in $(seq 15); do
    rc=0; rsync -tP --timeout=60 -e "ssh $(printf '%q ' "${SSH[@]}")" "yc-user@$IP:$RD/rezultat_*" "$ARH/" 2> >(tee "$e" >&2) || rc=$?
    sleep 0.2
    [ "$rc" != 0 ] || break
    if grep -q "No such file" "$e"; then rc=0; break; fi
    if grep -q "command not found" "$e"; then na "sudo apt-get install -y -qq rsync" </dev/null || true; continue; fi
    zakryt_ssh
    [ "$n" = 15 ] || { echo "Связь прервалась, продолжу через минуту. Ничего не нажимайте."; sleep "${PAUZA:-60}"; }
  done
  rm -f "$e"; [ "$rc" = 0 ] || die "скачать не получилось, но файлы на сервере целы. Попробуйте другую сеть, например интернет с телефона, и повторите"
}
pishetsya() { [ -d "$1" ] && : 2>/dev/null >"$1/.proba_zapisi" && rm -f "$1/.proba_zapisi"; }
arh() {  # находит папку для архивов, выбранную командой papka
  local p; p=$(cat "$PAPKAF" 2>/dev/null || true); [ -n "$p" ] || return 0
  [ -d "$p" ] || die "папка $p не найдена. Скорее всего, диск не подключён: откройте его один раз в «Файлах» и повторите. Хранить архивы снова рядом со скриптом: bash yandex.sh papka \"$KIT\""
  pishetsya "$p" || die "в папку $p нельзя писать. Если это диск Windows, загрузите Windows, отключите «Быстрый запуск», выключите компьютер полностью и повторите"
  ARH="$p"; ln -sfn "$ARH" "$KIT/rezultaty"
}
papka() {  # papka <папка>: переносит туда архивы и дальше скачивает туда же. Без папки показывает, где архивы сейчас
  local p="${1:-}" d f n=0
  if [ -n "$p" ]; then
    mkdir -p "$p" 2>/dev/null || die "не получилось создать папку $p. Проверьте, что диск подключён: откройте его в «Файлах»"
    p="$(cd "$p" && pwd)"; pishetsya "$p" || die "в папку $p нельзя писать. Если это диск Windows, загрузите Windows, отключите «Быстрый запуск», выключите компьютер полностью и повторите"
    f=$(cat "$PAPKAF" 2>/dev/null || true); if [ -n "$f" ] && [ -d "$f" ]; then ARH="$f"; fi
    for d in "$KIT" "$ARH"; do
      [ "$d" != "$p" ] || continue
      for f in "$d"/rezultat_*.tar.gz "$d"/rezultat_zhurnal.txt; do
        [ -f "$f" ] || continue
        if [ -e "$p/${f##*/}" ]; then
          if cmp -s "$f" "$p/${f##*/}"; then rm -f "$f"; else echo "${f##*/} там уже есть и отличается, оставляю оба"; fi
          continue
        fi
        echo "Переношу ${f##*/}"
        if cp --preserve=timestamps "$f" "$p/${f##*/}.chast" && cmp -s "$f" "$p/${f##*/}.chast"; then mv "$p/${f##*/}.chast" "$p/${f##*/}"; rm -f "$f"; n=$((n + 1))
        else rm -f "$p/${f##*/}.chast"; die "${f##*/} не перенёсся, он остался в $d. Проверьте свободное место"; fi
      done
    done
    ARH="$p"; if [ "$p" = "$KIT" ]; then rm -f "$PAPKAF" "$KIT/rezultaty"; else echo "$p" >"$PAPKAF"; ln -sfn "$p" "$KIT/rezultaty"; fi
    echo "Перенесено архивов: $n"
  else arh; fi
  echo "Архивы лежат в $ARH, свободно там $(df -h --output=avail "$ARH" | tail -1 | tr -d ' ')"
}
zabrat() {  # сначала хранилище, потом сам сервер
  local bylo novye st; arh; vhod; bylo=$(arhivy); sklad sozdat || true
  [ -z "${BUCKET:-}" ] || so_sklada || true
  if [ "$bylo" = "$(arhivy)" ]; then
    est || die "сервера $NAME нет, а в хранилище ничего нового"
    while [ "$(pole status <<<"$J")" = STOPPING ]; do echo "Сервер выключается, жду"; sleep "${PAUZA:-10}"; est; done
    st=$(pole status <<<"$J")
    if [ -z "${BUCKET:-}" ]; then
      if [ "$st" = STOPPED ]; then v_metadannye ":"; vklyuchit; echo "Жду, пока сервер включится, до 5 минут"; prinyal || echo "Сервер пока молчит, всё равно пробую"; sleep "${PAUZA:-5}"; fi
      s_servera
    elif [ "$st" = STOPPED ]; then
      if da "В хранилище нового нет. Включить сервер, чтобы он отправил туда свои результаты?"; then cherez_sklad || s_servera; fi
    else
      echo "Сервер включён, но в хранилище нового нет."
      if da "Перезагрузить сервер, чтобы он отправил туда свои результаты? Если на нём идёт обучение, оно прервётся"; then cherez_sklad || s_servera
      elif da "Тогда попробовать скачать прямо с сервера? Обучению это не мешает"; then s_servera; fi
    fi
  fi
  novye=$(comm -13 <(echo "$bylo") <(arhivy) | cut -d' ' -f1)
  if [ -n "$novye" ]; then say "Скачано в $ARH"; itogi <<<"$novye"
  else
    echo "Новых результатов пока нет."
    if novye=$(cd "$ARH" && ls -t rezultat_*_[0-9]*.tar.gz 2>/dev/null | head -3) && [ -n "$novye" ]; then say "Последние из скачанных раньше, в $ARH"; itogi <<<"$novye"; fi
    if [ -f "$ARH/rezultat_zhurnal.txt" ]; then say "Последние строки журнала обучения"; tail -c 6000 "$ARH/rezultat_zhurnal.txt" | sed 's/\x1b\[[0-9;?]*[a-zA-Z]//g; s/\x1b[()][A-Z0-9]//g' | tr '\r' '\n' | grep -v '^[[:space:]]*$' | tail -12; fi
  fi
  if [ -n "$VKLYUCHIL" ]; then
    if da "Сервер включался только для скачивания. Выключить его снова?" да; then yc compute instance stop "$NAME" >/dev/null; echo "Сервер выключен, платится только диск. Удалить совсем: bash yandex.sh udalit"; return; fi
  fi
  est && [ "$(pole status <<<"$J")" != RUNNING ] && { echo "Сервер выключен, платится только диск."; return; }
  say "СЕРВЕР ВКЛЮЧЁН И ОПЛАЧИВАЕТСЯ. Выключить: bash yandex.sh stop"
  napomnit
}

stop() { vhod; est || die "сервера $NAME нет"; yc compute instance stop "$NAME" >/dev/null; echo "Сервер остановлен. Диск продолжает оплачиваться, полностью бесплатно только после удаления."; }

udalit() {
  vhod; est || { echo "Сервера $NAME нет, удалять нечего."; return; }
  echo "Вместе с сервером $NAME удалится его диск и всё, что вы не скачали командой zabrat."
  da "Удалить безвозвратно?" || return 0
  IP=$(pole ip <<<"$J") || IP=""; [ -z "$IP" ] || zakryt_ssh
  yc compute instance delete "$NAME" >/dev/null
  rm -f "$HOME/.ssh/teatr_yandex_hosts"
  if sklad && da "Удалить и хранилище $BUCKET с копиями результатов?"; then
    yc storage s3 rm "s3://$BUCKET/" --recursive >/dev/null 2>&1 || true
    yc storage bucket delete "$BUCKET" >/dev/null && echo "Хранилище удалено."
  fi
  echo "Сервер удалён. Оставшиеся диски в каталоге (должно быть пусто, если других машин нет):"
  yc compute disk list
}

case "${1:-}" in
  proverka|kvoty|poisk|sozdat|vojti|zabrat|stop|udalit) "$1" ;;
  nastroit) vhod; nastroit ;;
  uchit) shift; uchit "$@" ;;
  pusk) shift; pusk "$@" ;;
  hod) hod ;;
  papka) papka "${2:-}" ;;
  *) usage ;;
esac
