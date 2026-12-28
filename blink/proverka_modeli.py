#!/usr/bin/env python3
"""Проверка робота перед обучением. Видеокарта не нужна, занимает несколько минут.

    PYTHONPATH=src python proverka_modeli.py <r1|h2|t800|t1|bumi> <папка с CSV>      # из папки blinkmimic

Строит робота в том же симуляторе, где пойдёт обучение, сверяет положение всех звеньев,
высоту стоп и полсекунды физики на каждом движении.
"""
import os
import sys

os.environ["CUDA_VISIBLE_DEVICES"] = ""
import torch  # noqa: E402

from blinkmimic.dr import XiLayout  # noqa: E402
from blinkmimic.env import TrackingSim, make_sim  # noqa: E402
from blinkmimic.kinematics import Kinematics  # noqa: E402
from blinkmimic.mdp import MDP  # noqa: E402
from blinkmimic.motion import MotionLib  # noqa: E402
from blinkmimic.robot import get_robot  # noqa: E402

dev, robot = "cpu", get_robot(sys.argv[1])
kin = Kinematics(robot, dev)
motion = MotionLib.from_dir(sys.argv[2], robot, kin, dev)
n = len(motion.names)
print(f"{robot.name.upper()}: суставов {robot.num_joints}, движений {n}, всего {motion.num_frames * 0.02:.0f} с")
assert n, "движения не найдены"

plokho = []
stopy = [robot.tracked_bodies.index(b) for b in robot.feet]
niz = motion.body_p[:, stopy, 2].min(dim=1).values - (robot.contact_z - 0.01)
print(f"Стопы относительно пола: от {niz.min() * 100:+.1f} до {niz.max() * 100:+.1f} см")
if niz.min() < -0.03 or niz.median().abs() > 0.02:
    plokho.append("стопы не на полу")

mdp = MDP(kin, motion, torch.tensor(robot.default_joint_pos_list(), device=dev), XiLayout(robot, dev).dim, robot.sensing)
print("Собираю симулятор, это самая долгая часть…", flush=True)
env = TrackingSim(make_sim(robot), n, robot, motion, mdp, dev, eval_mode=True)
ids = torch.arange(n)
seredina = motion.clip_start + motion.clip_len // 2
env.reset(ids, seredina)
env.refresh()
d, zv = env.robot.data, [env.robot.body_names.index(b) for b in robot.tracked_bodies]
oshibka = (motion.body_p[seredina] - d.body_link_pos_w[:, zv]).norm(dim=-1).max().item()
print(f"Положение звеньев: расхождение с симулятором {oshibka * 1000:.2f} мм")
if not oshibka < 0.003:
    plokho.append("звенья не там, где должны быть")

env.reset(ids, motion.clip_start.clone())
for _ in range(25):  # полсекунды: без обученной политики робот ещё не успевает упасть
    f1 = env.f + 1
    nagrada = env.step((motion.q[f1] - env.default_q) / env.alpha)["r"]
p = env.state()[0]
padenie = (p[:, 2] - motion.root_p[env.f][:, 2]).abs()
print(f"Полсекунды физики: корпус ушёл по высоте до {padenie.max() * 100:.1f} см, награда {nagrada.mean() / 0.1:.2f}")
if not (torch.isfinite(p).all() and torch.isfinite(nagrada).all() and padenie.median() < 0.1):
    plokho.append("физика ведёт себя странно")

if plokho:
    sys.exit("НЕ ГОТОВО: " + "; ".join(plokho))
print(f"{robot.name.upper()} готов к обучению.")
