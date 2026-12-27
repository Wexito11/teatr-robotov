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

Для «Теремка» рядом должен лежать файл teremok.json: расписание и маршруты.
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
MARKS = {
    "Маша":           (-1.8, 2.0, -90),
    "Щелкунчик":      (1.2, 2.0, -90),
    "Мышиный король": (3.6, 5.0, -135),
    "Дроссельмейер":  (-3.8, 4.6, -60),
}
EXTRA_MARKS = [(-0.8, 5.4, -90), (-3.9, 1.6, -45), (1.15, 6.2, -90)]
MAX_ROBOTS = 6      # гуманоиды и собаки вместе: больше на 10 × 7 м не помещается

# ---------------------------------------------------------------- СЦЕНАРИЙ
# (длительность в спектакле, с; сцена; дорожка; экран; свет; {роль: [движения]}; [(роль, реплика)])
SCENES = [
    (45, '0. Пролог', 'intro_voice.wav', 'заснеженный город, ночь', 'тускло-синий',
     {'Дроссельмейер': ['cape_bow', 'magic', 'talk'],
      'Маша': ['wake_up'],
      'Щелкунчик': ['wake_up'],
      'Солдатик': ['wake_up']},
     [('Дроссельмейер', 'Добрый вечер! Я мастер Дроссельмейер.'),
      ('Дроссельмейер', 'Сегодня мои игрушки оживут. Смотрите!')]),
    (90, '1. День рождения', 'march.wav', 'зал, праздничный торт и шары', 'тёплый',
     {'Дроссельмейер': ['present_gift', 'clap', 'cheer', 'talk'],
      'Маша': ['joy_jump', 'dance_step', 'dance_robot', 'dance_wave', 'dance_spin', 'star_jump', 'talk'],
      'Щелкунчик': ['toy_march', 'dance_step', 'dance_robot', 'dance_wave', 'dance_spin', 'super_jump', 'talk'],
      'Солдатик': ['toy_march', 'dance_step', 'dance_robot', 'dance_wave', 'dance_spin', 'star_jump']},
     [('Дроссельмейер', 'Маша, с днём рождения! Это Щелкунчик.'),
      ('Маша', 'Какой смешной! А ты умеешь танцевать?'),
      ('Щелкунчик', 'Я же робот. Конечно, умею!'),
      ('Маша', 'Ещё! Ещё!')]),
    (60, '2. Полночь', 'clock_midnight.wav', 'часы, торт растёт', 'зелёный, мягкое мерцание',
     {'Маша': ['look_around', 'scared', 'talk'],
      'Щелкунчик': ['wake_up', 'sabre_up'],
      'Мышиный король': ['menacing_entry', 'laugh', 'chest_beat', 'talk'],
      'Мышь': ['sneak', 'hind_legs', 'talk'],
      'Солдатик': ['on_guard'],
      'Дроссельмейер': ['look_around', 'scared']},
     [('Маша', 'Полночь… Почему так темно?'),
      ('Мышь', 'Пи-пи! Король идёт!'),
      ('Мышиный король', 'Я Мышиный король! Отдавай конфеты!'),
      ('Маша', 'Щелкунчик, помоги!')]),
    (120, '3. Битва', 'battle.wav', 'тени огромных мышей', 'красный, БЕЗ стробоскопа',
     {'Щелкунчик': ['sabre_up', 'fencing', 'low_battery', 'wake_up', 'super_jump', 'victory', 'talk'],
      'Мышиный король': ['chest_beat', 'air_punches', 'laugh', 'high_kick', 'fall_defeated', 'talk'],
      'Маша': ['cheer', 'scared', 'throw_slipper', 'star_jump', 'clap', 'talk'],
      'Мышь': ['jump_back', 'hind_legs'],
      'Солдатик': ['on_guard', 'scared', 'victory'],
      'Дроссельмейер': ['cheer', 'scared', 'clap']},
     [('Щелкунчик', 'К бою! За Машу!'),
      ('Мышиный король', 'Ха-ха! Ты всего лишь игрушка!'),
      ('Щелкунчик', 'Батарея… почти на нуле…'),
      ('Маша', 'Держись! Вот тебе, король!'),
      ('Мышиный король', 'Ай! Меня победила… туфелька!')]),
    (75, '4. Снежный вальс', 'snow.wav', 'снежный лес', 'белый',
     {'Щелкунчик': ['bow', 'offer_hand', 'waltz', 'talk'],
      'Маша': ['offer_hand', 'waltz', 'talk'],
      'Дроссельмейер': ['conduct'],
      'Солдатик': ['waltz'],
      'Мышь': ['waltz']},
     [('Щелкунчик', 'Маша, ты спасла меня.'),
      ('Маша', 'Ты ожил! Потанцуем?')]),
    (120, '5. Страна сладостей', 'sugar_plum_trepak.wav', 'дворец сладостей', 'розово-золотой',
     {'Маша': ['look_around', 'dance_fairy', 'trepak_arms', 'trepak_kicks', 'squat_dance', 'dance_spin', 'talk'],
      'Щелкунчик': ['clap', 'trepak_arms', 'trepak_kicks', 'squat_dance', 'dance_spin', 'talk'],
      'Мышиный король': ['shy', 'joy_jump', 'trepak_arms', 'trepak_kicks', 'squat_dance', 'dance_spin', 'talk'],
      'Дроссельмейер': ['conduct', 'trepak_arms', 'trepak_kicks', 'squat_dance', 'dance_spin'],
      'Солдатик': ['clap', 'trepak_arms', 'trepak_kicks', 'squat_dance', 'dance_spin'],
      'Мышь': ['dance_wave', 'trepak_arms', 'trepak_kicks', 'squat_dance', 'dance_spin']},
     [('Щелкунчик', 'Добро пожаловать в страну сладостей!'),
      ('Мышиный король', 'А мне… можно с вами?'),
      ('Маша', 'Конечно! Сегодня праздник!'),
      ('Щелкунчик', 'Тогда — трепак!')]),
    (45, '6. Финал', 'waltz_end.wav', 'салют и имена артистов', 'полный',
     {'Щелкунчик': ['dance_step', 'dance_robot', 'side_jumps', 'star_jump', 'final_pose', 'super_jump', 'final_bow', 'talk'],
      'Маша': ['dance_step', 'dance_robot', 'side_jumps', 'star_jump', 'final_pose', 'super_jump', 'final_bow', 'talk'],
      'Мышиный король': ['dance_step', 'dance_robot', 'side_jumps', 'star_jump', 'final_pose', 'super_jump', 'final_bow'],
      'Дроссельмейер': ['dance_step', 'dance_robot', 'side_jumps', 'star_jump', 'final_pose', 'super_jump', 'final_bow'],
      'Мышь': ['dance_step', 'dance_robot', 'side_jumps', 'star_jump', 'final_pose', 'super_jump', 'final_bow'],
      'Солдатик': ['dance_step', 'dance_robot', 'side_jumps', 'star_jump', 'final_pose', 'super_jump', 'final_bow']},
     [('Маша', 'Это был сон?'),
      ('Щелкунчик', 'Нет. Это были роботы!'),
      ('Все', 'До новых встреч!')]),
]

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


