"""Имитация робота X2 или G1 из loco-mujoco-real, которой можно управлять из другой программы.

  python most.py <папка loco-mujoco-real> <x2 или g1> --bundle <политика> [--viewer]

Символы 6, 7, 8, 9 на входе действуют как те же клавиши в окне MuJoCo, «?» печатает, где робот, q заканчивает.
"""
import sys
import threading
from pathlib import Path

repo, robot = Path(sys.argv.pop(1)) / "deployment", sys.argv.pop(1)
sys.path[:0] = [str(repo / robot), str(repo)]
import sim2sim_bridge as most  # noqa: E402

osnova = most.run


def run(plant, args, viewer=None):
    konec = threading.Event()

    class Okno:       # имитация работает, пока открыто окно и не пришла команда q
        @staticmethod
        def is_running():
            return not konec.is_set() and (viewer is None or viewer.is_running())

    def chitat():
        for stroka in sys.stdin:
            for k in stroka.strip():
                if k == "?":
                    x, y, z = plant.data.qpos[plant.root_q:plant.root_q + 3]
                    print(f"[most] {x:.3f} {y:.3f} {z:.3f}", flush=True)
                elif k == "q":
                    konec.set()
                else:
                    plant.key_callback(ord(k))

    threading.Thread(target=chitat, daemon=True).start()
    osnova(plant, args, Okno)


most.run = run
if __name__ == "__main__":
    most.main()
