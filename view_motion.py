#!/usr/bin/env python3
"""Просмотр движений «Теремка» и «Щелкунчика» в MuJoCo. Видеокарта NVIDIA не нужна.

  python3 view_motion.py                  # список роботов
  python3 view_motion.py bumi             # список движений Bumi
  python3 view_motion.py bumi talk        # показать одно движение
  python3 view_motion.py bumi all         # показать все подряд
  python3 view_motion.py g1 talk --speed 0.5

В окне: пробел — пауза, стрелки вправо и влево — следующее и предыдущее движение.
Это показ поз без физики: робот здесь не может упасть.
"""
import argparse
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROBOTS = {
    "g1": "unitree_g1_29dof", "h2": "unitree_h2", "r1": "unitree_r1", "go2": "unitree_go2",
    "x2": "agibot_x2_ultra", "t800": "engineai_t800", "bumi": "noetix_bumi", "booster": "booster_t1_23dof",
}
FPS = 30.0


def names(robot):
    return sorted(f[:-4] for f in os.listdir(os.path.join(HERE, "motions", "csv", robot)) if f.endswith(".csv"))


def descriptions():
    """Русские названия движений из отчёта."""
    out = {}
    with open(os.path.join(HERE, "motions", "report.csv"), encoding="utf-8-sig") as f:
        for line in f.read().splitlines()[1:]:
            cells = line.split(";")
            out[cells[1]] = cells[2]
    return out


def load(robot, motion, np):
    data = np.loadtxt(os.path.join(HERE, "motions", "csv", robot, motion + ".csv"), delimiter=",", ndmin=2)
    # в файле кватернион x, y, z, w; MuJoCo ждёт w, x, y, z
    return data[:, :3], data[:, [6, 3, 4, 5]], data[:, 7:]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("robot", nargs="?", choices=sorted(ROBOTS))
    ap.add_argument("motion", nargs="?")
    ap.add_argument("--speed", type=float, default=1.0, help="скорость показа, 1 — обычная")
    a = ap.parse_args()
    if not a.robot:
        print("Роботы:", ", ".join(ROBOTS))
        return
    robot, say = ROBOTS[a.robot], descriptions()
    every = names(robot)
    if not a.motion:
        for m in every:
            print(f"  {m:<18}{say.get(m, '')}")
        return
    if a.motion != "all" and a.motion not in every:
        sys.exit(f"Нет движения {a.motion}. Список: python3 view_motion.py {a.robot}")
    if a.speed <= 0:
        sys.exit("Скорость должна быть больше нуля.")

    try:
        import mujoco
        import mujoco.viewer
        import numpy as np
    except ImportError as e:
        sys.exit(f"Не хватает пакета {e.name}. Запустите: bash posmotret.sh {a.robot} {a.motion}")

    model = mujoco.MjModel.from_xml_path(os.path.join(HERE, "models", robot + ".xml"))
    data = mujoco.MjData(model)
    with open(os.path.join(HERE, "motions", "joints", robot + ".txt"), encoding="utf-8") as f:
        joints = f.read().split()
    address = [model.joint(j).qposadr[0] for j in joints]

    state = {"i": every.index(a.motion) if a.motion != "all" else 0, "t": 0.0, "pause": False, "new": True}

    def key(code):
        if code == 32:                       # пробел
            state["pause"] = not state["pause"]
        elif code in (262, 263):             # стрелки вправо и влево
            state.update(i=(state["i"] + (1 if code == 262 else -1)) % len(every), t=0.0, new=True)

    with mujoco.viewer.launch_passive(model, data, key_callback=key, show_left_ui=False, show_right_ui=False) as view:
        with view.lock():
            view.cam.lookat[:] = (0, 0, 0.35 if a.robot == "go2" else 0.75)
            view.cam.distance, view.cam.azimuth, view.cam.elevation = 3.0, 150, -10
        last = time.monotonic()
        while view.is_running():
            if state["new"]:
                name = every[state["i"]]
                pos, quat, angles = load(robot, name, np)
                state["new"] = False
                print(f"{name}: {say.get(name, '')}", flush=True)
            now = time.monotonic()
            if not state["pause"]:
                state["t"] += (now - last) * a.speed
            last = now
            frame = state["t"] * FPS
            if frame > len(pos) - 1:
                if a.motion == "all":
                    state["i"] = (state["i"] + 1) % len(every)
                state.update(t=0.0, new=True) if a.motion == "all" else state.update(t=0.0)
                continue
            k = int(frame)
            n, w = min(k + 1, len(pos) - 1), frame - k
            q = quat[k] * (1 - w) + quat[n] * w
            data.qpos[:3] = pos[k] * (1 - w) + pos[n] * w
            data.qpos[3:7] = q / np.linalg.norm(q)
            data.qpos[address] = angles[k] * (1 - w) + angles[n] * w
            mujoco.mj_forward(model, data)
            view.sync()
            time.sleep(0.01)


if __name__ == "__main__":
    main()
