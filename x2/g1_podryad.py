"""Unitree G1 играет движения подряд, не отключая моторы между ними. ТОЛЬКО ДЛЯ СИМУЛЯЦИИ.

  python g1_podryad.py <папка loco-mujoco-real> --bundle <политика> [--keys-from канал]

Основа та же, что у deploy_g1.py для настоящего робота, но там после каждого движения моторы отключаются и робот оседает.
Здесь порядок и клавиши как у программы X2: политика держит равновесие, Enter играет движение, n и p листают список.
Список движений лежит в файле calm_windows.txt рядом с политикой. Сеть закреплена за этим компьютером, номер 1, у робота он 0.
"""
import argparse
import atexit
import os
import sys
import termios
import threading
import time
import tty
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "4")
repo = Path(sys.argv.pop(1)) / "deployment"
sys.path[:0] = [str(repo / "g1"), str(repo)]
import numpy as np  # noqa: E402

import deploy_g1 as g1  # noqa: E402

SET, KARTA = 1, "lo"        # не менять: 0 — это сеть настоящего робота


class Klavishi:
    """Клавиши из терминала или из канала, которым управляет repetitsiya.py."""

    def __init__(self, kanal=None):
        self.start, self.stop, self._shagi = threading.Event(), threading.Event(), []
        if kanal:
            self._f = os.open(kanal, os.O_RDWR)
        else:
            self._f = sys.stdin.fileno()
            if os.isatty(self._f):
                bylo = termios.tcgetattr(self._f)
                tty.setcbreak(self._f)
                atexit.register(termios.tcsetattr, self._f, termios.TCSADRAIN, bylo)
        threading.Thread(target=self._chitat, daemon=True).start()

    def _chitat(self):
        while b := os.read(self._f, 1):
            k = b.decode(errors="ignore").lower()
            if k in ("\n", "\r", " "):
                self.start.set()
            elif k in ("n", "p"):
                self._shagi.append(1 if k == "n" else -1)
            elif k == "d":
                self.stop.set()

    def shag(self):
        n = 0
        while self._shagi:
            n += self._shagi.pop(0)
        return n


class Podryad(g1.Controller):
    def __init__(self, args, spisok, klavishi):
        super().__init__(args)
        self.spisok, self.kl, self.n = spisok, klavishi, 0
        self._zhdu_start = False
        knopka = g1.remote_pressed

        def nazhata(msg, b):       # START на пульте или Enter. Enter, нажатый до конца разгона, не считается
            if b != g1.REMOTE_START:
                return knopka(msg, b)
            if not self._zhdu_start:
                self._zhdu_start = True
                self.kl.start.clear()
                return False
            return knopka(msg, b) or self.kl.start.is_set()
        g1.remote_pressed = nazhata

    def _fault(self):
        return "damp pressed" if self.kl.stop.is_set() else super()._fault()

    def _nachat(self, chto):
        self.motion = self.spisok[self.n]
        self.dlina = self.motions.length(self.motion)
        yaw = self.builder.align_heading(self.data, self.motions.frame(self.motion, 0))
        print(f"[deploy] {chto} {self.n + 1}) '{self.motion}' frames 0..{self.dlina - 1}; "
              f"reference rotated by {np.degrees(yaw):+.1f} deg")
        return yaw

    def run_policy(self):
        self.adapter.write(self.state.msg, self.data)
        self.kl.start.clear()
        self.kl.shag()
        yaw, k0, igraet = self._nachat("balancing on the first frame of"), 0, False
        print("[deploy] Enter plays the clip; n / p pick another, Ctrl-C damps")
        self.builder.reset_history()
        self.actor.reset()
        tik = self.state.msg.tick
        for i in self._ticks():
            t = time.perf_counter()
            if fault := self._fault():
                return self.damp(fault)
            msg = self.state.msg
            self.ticks_per_step.append(msg.tick - tik)
            tik = msg.tick
            self.adapter.write(msg, self.data)
            if shag := self.kl.shag():
                self.n = (self.n + shag) % len(self.spisok)
                yaw, k0, igraet = self._nachat("switched to"), i, True
                self.kl.start.clear()
            elif self.kl.start.is_set():
                self.kl.start.clear()
                if not igraet or i - k0 >= self.dlina:
                    yaw, k0, igraet = self._nachat("playing"), i, True
            k = i - k0 if igraet else 0
            if k == self.dlina:
                print("[deploy] end of the clip: holding its last frame; n / p switch, Ctrl-C damps")
            k = min(k, self.dlina - 1)
            # до начала движения будущие кадры повторяют первый, как в конце они повторяют последний
            ref = self.motions.frame(self.motion, k, end=None if igraet else k)
            self.reference.send(self.motion, k, yaw)
            action = self.actor.act(self.builder.build(self.data, ref, self.last_action))
            if not np.all(np.isfinite(action)):
                return self.damp("non-finite action")
            self.last_action = action.astype(np.float64)
            self.writer.send(msg, self.motors.from_actuators(self.mapper.target(action)), self.kp, self.kd)
            self.compute_ms.append((time.perf_counter() - t) * 1e3)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--bundle", required=True)
    ap.add_argument("--keys-from", default=None)
    a = ap.parse_args()
    spisok = [s.split(":")[0] for s in (Path(a.bundle) / "calm_windows.txt").read_text().split()]
    g1.init_dds(SET, KARTA)
    c = Podryad(argparse.Namespace(bundle=a.bundle, motion=spisok[0], start_frame=0, n_steps=0, ramp_seconds=2.0, hold_seconds=2.0,
                                   damp_seconds=3.0, auto_start=False, std_floor=0.0), spisok, Klavishi(a.keys_from))
    c.wait_for_state(60.0)
    try:
        if c.ramp_and_hold():
            c.run_policy()
    except KeyboardInterrupt:
        c.damp("Ctrl-C")
    except BaseException as e:      # ошибка не должна оставить роботу последнюю команду
        c.damp(repr(e))
        raise
    finally:
        c.report()


if __name__ == "__main__":
    main()
