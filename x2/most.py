"""Имитация робота X2 из loco-mujoco-real, которой можно управлять из другой программы.

  python most.py <папка loco-mujoco-real> --bundle <политика> [--viewer]

Символы 6, 7, 8, 9 на входе действуют как те же клавиши в окне MuJoCo, «?» печатает, где робот.
"""
import sys
import threading
from pathlib import Path

repo = Path(sys.argv.pop(1)) / "deployment"
sys.path[:0] = [str(repo / "x2"), str(repo)]
import sim2sim_bridge as most  # noqa: E402

osnova = most.run


def run(plant, args, viewer=None):
    def chitat():
        for stroka in sys.stdin:
            for k in stroka.strip():
                if k == "?":
                    x, y, z = plant.data.qpos[plant.root_q:plant.root_q + 3]
                    print(f"[most] {x:.3f} {y:.3f} {z:.3f}", flush=True)
                else:
                    plant.key_callback(ord(k))

    threading.Thread(target=chitat, daemon=True).start()
    osnova(plant, args, viewer)


most.run = run
if __name__ == "__main__":
    most.main()
