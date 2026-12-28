#!/usr/bin/env python3
"""Режиссёр роботов: два спектакля, «Теремок» и «Щелкунчик». Состав, метки, реплики, сигналы.

Программа только планирует и моделирует: команды роботам НЕ отправляются.

  python3 director.py                          # «Теремок», интерактивное меню
  python3 director.py --play nut               # «Щелкунчик»
  python3 director.py --cast r1,x2_1,t800      # сразу задать состав (3–6)
  python3 director.py --gumanoidy g1_1,x2_1,t800,bumi --sobaki go2_1   # то же, отдельно
  python3 director.py --cast ... --absent x2_1 # робот выбыл: что изменится?
  python3 director.py --cast ... --run --speed 20   # прогон по часам без роботов
  python3 director.py --selftest               # проверить все возможные составы

Рядом должны лежать teremok.json и shchelkunchik.json: расписания и маршруты.
"""
import argparse
import itertools
import json
import math
import os
import sys
import time

import lico

# ---------------------------------------------------------------- РОБОТЫ
# Последнее число: радиус свободной зоны вокруг робота, м (руки в стороны + запас).
# Это исходные оценки: измерьте на реальных роботах и поправьте.
ROBOTS = {
    "g1_1":    ("Unitree G1 №1",   "g1",      0.7),
    "g1_2":    ("Unitree G1 №2",   "g1",      0.7),
    "h2":      ("Unitree H2",       "h2",      1.0),
    "x2_1":    ("AgiBot X2 №1",    "x2",      0.7),
    "x2_2":    ("AgiBot X2 №2",    "x2",      0.7),
    "r1":      ("Unitree R1",       "r1",      0.7),
    "t800":    ("EngineAI T800",    "t800",    1.1),
    "bumi":    ("Noetix Bumi",      "bumi",    0.6),
    "booster": ("Booster",          "booster", 0.7),
    "go2_1":   ("Unitree Go2 №1",  "go2",     0.6),
    "go2_2":   ("Unitree Go2 №2",  "go2",     0.6),
    "go2_3":   ("Unitree Go2 №3",  "go2",     0.6),
}
DOG = {"go2"}

# ---------------------------------------------------------------- РОЛИ
# Баллы по моделям: чем больше, тем лучше подходит. Если модели нет, роль ей недоступна.
ROLES = {
    "Щелкунчик":       {"g1": 11, "r1": 10, "booster": 9, "x2": 8, "h2": 4, "bumi": 3, "t800": 1},
    "Маша":            {"bumi": 10, "x2": 9, "booster": 7, "r1": 6, "g1": 5, "h2": 3, "t800": 1},
    "Мышиный король":  {"t800": 10, "go2": 8, "h2": 7, "g1": 3, "booster": 3, "x2": 2, "r1": 2, "bumi": 1},
    "Дроссельмейер":   {"h2": 10, "t800": 6, "g1": 5, "x2": 5, "r1": 3, "booster": 3, "bumi": 2},
    "Мышь":            {"go2": 10},
    "Солдатик":        {"g1": 8, "x2": 7, "booster": 7, "r1": 6, "bumi": 6, "h2": 5, "t800": 4},
}
CORE = ["Щелкунчик", "Маша", "Мышиный король"]

# ---------------------------------------------------------------- СЦЕНА
# x: влево (-) / вправо (+) из зала; y: 0 = край сцены, + = вглубь.
# yaw в градусах: -90 = лицом к залу.
STAGE_W, STAGE_D = 10.0, 7.0
MAX_ROBOTS = 6      # гуманоиды и собаки вместе: больше на 10 × 7 м не помещается

