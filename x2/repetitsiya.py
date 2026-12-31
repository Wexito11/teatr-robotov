"""Репетиция запуска X2 или G1: программа управления та же, что для настоящего робота, а вместо робота MuJoCo.

  python repetitsiya.py <папка loco-mujoco-real> <политика> <куда писать> [--robot g1] [--okno | --ruchnaya] движение ...

Запускает repetitsiya.sh. Порядок как на роботе: поза на подвесе, опустить на пол, включить политику,
отпустить подвес, играть движения подряд. Связь только внутри этого компьютера, номер сети 1, у робота он 0.
"""
import argparse
import os
import queue
import re
import signal
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

ZHDAT = float(os.environ.get("ZHDAT", 90))    # с: сколько ждать очередного шага
PAUZA = float(os.environ.get("PAUZA", 1))     # множитель пауз, для проверки самого скрипта


class Sboy(Exception):
    pass


class Seans:
    """Одна пара программ, имитация робота и управление, от подвеса до падения или конца списка."""

    def __init__(self, a, dvizheniya, zhurnal):
        self.dv, self.zh, self.q = dvizheniya, zhurnal, queue.Queue()
        self.t = tempfile.TemporaryDirectory(prefix="repetitsiya_")
        t = Path(self.t.name)
        nabor = t / "politika"
        nabor.mkdir()
        for f in a.politika.resolve().iterdir():
            if f.name != "calm_windows.txt":
                (nabor / f.name).symlink_to(f)
        (nabor / "calm_windows.txt").write_text("".join(f"{d}:0:0\n" for d in dvizheniya))
        most = [sys.executable, "-u", str(Path(__file__).with_name("most.py")), str(a.repo), a.robot, "--bundle", str(nabor)]
        if a.robot == "g1":
            most += ["--interface", "lo"]
            upr = [sys.executable, "-u", str(Path(__file__).with_name("g1_podryad.py")), str(a.repo), "--bundle", str(nabor)]
        else:
            upr = [sys.executable, "-u", str(a.repo / "deployment/x2/deploy_x2.py"), "--bundle", str(nabor), "--gamepad", "none",
                   "--wait-seconds", "60"]
        self.most = self.upr = None
        self.klavishi, self.potoki = None, []
        if a.ruchnaya:
            with open(a.kuda / "rezultat_repetitsiya_robot.txt", "w") as f:
                self.most = subprocess.Popen(most + ["--viewer"], stdin=subprocess.PIPE, stdout=f, stderr=f, text=True, bufsize=1, start_new_session=True)
            self.upr = subprocess.Popen(upr)
            return
        self.most = subprocess.Popen(most + (["--viewer"] if a.okno else []), stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                     stderr=subprocess.STDOUT, text=True, bufsize=1, start_new_session=True)
        self._chitat(self.most, "most")
        try:
            self.zhdat("most", r"\[bridge\] (ROS )?domain")
            truba = str(t / "klavishi")
            os.mkfifo(truba)
            self.klavishi = os.open(truba, os.O_RDWR)
            self.upr = subprocess.Popen(upr + ["--keys-from", truba] + (["--status-every", "0"] if a.robot == "x2" else []), stdin=subprocess.DEVNULL,
                                        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1, start_new_session=True)
            self._chitat(self.upr, "upr")
        except BaseException:
            self.zakryt()
            raise

    def _chitat(self, p, kto):
        def rabota():
            for s in p.stdout:
                self.zh.write(f"{kto}: {s}")
                self.q.put((kto, s.rstrip()))
            self.q.put((kto, None))
        self.potoki.append(threading.Thread(target=rabota, daemon=True))
        self.potoki[-1].start()

    def zhdat(self, kto, *obrazcy, srok=ZHDAT):
        """Ждёт строку одной из программ, возвращает номер образца и совпадение."""
        konec = time.time() + srok
        while True:
            try:
                k, s = self.q.get(timeout=max(0.01, konec - time.time()))
            except queue.Empty:
                raise Sboy("программа долго не отвечает") from None
            if s is None:
                raise Sboy("окно закрыто" if k == "most" and self.most.wait() == 0 else
                           ("имитация робота" if k == "most" else "программа управления") + " остановилась с ошибкой")
            if k == "upr" and (m := re.search(r"damping: (.*)|refusing to start: (.*)", s)):
                raise Sboy(prichina(m[1] or m[2]))
            if k == kto:
                for i, o in enumerate(obrazcy):
                    if m := re.search(o, s):
                        return i, m

    def nazhat(self, k):      # клавиша программы управления
        os.write(self.klavishi, k.encode())

    def okno(self, k):        # клавиша имитации робота
        try:
            self.most.stdin.write(k + "\n")
        except OSError:
            raise Sboy("окно закрыто") from None

    def gde(self):
        self.okno("?")
        _, m = self.zhdat("most", r"\[most\] (\S+) (\S+) (\S+)", srok=10)
        return float(m[1]), float(m[2])

    def sygrat(self, itog):
        """Играет движения подряд и дописывает в itog (движение, причина остановки или None, сдвиг в см)."""
        print("Робот висит на подвесе и принимает первую позу")
        self.zhdat("upr", r"\[deploy\] holding")
        print("Опускаю на пол и включаю политику")
        for _ in range(2):
            self.okno("9")
            pauza(0.5)
        pauza(1)
        self.nazhat("\n")
        self.zhdat("upr", r"\[deploy\] Enter plays the clip")
        pauza(1)
        self.okno("7")
        self.zhdat("most", r"\[bridge\] band released")
        print("Подвес отпущен, робот стоит сам")
        pauza(1.5)
        for i, d in enumerate(self.dv):
            t = time.time()
            try:
                x, y = self.gde()
                self.nazhat("\n" if i == 0 else "n")
                self.zhdat("upr", rf"\[deploy\] (playing|switched to) \d+\) '{re.escape(d)}'")
                self.zhdat("upr", r"\[deploy\] end of the clip")
                x1, y1 = self.gde()
                pauza(0.7)
            except Sboy as e:
                if str(e) == "окно закрыто":
                    raise
                itog.append((d, f"{e}, {time.time() - t:.1f} с", 0))
                print(f"  {d:<16}{e}")
                return
            sdvig = 100 * ((x1 - x) ** 2 + (y1 - y) ** 2) ** 0.5
            itog.append((d, None, sdvig))
            print(f"  {d:<16}устоял, сдвинулся на {sdvig:.0f} см")

    def dosmotret(self):
        print("Все движения сыграны. Закройте окно MuJoCo, чтобы закончить.")
        self.most.wait()

    def zakryt(self):
        for p in (self.upr, self.most):
            if p is None or p.poll() is not None:
                continue
            if p is self.most:
                try:
                    p.stdin.write("q\n")
                    p.wait(10)
                    continue
                except (OSError, subprocess.TimeoutExpired):
                    pass
            p.send_signal(signal.SIGINT)
            try:
                p.wait(15)
            except subprocess.TimeoutExpired:
                p.kill()
                p.wait()
        for p in self.potoki:
            p.join(5)
        if self.klavishi is not None:
            os.close(self.klavishi)
            self.klavishi = None
        self.t.cleanup()


