"""Проверка обученного AgiBot X2 или Unitree G1 в симуляции MuJoCo: каждое движение от начала до конца.

  python proverka_x2.py <папка loco-mujoco-real> <папка politika> <куда писать> [--video] [--imya "Unitree G1"]

Пишет proverka.txt и, с --video, папку video с роликом на каждое движение.
Полупрозрачный робот в ролике показывает образец.
"""
import argparse
import contextlib
import os
import subprocess
import sys
from pathlib import Path

import numpy as np

KADR = 2          # в ролик идёт каждый второй шаг управления: 50 / 2 = 25 кадров/с
W, H = 1280, 720
UNOS = 1.5        # м


def runner(repo, politika):
    sys.path.insert(0, str(Path(repo) / "deployment"))
    from rollout_mujoco import Runner
    return Runner(argparse.Namespace(bundle=str(politika), plant="servo", motion=None, no_match_solver=False, std_floor=0.0,
                                     decimation=0, loop=False, stop_on_terminate=False, start_frame=0))


class Rolik:
    def __init__(self, model):
        import mujoco
        self.mj, self.model = mujoco, model
        model.vis.global_.offwidth, model.vis.global_.offheight = W, H
        self.r = mujoco.Renderer(model, H, W)
        self.obrazec, self.opt, self.pert = mujoco.MjData(model), mujoco.MjvOption(), mujoco.MjvPerturb()
        self.cam = mujoco.MjvCamera()
        self.cam.distance, self.cam.azimuth, self.cam.elevation = 2.8, 150, -12

    def nachat(self, path):
        self.f = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                                   "-r", "25", "-i", "-", "-an", "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p",
                                   "-movflags", "+faststart", str(path)], stdin=subprocess.PIPE)

    def kadr(self, data, qpos):
        mj = self.mj
        self.obrazec.qpos[:] = qpos
        mj.mj_forward(self.model, self.obrazec)
        self.cam.lookat[:] = [(data.qpos[0] + qpos[0]) / 2, (data.qpos[1] + qpos[1]) / 2, 0.65]
        self.r.update_scene(data, self.cam)
        s = self.r.scene
        n = s.ngeom
        mj.mjv_addGeoms(self.model, self.obrazec, self.opt, self.pert, mj.mjtCatBit.mjCAT_DYNAMIC.value, s)
        for i in range(n, s.ngeom):
            s.geoms[i].rgba[:] = (0.2, 0.75, 0.45, 0.35)
        self.f.stdin.write(self.r.render().tobytes())

    def konec(self):
        self.f.stdin.close()
        if self.f.wait():
            raise RuntimeError("ffmpeg остановился с ошибкой")


def odno(run, imya, rolik):
    """Проигрывает движение и возвращает (секунд до падения или None, ошибка в см, уход с места в см).
    Падением считается и то, что робота унесло дальше UNOS метров от образца."""
    run.motion_name = imya
    ob, dlina = run.obs_builder, run.motions.length(imya)
    with open(os.devnull, "w") as t, contextlib.redirect_stdout(t):
        run.reset_to(0)
        upal, osh = None, []
        for i in range(dlina - 1):
            run.step_once()
            ref = run.motions.frame(imya, run.frame)
            m = ob.termination_metrics(run.data, ref)
            dal = np.linalg.norm(run.data.qpos[:2] - ref["qpos"][:2])
            if upal is None and (run.terminated_at is not None or m["anchor_pos_z"] > 0.25 or m["anchor_ori"] > 0.8 or dal > UNOS or not np.isfinite(dal)):
                upal = (i + 1) * run.dt_control
            osh.append(np.linalg.norm(ob.reanchored_reference(run.data, ref) - run.data.xpos[ob.body_ids], axis=1).mean())
            if rolik and i % KADR == 0:
                rolik.kadr(run.data, ref["qpos"][:run.model.nq])
            if not np.isfinite(run.data.qpos).all():
                upal = upal or (i + 1) * run.dt_control
                break
    uhod = np.linalg.norm(run.data.qpos[:2] - ref["qpos"][:2])
    return upal, 100 * float(np.mean(osh)), 100 * float(uhod)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("repo")
    ap.add_argument("politika", type=Path)
    ap.add_argument("kuda", type=Path)
    ap.add_argument("--video", action="store_true")
    ap.add_argument("--imya", default="AgiBot X2 Ultra")
    a = ap.parse_args()
    a.kuda.mkdir(parents=True, exist_ok=True)
    run = runner(a.repo, a.politika)
    rolik = None
    if a.video:
        try:
            rolik = Rolik(run.model)
            (a.kuda / "video").mkdir(exist_ok=True)
        except Exception as e:  # без видео проверка всё равно полезна
            print("Видео не получится:", e)
            rolik = None
    itog = []
    for imya in run.motions.names:
        if rolik:
            try:
                rolik.nachat(a.kuda / "video" / f"{imya}.mp4")
                r = odno(run, imya, rolik)
                rolik.konec()
            except Exception as e:
                print(f"Видео остановлено на {imya}:", e)
                rolik = None
                r = odno(run, imya, None)
        else:
            r = odno(run, imya, None)
        itog.append((imya, *r))
        print(f"  {imya:<16}" + ("выдержал" if r[0] is None else f"упал на {r[0]:.1f} с") + f", ошибка {r[1]:.1f} см", flush=True)
    upali = [x for x in itog if x[1] is not None]
    s = [f"{a.imya}, проверка в симуляции: {len(itog) - len(upali)} из {len(itog)} движений выдержал до конца",
         f"Средняя ошибка положения частей тела: {np.mean([x[2] for x in itog]):.1f} см", "",
         f"{'движение':<18}{'итог':<18}{'ошибка, см':>12}{'ушёл с места, см':>19}"]
    for imya, upal, osh, uhod in sorted(itog, key=lambda x: (x[1] is None, x[0])):
        s.append(f"{imya:<18}{'выдержал' if upal is None else f'упал на {upal:.1f} с':<18}{osh:>12.1f}{uhod:>19.0f}")
    (a.kuda / "proverka.txt").write_text("\n".join(s) + "\n", encoding="utf-8")
    print("\n".join(s[:2]))


if __name__ == "__main__":
    main()