# код движения: описание
MOVES = {
    'cape_bow': 'кланяется, взмахнув плащом',
    'magic': 'оживляет игрушки',
    'wake_up': 'включается',
    'present_gift': 'представляет подарок',
    'toy_march': 'марширует, как игрушка',
    'joy_jump': 'прыгает от радости',
    'clap': 'хлопает в ладоши',
    'cheer': 'подбадривает, машет кулаками',
    'victory': 'празднует победу',
    'super_jump': 'высоко прыгает, поджав ноги',
    'star_jump': 'прыгает звёздочкой',
    'jump_turn': 'прыгает с разворотом',
    'side_jumps': 'прыгает из стороны в сторону',
    'high_kick': 'бьёт ногой по воздуху',
    'squat_dance': 'танцует вприсядку',
    'peek_left': 'выглядывает влево',
    'peek_right': 'выглядывает вправо',
    'wave_kids': 'машет детям',
    'pose_star': 'красуется: рука вверх',
    'proud': 'гордо стоит, рука на поясе',
    'nervous': 'волнуется, переминается',
    'walk_tiny': 'быстро семенит',
    'walk_proud': 'гордо шагает',
    'walk_nervous': 'идёт, озираясь',
    'trot': 'бежит вприпрыжку',
    'flee': 'убегает, подняв руки',
    'freeze': 'замирает',
    'scold': 'грозит пальцем',
    'dance_oops': 'поворачивается не туда',
    'alone': 'стоит один, опустив голову',
    'shy_big': 'смущённо мнётся',
    'carry': 'несёт бревно',
    'dance_step': 'танцует: шаг в сторону и хлопок',
    'dance_robot': 'танцует: «робот» руками',
    'dance_wave': 'танцует: волна',
    'dance_spin': 'танцует: полный поворот',
    'dance_fairy': 'танцует: фея Драже',
    'look_around': 'осматривается',
    'scared': 'пугается',
    'menacing_entry': 'грозно выходит',
    'laugh': 'хохочет',
    'chest_beat': 'бьёт себя в грудь',
    'sneak': 'крадётся',
    'hind_legs': 'встаёт на задние лапы',
    'sabre_up': 'поднимает саблю',
    'on_guard': 'стоит на страже',
    'fencing': 'фехтует без касания',
    'air_punches': 'бьёт по воздуху',
    'low_battery': 'теряет заряд',
    'jump_back': 'отпрыгивает назад',
    'throw_slipper': 'делает жест броска (туфелька летит на экране)',
    'fall_defeated': 'падает побеждённым',
    'bow': 'кланяется',
    'offer_hand': 'протягивает руку',
    'waltz': 'танцует вальс',
    'conduct': 'дирижирует',
    'shy': 'робко подходит',
    'trepak_arms': 'танцует трепак: руки скрещены',
    'trepak_kicks': 'танцует трепак: выбросы ног',
    'final_pose': 'замирает, подняв руки',
    'fist_up': 'поднимает кулак',
    'final_bow': 'кланяется зрителям',
    'talk': 'говорит',
    'knock': 'стучит в дверь',
    'build': 'строит: поднимает и кладёт бревно',
    'climb': 'лезет на крышу',
    'sorry': 'опускает голову и просит прощения',
    'listen': 'слушает ответ зала',
    'stomp': 'идёт тяжёлым шагом',
    'horovod': 'идёт в хороводе',
    'powered_off': 'выключен, ждёт',
    'idle': 'стоит и слушает',
}

# ---------------------------------------------------------------- «ТЕРЕМОК»
TER_ROLES = {
    "Мышка":   {"bumi": 10, "x2": 8, "r1": 6, "booster": 6, "g1": 5, "go2": 6, "h2": 1, "t800": 1},
    "Лягушка": {"g1": 10, "r1": 9, "booster": 9, "x2": 7, "bumi": 4, "go2": 3, "h2": 3, "t800": 1},
    "Зайчик":  {"x2": 9, "g1": 8, "booster": 8, "r1": 8, "bumi": 7, "h2": 3, "t800": 1},
    "Лисичка": {"go2": 9, "r1": 6, "g1": 5, "x2": 5, "booster": 4, "bumi": 4, "h2": 3, "t800": 1},
    "Волчок":  {"go2": 10, "h2": 5, "g1": 5, "t800": 4, "x2": 3, "r1": 3, "booster": 3, "bumi": 2},
    "Медведь": {"t800": 10, "h2": 9, "g1": 4, "x2": 4, "booster": 3, "r1": 3, "bumi": 1},
}
TER_CORE = {"Мышка", "Лягушка", "Медведь"}