def ter_plans():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "teremok.json")
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        sys.exit("Не найден teremok.json. Положите его в ту же папку, что и director.py.")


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


def ter_plan(roles, plans):
    return plans["+".join(r for r in TER_ROLES if r in roles.values())]


def ter_at(path, t):
    """Где робот должен быть в секунду t: x, y, поворот."""
    for a, b in zip(path, path[1:]):
        if t <= b[0]:
            k = (t - a[0]) / (b[0] - a[0]) if b[0] > a[0] else 1
            turn = (b[3] - a[3] + 540) % 360 - 180
            return a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + turn * k
    return tuple(path[-1][1:])


# Кулисы «Теремка»: за шторой и в проходе роботы прижимают руки, поэтому им хватает 65% свободного радиуса
KULISY_X, KULISY_Y, KULISY_K, KULISY_KRAY = 2.7, 4.4, 0.65, 6.7


def ter_check(roles, plan, step=0.5, dopusk=0.04):
    """Расстояния на всём спектакле. dopusk — округление пути в teremok.json."""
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
    """То же, что ter_at, но быстрее: время в запросах только растёт."""
    i = 0

    def at(t):
        nonlocal i
        while i < len(path) - 2 and path[i + 1][0] < t:
            i += 1
        return ter_at(path[i:i + 2], t) if len(path) > 1 else tuple(path[0][1:])
    return at


