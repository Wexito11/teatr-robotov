"""Движения AgiBot X2 или Unitree G1 из CSV в формат, на котором учит loco-mujoco-real.

  python dvizheniya.py <папка с CSV> <файл с именами суставов> <куда сохранить> [X2UltraReal или G1Real]

Запускает oblako.sh на сервере. Каждое движение проигрывается один раз в модели робота,
чтобы записать положения всех частей тела: по ним потом считается точность.
"""
import sys
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

FPS = 30.0
ENV = sys.argv[4] if len(sys.argv) > 4 else "X2UltraReal"


def proizvodnaya(x, dt):
    v = np.zeros_like(x)
    v[1:-1] = (x[2:] - x[:-2]) / (2 * dt)
    v[0], v[-1] = v[1], v[-2]
    return v


def sostoyaniya(csv, stolbcy):
    """qpos и qvel в порядке MuJoCo: корпус (x y z, w x y z), затем суставы модели."""
    a = np.loadtxt(csv, delimiter=",", ndmin=2)
    dt, rot = 1.0 / FPS, Rotation.from_quat(a[:, 3:7])  # в CSV кватернион x y z w
    q = rot.as_quat()
    q *= np.where(np.cumprod(np.r_[1.0, np.sign(np.sum(q[1:] * q[:-1], axis=1))]) < 0, -1.0, 1.0)[:, None]
    qpos = np.column_stack([a[:, :3], q[:, 3], q[:, :3], a[:, 7:][:, stolbcy]])
    qvel = np.zeros((len(a), qpos.shape[1] - 1))
    qvel[:, :3] = proizvodnaya(qpos[:, :3], dt)
    # угловая скорость корпуса в осях самого корпуса, так её хранит MuJoCo
    qvel[1:-1, 3:6] = (rot[:-2].inv() * rot[2:]).as_rotvec() / (2 * dt)
    qvel[0, 3:6], qvel[-1, 3:6] = qvel[1, 3:6], qvel[-2, 3:6]
    qvel[:, 6:] = proizvodnaya(qpos[:, 7:], dt)
    return qpos, qvel


def main():
    papka, sustavy, kuda = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    import jax.numpy as jnp
    import mujoco
    import lmj_real  # noqa: F401  добавляет модели X2UltraReal и G1Real
    from loco_mujoco import LocoEnv
    from loco_mujoco.core.trajectory import Trajectory, TrajectoryData, TrajectoryInfo, TrajectoryModel
    from loco_mujoco.datasets.humanoids.LAFAN1.load import extend_motion
    from loco_mujoco.smpl.retargeting import load_robot_conf_file

    conf = load_robot_conf_file(ENV)
    model = LocoEnv.registered_envs[ENV](th_params=dict(random_start=False, fixed_start_conf=(0, 0)),
                                         print_obs_summary=False)._model
    imena = [mujoco.mj_id2name(model, mujoco.mjtObj.mjOBJ_JOINT, i) for i in range(model.njnt)]
    v_csv = sustavy.read_text().split()
    net = [n for n in imena[1:] if n not in v_csv]
    if net:
        raise SystemExit(f"В движениях нет суставов {net}")
    stolbcy = [v_csv.index(n) for n in imena[1:]]  # у X2 голова в CSV есть, а в этой модели закреплена
    kuda.mkdir(parents=True, exist_ok=True)
    spisok = sorted(papka.glob("*.csv"))
    kadrov = 0
    for i, csv in enumerate(spisok, 1):
        out = kuda / f"{csv.stem}.lmj.npz"
        if not out.exists() or out.stat().st_mtime < csv.stat().st_mtime:
            qpos, qvel = sostoyaniya(csv, stolbcy)
            info = TrajectoryInfo(joint_names=imena, frequency=FPS,
                                  model=TrajectoryModel(njnt=model.njnt, jnt_type=jnp.array(model.jnt_type)))
            data = TrajectoryData(qpos=jnp.array(qpos), qvel=jnp.array(qvel), split_points=jnp.array([0, len(qpos)]))
            t = extend_motion(ENV, conf, Trajectory(info=info, data=data), replace_qvel_with_finite_diff=False)
            vrem = kuda / f"vrem_{csv.stem}.npz"
            t.save(str(vrem))
            vrem.replace(out)
        n = int(np.load(out, allow_pickle=True)["qpos"].shape[0])
        kadrov += n
        print(f"[{i}/{len(spisok)}] {csv.stem}: {n / 50:.1f} с", flush=True)
    print(f"Движений {len(spisok)}, всего {kadrov / 50:.0f} с")


if __name__ == "__main__":
    main()