# порядок ролей в названиях расписаний; Солдатиков и Мышей бывает несколько
NUT_ORDER = ["Щелкунчик", "Маша", "Мышиный король", "Дроссельмейер", "Солдатик", "Солдатик 2", "Солдатик 3", "Мышь", "Мышь 2", "Мышь 3"]
FILES = {"teremok": ("teremok.json", list(TER_ROLES)), "nut": ("shchelkunchik.json", NUT_ORDER)}


def load_plans(play):
    name = FILES[play][0]
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name), encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        sys.exit(f"Не найден {name}. Положите его в ту же папку, что и director.py.")


def ter_assign(cast):
    """Каждая роль достаётся одному роботу; Мышка, Лягушка и Медведь нужны всегда."""
    check_cast(cast, "Лягушка и Медведь")
    names = list(TER_ROLES)
    best = {0: (0, ())}                           # занятые роли: (баллы, кто кого играет)
    for c in cast:
        step = {}
        for taken, (score, who) in best.items():
            for i, role in enumerate(names):
                pts = TER_ROLES[role].get(ROBOTS[c][1])
                if pts is None or taken >> i & 1:
                    continue
                key, total = taken | 1 << i, score + pts * (3 if role in TER_CORE else 1)
                if key not in step or total > step[key][0]:
                    step[key] = (total, who + (role,))
        best = step
    ok = [v for v in best.values() if TER_CORE <= set(v[1])]
    if not ok:
        raise ValueError("С этими роботами роли распределить нельзя.")
    return dict(zip(cast, max(ok, key=lambda v: v[0])[1]))


def pick_plan(play, roles, plans):
    return plans["+".join(r for r in FILES[play][1] if r in roles.values())]


def path_at(path, t):
    """Где робот должен быть в секунду t: x, y, поворот."""
    for a, b in zip(path, path[1:]):
        if t <= b[0]:
            k = (t - a[0]) / (b[0] - a[0]) if b[0] > a[0] else 1
            turn = (b[3] - a[3] + 540) % 360 - 180
            return a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + turn * k
    return tuple(path[-1][1:])


# Кулисы: за шторой и в проходе роботы прижимают руки, поэтому им хватает 65% свободного радиуса
KULISY_X, KULISY_Y, KULISY_K, KULISY_KRAY = 2.7, 4.4, 0.65, 6.7


def check_plan(roles, plan, step=0.5, dopusk=0.04):
    """Расстояния на всём спектакле. dopusk — округление пути в файле расписания."""
    bad, t = [], 0.0
    track = {rid: iter_path(plan["path"][role]) for rid, role in roles.items()}
    while t <= plan["duration"]:
        here = {rid: track[rid](t) for rid in roles}
        wing = {rid: abs(p[0]) > KULISY_X and p[1] > KULISY_Y for rid, p in here.items()}
        for a, b in itertools.combinations(here, 2):
            need = (ROBOTS[a][2] + ROBOTS[b][2]) * (KULISY_K if wing[a] or wing[b] else 1)
            d = math.dist(here[a][:2], here[b][:2])
            if d < need - dopusk:
                bad.append(f"{t:.1f} с: {a} и {b}: {d:.2f} м, нужно {need:.2f} м")
        for rid, (x, y, _) in here.items():
            r, edge = (ROBOTS[rid][2] * KULISY_K, KULISY_KRAY) if wing[rid] else (ROBOTS[rid][2], STAGE_W / 2)
            if abs(x) + r > edge + dopusk or y - r < -dopusk or y + r > STAGE_D + 2 * dopusk:
                bad.append(f"{t:.1f} с: {rid}: выходит за край сцены")
        t += step
    return bad


def iter_path(path):
    """То же, что path_at, но быстрее: время в запросах только растёт."""
    i = 0

    def at(t):
        nonlocal i
        while i < len(path) - 2 and path[i + 1][0] < t:
            i += 1
        return path_at(path[i:i + 2], t) if len(path) > 1 else tuple(path[0][1:])
    return at