def ter_show(roles, plan):
    who = {role: rid for rid, role in roles.items()}
    print("\nРОЛИ И СТАРТОВЫЕ МЕТКИ (x: влево-/вправо+, y: от края сцены)")
    for rid, role in roles.items():
        x, y, yaw = plan["path"][role][0][1:]
        print(f"  {ROBOTS[rid][0]:<18}{role:<10} x={x:+.1f}  y={y:.1f}  поворот={yaw:.0f}°")
    print("\nСИГНАЛЫ")
    scenes = list(plan["scenes"])
    for t, kind, a, b in plan["events"]:
        while scenes and scenes[0]["t"] <= t:
            print(f"  -- {scenes.pop(0)['name']}")
        print("    " + ter_line(t, kind, a, b, who))
    d = round(plan["duration"])
    print(f"\nДлительность без пауз: {d // 60}:{d % 60:02d}. На слове ПАУЗА ведущий ждёт ответ детей.")
    print("\nКАКИЕ ДВИЖЕНИЯ НУЖНО ОБУЧИТЬ, ПО МОДЕЛЯМ")
    for model, ms in ter_motions(roles, plan).items():
        print(f"  {model}: {len(ms)}")
        for m in ms:
            print(f"    {m:<16}{MOVES[m]}")


def ter_line(t, kind, a, b, who):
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


def ter_motions(roles, plan):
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
    return best[1]


def place(roles):
    marks, spare = {}, iter(EXTRA_MARKS)
    for rid, role in roles.items():
        marks[rid] = MARKS[role] if role in MARKS else next(spare)
    return marks


def check(marks):
    """Расстояния между роботами и до края. Возвращает список проблем."""
    bad = []
    for a, b in itertools.combinations(marks, 2):
        d = math.dist(marks[a][:2], marks[b][:2])
        need = ROBOTS[a][2] + ROBOTS[b][2]
        if d < need:
            bad.append(f"{a} и {b}: {d:.2f} м, нужно {need:.2f} м")
    for rid, (x, y, _) in marks.items():
        r = ROBOTS[rid][2]
        if abs(x) + r > STAGE_W / 2 or y - r < 0 or y + r > STAGE_D:
            bad.append(f"{rid}: выходит за край сцены")
    return bad


def cues(roles):
    t, out = 0, []
    for dur, name, track, screen, light, moves, lines in SCENES:
        act = {rid: moves[role] for rid, role in roles.items() if role in moves}
        missing = [r for r in moves if r not in roles.values()
                   and r in CORE + ["Дроссельмейер"]]
        # Мышь необязательна: без неё реплика пропускается; Дроссельмейер звучит в записи
        say = [dict(role=r, text=text, by=[i for i, x in roles.items() if x == r or r == "Все"] or ["колонки"])
               for r, text in lines if r != "Мышь" or r in roles.values()]
        out.append(dict(t=t, dur=dur, scene=name, audio=track, screen=screen, light=light,
                        robots=act, lines=say, on_screen_instead=missing))
        t += dur
    return out


def motions_needed(cue_list):
    need = {}
    for c in cue_list:
        for rid, m in c["robots"].items():
            need.setdefault(ROBOTS[rid][1], set()).update(m)
    return {k: sorted(v) for k, v in need.items()}