def pauza(s):
    time.sleep(s * PAUZA)


def prichina(s):
    if "tilted" in s:
        return "упал"
    if "ms old" in s:
        return "компьютер не успевает, связь с имитацией прервалась"
    if "past its range" in s:
        return "сустав вышел за предел: " + s.split()[0]
    if "is moving at" in s:
        return "сустав слишком быстрый: " + s.split()[0]
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("repo", type=Path)
    ap.add_argument("politika", type=Path)
    ap.add_argument("kuda", type=Path)
    ap.add_argument("dvizheniya", nargs="+")
    ap.add_argument("--robot", choices=("x2", "g1"), default="x2")
    ap.add_argument("--okno", action="store_true")
    ap.add_argument("--ruchnaya", action="store_true")
    a = ap.parse_args()
    itog, ostalos = [], list(a.dvizheniya)
    with open(a.kuda / "rezultat_repetitsiya_zhurnal.txt", "w", encoding="utf-8", buffering=1) as zh:
        if a.ruchnaya:
            s = Seans(a, ostalos, zh)
            signal.signal(signal.SIGINT, signal.SIG_IGN)     # Ctrl+C нужен только программе управления
            s.upr.wait()
            s.zakryt()
            f = a.kuda / "rezultat_repetitsiya_robot.txt"
            if "[bridge]" not in f.read_text(errors="replace"):
                print("Имитация робота не запустилась, пришлите эти строки:\n" + f.read_text(errors="replace")[-1500:])
            return
        vsego, pusto = len(ostalos), 0
        try:
            while ostalos:
                bylo = len(itog)
                s = Seans(a, ostalos, zh)
                try:
                    s.sygrat(itog)
                    ostalos = ostalos[len(itog) - bylo:]
                    if not ostalos and a.okno and itog[-1][1] is None:
                        s.dosmotret()
                finally:
                    s.zakryt()
        except Sboy as e:
            print(f"Остановлено: {e}")
            pusto = 1
            if str(e) not in ("окно закрыто", "упал"):
                print("Последние строки программ, пришлите их:")
                print("".join(Path(zh.name).read_text(encoding="utf-8").splitlines(True)[-15:]))
        except KeyboardInterrupt:
            print("\nОстановлено")
    ploho = [x for x in itog if x[1]]
    stroki = [f"{'Unitree G1, репетиция через Unitree SDK' if a.robot == 'g1' else 'AgiBot X2, репетиция через ROS 2'}: устоял в {len(itog) - len(ploho)} движениях из {len(itog)}"
              + (f", ещё {vsego - len(itog)} не сыграно" if len(itog) < vsego else "")]
    if itog:
        stroki.append(f"Самый большой сдвиг: {max(itog, key=lambda x: x[2])[0]}, {max(x[2] for x in itog):.0f} см")
    log = (a.kuda / "rezultat_repetitsiya_zhurnal.txt").read_text(encoding="utf-8")
    if (tempy := [float(x) for x in re.findall(r"real-time factor ([\d.]+)", log)]) and min(tempy) < 0.97:
        stroki.append(f"ВНИМАНИЕ: компьютер не успевал, симуляция шла со скоростью {min(tempy):.2f} от настоящей. Падения могут быть из-за этого.")
    stroki += [f"  {d}: {p}" for d, p, _ in ploho]
    print("\n" + "\n".join(stroki))
    with open(a.kuda / "rezultat_repetitsiya.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(stroki + [""] + [f"{d:<18}{p or 'устоял':<30}{x:>5.0f} см" for d, p, x in itog]) + "\n")
    sys.exit(bool(pusto and not itog))


if __name__ == "__main__":
    main()