def show_plan(roles, plan):
    who = {role: rid for rid, role in roles.items()}
    print("\nРОЛИ И СТАРТОВЫЕ МЕТКИ (x: влево-/вправо+, y: от края сцены)")
    for rid, role in roles.items():
        x, y, yaw = plan["path"][role][0][1:]
        print(f"  {ROBOTS[rid][0]:<18}{role:<16} x={x:+.1f}  y={y:.1f}  поворот={yaw:.0f}°")
    print("\nСИГНАЛЫ")
    scenes = list(plan["scenes"])
    for t, kind, a, b in plan["events"]:
        while scenes and scenes[0]["t"] <= t:
            print(f"  -- {scenes.pop(0)['name']}")
        print("    " + event_line(t, kind, a, b, who))
    d = round(plan["duration"])
    print(f"\nДлительность без пауз: {d // 60}:{d % 60:02d}. На слове ПАУЗА ведущий ждёт ответ детей.")
    print("\nКАКИЕ ДВИЖЕНИЯ НУЖНО ОБУЧИТЬ, ПО МОДЕЛЯМ")
    for model, ms in motions_needed(roles, plan).items():
        print(f"  {model}: {len(ms)}")
        for m in ms:
            print(f"    {m:<16}{MOVES[m]}")


def event_line(t, kind, a, b, who):
    clock = f"{int(t) // 60:02d}:{t % 60:04.1f}  "
    if kind == "say":
        return clock + f"{a} ({who.get(a, 'колонки' if a != 'Все' else 'все')}): «{b}»"
    if kind == "hold":
        return clock + f"ПАУЗА. {b}"
    if kind == "screen":
        return clock + f"экран: {b}"
    return clock + f"{who[a]}: {MOVES[b]} [{b}]" + litso(who[a], b)


def litso(rid, dvizhenie):
    """У AgiBot X2 на лице экран: какую эмоцию показать вместе с движением."""
    return f" | лицо: {lico.EMOCII[lico.dlya(dvizhenie)][1]}" if ROBOTS[rid][1] == "x2" else ""


def motions_needed(roles, plan):
    need = {}
    for rid, role in roles.items():
        need.setdefault(ROBOTS[rid][1], set()).update(
            e[3] for e in plan["events"] if e[1] == "move" and e[2] == role and e[3] not in ("idle", "powered_off"))
    return {k: sorted(v) for k, v in need.items()}


def check_cast(cast, roles):
    if not 3 <= len(cast) <= MAX_ROBOTS:
        raise ValueError(f"В составе должно быть от 3 до {MAX_ROBOTS} роботов.")
    if len(set(cast)) != len(cast):
        raise ValueError("Один из роботов указан дважды.")
    unknown = [c for c in cast if c not in ROBOTS]
    if unknown:
        raise ValueError("Неизвестный робот: " + ", ".join(unknown))
    if sum(ROBOTS[c][1] not in DOG for c in cast) < 2:
        raise ValueError(f"Нужны хотя бы 2 гуманоида ({roles}).")


def assign(cast):
    """Главные роли подбираются перебором. Из остальных собаки играют Мышей,
    гуманоиды Солдатиков, и один из них может стать Дроссельмейером."""
    check_cast(cast, "Маша и Щелкунчик")
    best = None
    for core in itertools.permutations(cast, 3):
        pts = [ROLES[r].get(ROBOTS[c][1]) for r, c in zip(CORE, core)]
        if None in pts:
            continue
        total, roles, master, gain = 3 * sum(pts), {}, None, 0      # главные роли важнее
        for c in (c for c in cast if c not in core):
            model = ROBOTS[c][1]
            roles[c] = "Мышь" if model in DOG else "Солдатик"
            total += ROLES[roles[c]][model]
            if model not in DOG:
                g = ROLES["Дроссельмейер"][model] - ROLES["Солдатик"][model]
                if g > gain or g == gain and master is None:
                    master, gain = c, g
        if master:
            roles[master] = "Дроссельмейер"
            total += gain
        if best is None or total > best[0]:
            best = (total, dict(zip(core, CORE)) | roles)
    if best is None:
        raise ValueError("С этими роботами роли распределить нельзя.")
    roles, count = best[1], {}
    for rid in cast:                              # второй Солдатик, вторая Мышь — отдельные роли со своим путём
        if roles[rid] in ("Солдатик", "Мышь"):
            n = count[roles[rid]] = count.get(roles[rid], 0) + 1
            if n > 1:
                roles[rid] += f" {n}"
    return roles