def show(roles, marks, cue_list):
    print("\nРОЛИ И СТАРТОВЫЕ МЕТКИ (x: влево-/вправо+, y: от края сцены)")
    for rid, role in roles.items():
        x, y, yaw = marks[rid]
        print(f"  {ROBOTS[rid][0]:<18}{role:<16} x={x:+.1f}  y={y:.1f}  поворот={yaw}°")
    print("\nСИГНАЛЫ")
    for c in cue_list:
        print(f"  {c['t']//60:02d}:{c['t']%60:02d}  {c['scene']}  [{c['audio']} | {c['screen']}]")
        for rid, m in c["robots"].items():
            print(f"           {rid:<9}{'; '.join(MOVES[x] + litso(rid, x).replace(' | лицо: ', ' (лицо: ') + (')' if litso(rid, x) else '') for x in m)}")
        for s in c["lines"]:
            print(f"           {s['role']} ({', '.join(s['by'])}): «{s['text']}»")
        if c["on_screen_instead"]:
            print("           на экране / голосом: " + ", ".join(c["on_screen_instead"]))
    end = cue_list[-1]["t"] + cue_list[-1]["dur"]
    print(f"\nДлительность: {end//60}:{end%60:02d}")
    print("\nКАКИЕ ДВИЖЕНИЯ НУЖНО ОБУЧИТЬ, ПО МОДЕЛЯМ")
    for model, ms in motions_needed(cue_list).items():
        print(f"  {model}: {len(ms)}")
        for m in ms:
            print(f"    {m:<16}{MOVES[m]}")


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


def dry_run(cue_list, speed):
    t0 = time.monotonic()
    for c in cue_list:
        time.sleep(max(0, c["t"] / speed - (time.monotonic() - t0)))
        print(f"[{c['t']:>4} с] {c['scene']}: " +
              (", ".join(f"{r}->{'+'.join(m)}" for r, m in c["robots"].items()) or "(только экран)"))


def selftest():
    ok = rejected = 0
    for n in range(3, MAX_ROBOTS + 1):
        for cast in itertools.combinations(ROBOTS, n):
            humans = sum(ROBOTS[c][1] not in DOG for c in cast)
            try:
                roles = assign(list(cast))
            except ValueError:
                assert humans < 2, cast
                rejected += 1
                continue
            assert humans >= 2 and set(CORE) <= set(roles.values()), cast
            assert not check(place(roles)), (cast, check(place(roles)))
            assert all(any(r in c["robots"] for c in cues(roles)) for r in cast), cast
            ok += 1
    print(f"Щелкунчик OK: {ok} допустимых составов, {rejected} отклонено: меньше 2 гуманоидов")
    plans, ok, seen = ter_plans(), 0, {}
    for n in range(3, MAX_ROBOTS + 1):
        for cast in itertools.combinations(ROBOTS, n):
            try:
                roles = ter_assign(list(cast))
            except ValueError:
                continue
            plan = ter_plan(roles, plans)
            size = tuple(sorted((role, ROBOTS[r][2]) for r, role in roles.items()))
            if size not in seen:                  # одинаковые размеры проверяем один раз
                seen[size] = ter_check(roles, plan)
            assert not seen[size], (cast, seen[size][:3])
            assert all(e[3] in MOVES for e in plan["events"] if e[1] == "move"), cast
            ok += 1
    print(f"Теремок OK: {ok} допустимых составов, расстояния проверены на всём спектакле")


def ter_main(roles, a):
    plan = ter_plan(roles, ter_plans())
    ter_show(roles, plan)
    problems = ter_check(roles, plan)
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
            print(ter_line(t, kind, x, y, who), flush=True)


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
        roles = ter_assign(cast) if a.play == "teremok" else assign(cast)
    except ValueError as e:
        sys.exit(f"Ошибка: {e}")
    if a.play == "teremok":
        return ter_main(roles, a)
    marks, cue_list = place(roles), cues(roles)
    problems = check(marks)
    show(roles, marks, cue_list)
    if problems:
        sys.exit("\nНЕБЕЗОПАСНЫЕ ПОЗИЦИИ:\n  " + "\n  ".join(problems))
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(dict(roles=roles, marks=marks, cues=cue_list), f, ensure_ascii=False, indent=2)
    if a.run:
        print("\nПРОГОН БЕЗ РОБОТОВ")
        dry_run(cue_list, a.speed)


if __name__ == "__main__":
    main()