def ask(title, ids, need):
    print(title)
    for i, rid in enumerate(ids, 1):
        print(f"{i:>3}. {ROBOTS[rid][0]}")
    raw = input("Номера через запятую" + (": " if need else ", или просто Enter: ")).strip()
    try:
        nums = [int(n) for n in raw.split(",")] if raw else []
    except ValueError:
        raise ValueError("Введите только номера через запятую.")
    if any(not 1 <= n <= len(ids) for n in nums):
        raise ValueError(f"Номера — от 1 до {len(ids)}.")
    return [ids[n - 1] for n in nums]


def menu():
    print(f"Всего от 3 до {MAX_ROBOTS} роботов, гуманоидов не меньше двух.")
    humans = ask("ГУМАНОИДЫ", [r for r in ROBOTS if ROBOTS[r][1] not in DOG], True)
    return humans + ask("СОБАКИ", [r for r in ROBOTS if ROBOTS[r][1] in DOG], False)


ASSIGN = {"teremok": ter_assign, "nut": assign}


def selftest():
    for play, title in (("nut", "Щелкунчик"), ("teremok", "Теремок")):
        plans, ok, rejected, seen = load_plans(play), 0, 0, {}
        for n in range(3, MAX_ROBOTS + 1):
            for cast in itertools.combinations(ROBOTS, n):
                humans = sum(ROBOTS[c][1] not in DOG for c in cast)
                try:
                    roles = ASSIGN[play](list(cast))
                except ValueError:
                    assert humans < 2, cast
                    rejected += 1
                    continue
                assert humans >= 2 and len(set(roles.values())) == n, cast
                plan = pick_plan(play, roles, plans)
                size = tuple(sorted((role, ROBOTS[r][2]) for r, role in roles.items()))
                if size not in seen:              # одинаковые размеры проверяем один раз
                    seen[size] = check_plan(roles, plan)
                assert not seen[size], (cast, seen[size][:3])
                assert all(e[3] in MOVES for e in plan["events"] if e[1] == "move"), cast
                ok += 1
        print(f"{title} OK: {ok} составов, расстояния проверены на всём спектакле; отклонено {rejected}: меньше 2 гуманоидов")


def run_play(play, roles, a):
    plan = pick_plan(play, roles, load_plans(play))
    show_plan(roles, plan)
    problems = check_plan(roles, plan)
    if problems:
        sys.exit("\nНЕБЕЗОПАСНЫЕ ПОЗИЦИИ:\n  " + "\n  ".join(problems[:10]))
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(dict(roles=roles, **plan), f, ensure_ascii=False, indent=2)
    if a.run:
        print("\nПРОГОН БЕЗ РОБОТОВ")
        who, t0 = {role: rid for rid, role in roles.items()}, time.monotonic()
        for t, kind, x, y in plan["events"]:
            time.sleep(max(0, t / a.speed - (time.monotonic() - t0)))
            print(event_line(t, kind, x, y, who), flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--play", choices=["teremok", "nut"], default="teremok", help="спектакль")
    ap.add_argument("--cast", help="весь состав через запятую")
    ap.add_argument("--gumanoidy", help="гуманоиды через запятую")
    ap.add_argument("--sobaki", help="собаки через запятую")
    ap.add_argument("--absent", help="робот, который выбыл до начала")
    ap.add_argument("--run", action="store_true", help="прогон без роботов")
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--json", metavar="ФАЙЛ", help="сохранить план")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    try:
        given = ",".join(x for x in (a.cast, a.gumanoidy, a.sobaki) if x)
        cast = [c.strip() for c in given.split(",")] if given else menu()
        if a.absent:
            if a.absent not in cast:
                raise ValueError(f"{a.absent} не входит в состав.")
            cast.remove(a.absent)
        if a.speed <= 0:
            raise ValueError("--speed должно быть больше 0.")
        roles = ASSIGN[a.play](cast)
    except ValueError as e:
        sys.exit(f"Ошибка: {e}")
    run_play(a.play, roles, a)


if __name__ == "__main__":
    main()
