"""Unitree R1 и H2, EngineAI T800, Booster T1 и Noetix Bumi для BlinkMimic: одна политика на все движения спектакля.

podgotovka.py копирует этот файл в blinkmimic/ и делает рядом пакет выбранного робота.
Моторы (жёсткость, демпфирование, предел момента) и исходная поза взяты из официального кода обучения производителей:
  R1, H2  unitree_rl_mjlab 9a8e131, src/assets/robots/unitree_<робот>/<робот>_constants.py. Те же значения стоят
          в программах запуска Unitree: deploy/robots/<робот>/config/policy/velocity/v0/params/deploy.yaml
  T800    engineai_rl_lab c53f7ec, tasks/tracking/robots/t800.py
  T1      booster_train 83037fd, assets/robots/booster_t1.py и actuator.py
  Bumi    noetix_bumi_lab 2454535, assets/robots/bumi/bumi.py
Производители при обучении ещё добавляют задержку команд, здесь её нет: эти политики только для симуляции.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass

import mujoco
import numpy as np
from mjlab.actuator import BuiltinPositionActuatorCfg
from mjlab.entity import EntityArticulationInfoCfg, EntityCfg

from blinkmimic.robot import MotionArrays, RobotSpec

DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data")
ARMATURE = 0.01

ROBOTY = {
    "r1": {
        "vysota": 0.76,
        # суставы: (жёсткость, демпфирование, предел момента)
        "motory": {
            r".*_hip_(pitch|roll|yaw)_joint|.*_knee_joint": (100.0, 2.0, 60.0),
            r".*_ankle_(pitch|roll)_joint": (40.0, 2.0, 50.0),
            r"waist_.*": (100.0, 2.0, 60.0),
            r".*_shoulder_(pitch|roll)_joint": (40.0, 2.0, 60.0),
            r".*_shoulder_yaw_joint|.*_elbow_joint|.*_wrist_roll_joint": (20.0, 1.0, 33.0),
        },
        "poza": {".*_hip_pitch_joint": -0.1, ".*_knee_joint": 0.3, ".*_ankle_pitch_joint": -0.2},
        "stopa": "ankle_roll_link",
        "podoshva": 0.055,  # от сустава стопы до подошвы, м
        "ruka": ("shoulder_roll_link", "elbow_link", "wrist_roll_link"),
    },
    "h2": {
        "vysota": 1.03,
        "motory": {
            r".*_hip_(pitch|roll|yaw)_joint|.*_knee_joint": (200.0, 4.0, 360.0),
            r".*_ankle_roll_joint": (40.0, 2.0, 19.0),
            r".*_ankle_pitch_joint": (40.0, 2.0, 66.0),
            r"waist_.*": (150.0, 3.0, 120.0),
            r".*_shoulder_(pitch|roll|yaw)_joint|.*_elbow_joint|.*_wrist_roll_joint": (40.0, 2.0, 54.0),
            r".*_wrist_(pitch|yaw)_joint": (20.0, 1.0, 25.0),
        },
        "poza": {".*_hip_pitch_joint": -0.25, ".*_knee_joint": 0.5, ".*_ankle_pitch_joint": -0.25},
        "stopa": "ankle_pitch_link",  # у H2 последний сустав ноги — тангаж стопы
        "podoshva": 0.0543,
        "ruka": ("shoulder_roll_link", "elbow_link", "wrist_yaw_link"),
    },
    # дальше четвёртое число — инерция ротора мотора, пятое, если есть, — размах действий политики
    "t800": {
        "vysota": 1.06,
        "motory": {
            r".*_hip_pitch_joint|.*_knee_joint": (180.0, 5.0, 394.25, 0.2427264),
            r".*_hip_roll_joint": (100.0, 3.0, 370.0, 0.14110848),
            r".*_hip_yaw_joint|waist_yaw_joint": (100.0, 3.0, 222.0, 0.0448737),
            r".*_ankle_(pitch|roll)_joint": (40.0, 2.0, 160.0, 0.0354625),
            r".*_shoulder_(pitch|roll|yaw)_joint|.*_elbow_joint": (50.0, 0.3, 160.0, 0.0354625),
            r".*_elbow_yaw_joint|head_(pitch|yaw)_joint": (50.0, 0.3, 52.0, 0.00671625),
        },
        "poza": {".*_hip_pitch_joint": -0.06, ".*_knee_joint": 0.12, ".*_ankle_pitch_joint": -0.06,
                 "left_shoulder_roll_joint": 0.15, "right_shoulder_roll_joint": -0.15, ".*_elbow_joint": -0.25},
        "stopa": "ankle_roll_link",
        "podoshva": 0.064,
        "ruka": ("shoulder_roll_link", "elbow_link", "elbow_yaw_link"),
    },
    "t1": {
        "vysota": 0.70,
        "motory": {
            r"head_(pitch|yaw)_joint": (1.137, 0.1357, 7.0, 0.0018, 0.25),
            r".*_shoulder_(pitch|roll)_joint|.*_elbow_joint": (17.846, 2.1302, 38.3, 0.0282528, 0.5),
            r".*_elbow_yaw_joint": (17.846, 2.1302, 38.3, 0.0282528, 0.7),
            r"waist_yaw_joint": (30.201, 3.6050, 68.0, 0.0478125, 0.16),
            r".*_hip_yaw_joint": (30.201, 3.6050, 68.0, 0.0478125, 0.28),
            r".*_hip_roll_joint": (30.201, 3.6050, 68.0, 0.0478125, 0.35),
            r".*_hip_pitch_joint": (33.093, 3.9502, 98.8, 0.0523908, 0.35),
            r".*_knee_joint": (40.174, 4.7954, 130.5, 0.0636012, 0.3),
            r".*_ankle_pitch_joint": (42.896, 5.1203, 73.1, 0.0679104, 0.17),
            r".*_ankle_roll_joint": (12.869, 1.5361, 17.2, 0.02037312, 0.28),
        },
        "poza": {".*_shoulder_pitch_joint": 0.2, "left_shoulder_roll_joint": -1.3, "right_shoulder_roll_joint": 1.3,
                 "left_elbow_yaw_joint": -0.5, "right_elbow_yaw_joint": 0.5,
                 ".*_hip_pitch_joint": -0.2, ".*_knee_joint": 0.4, ".*_ankle_pitch_joint": -0.2},
        "stopa": "ankle_roll_link",
        "podoshva": 0.04325,
        "ruka": ("shoulder_roll_link", "elbow_link", "elbow_yaw_link"),
        "koren": "torso_link", "tulovische": "waist_yaw_link",   # у T1 корпус — это туловище, а таз висит на суставе поясницы
    },
    "bumi": {
        "vysota": 0.65,
        "motory": {
            r".*_hip_pitch_joint": (60.0, 3.0, 60.0, 0.007642512),
            r".*_hip_roll_joint": (60.0, 3.0, 27.0, 0.007642512),
            r".*_hip_yaw_joint": (60.0, 2.5, 27.0, 0.001860625),
            r".*_knee_joint": (45.0, 2.0, 60.0, 0.007642512),
            r".*_ankle_(pitch|roll)_joint": (10.0, 0.5, 13.0, 0.01),
            r"waist_yaw_joint": (53.0, 3.4, 27.0, 0.0045024),
            r".*_shoulder_(pitch|roll|yaw)_joint|.*_elbow_joint": (12.0, 0.4, 5.5, 0.001),
        },
        "poza": {".*_hip_pitch_joint": -0.1495, ".*_knee_joint": 0.3215, ".*_ankle_pitch_joint": -0.1720,
                 "left_shoulder_roll_joint": 0.3, "right_shoulder_roll_joint": -0.3},
        "stopa": "ankle_roll_link",
        "podoshva": 0.0516,
        "ruka": ("shoulder_roll_link", "shoulder_yaw_link", "elbow_link"),
    },
}
RUKI = {".*_shoulder_pitch_joint": 0.35, ".*_elbow_joint": 0.87, "left_shoulder_roll_joint": 0.18, "right_shoulder_roll_joint": -0.18}


@dataclass(frozen=True)
class TeatrSpec(RobotSpec):
    feet: tuple[str, ...] = ()
    contact_z: float = 0.045
    """Высота сустава стопы, ниже которой стопа считается стоящей на полу."""


def _motor(name: str, robot: str) -> tuple[float, float, float, float, float]:
    """жёсткость, демпфирование, предел момента, инерция ротора, доля предела на единицу действия"""
    est = [v for p, v in ROBOTY[robot]["motory"].items() if re.fullmatch(p, name)]
    assert len(est) == 1, f"{robot}: для сустава {name} подходит моторов: {len(est)}"
    return (*est[0], *(ARMATURE, 0.25)[len(est[0]) - 3 :])


def sdelat(robot: str) -> TeatrSpec:
    d = ROBOTY[robot]
    papka = os.path.join(DATA, f"{robot}_description")
    mjcf = os.path.join(papka, f"{robot}.xml")
    m = mujoco.MjModel.from_xml_path(mjcf)
    sustavy = tuple(m.joint(j).name for j in range(m.njnt) if m.jnt_type[j] != mujoco.mjtJoint.mjJNT_FREE)
    stolbtsy = open(os.path.join(papka, "stolbtsy.txt"), encoding="utf-8").read().split()
    nuzhny = [stolbtsy.index(n) for n in sustavy]  # у R1 и H2 в CSV есть ещё суставы головы: в модели Unitree для обучения она закреплена
    motory = {n: _motor(n, robot) for n in sustavy}
    poza = {**d["poza"], **(RUKI if robot in ("r1", "h2") else {})}
    koren, tulovische = d.get("koren", "pelvis"), d.get("tulovische", "torso_link")
    storona = lambda s: [f"{s}_{x}" for x in ("hip_roll_link", "knee_link", d["stopa"])]  # noqa: E731
    ruka = lambda s: [f"{s}_{x}" for x in d["ruka"]]  # noqa: E731

    def spec() -> mujoco.MjSpec:
        s = mujoco.MjSpec.from_file(mjcf)
        for g in s.geoms:  # как у G1 в BlinkMimic: робот касается пола, но не самого себя
            if g.contype or g.conaffinity:
                g.contype, g.conaffinity = 0, 1
        return s

    def cfg() -> EntityCfg:
        act = tuple(
            BuiltinPositionActuatorCfg(target_names_expr=(n,), stiffness=kp, damping=kd, effort_limit=e, armature=arm)
            for n, (kp, kd, e, arm, _) in motory.items()
        )
        return EntityCfg(
            init_state=EntityCfg.InitialStateCfg(pos=(0.0, 0.0, d["vysota"]), joint_pos=poza, joint_vel={".*": 0.0}),
            spec_fn=spec,
            articulation=EntityArticulationInfoCfg(actuators=act, soft_joint_pos_limit_factor=0.9),
        )

    def zagruzit(path: str) -> MotionArrays:
        raw = np.loadtxt(path, delimiter=",")
        assert raw.shape[1] == 7 + len(stolbtsy), f"{path}: столбцов {raw.shape[1]}, а нужно {7 + len(stolbtsy)}"
        return raw[:, :3], raw[:, [6, 3, 4, 5]], raw[:, 7:][:, nuzhny], 30.0

    return TeatrSpec(
        name=robot,
        mjcf_path=mjcf,
        joint_names=sustavy,
        tracked_bodies=(koren, *storona("left"), *storona("right"), tulovische, *ruka("left"), *ruka("right")),
        default_joint_pos=poza,
        action_scale={n: k * e / kp for n, (kp, _, e, _, k) in motory.items()},
        com_body="torso_link",
        com_range=((-0.025, 0.025), (-0.05, 0.05), (-0.05, 0.05)),
        robot_cfg=cfg,
        motion_dir=papka,
        motion_glob="*.csv",
        load_motion=zagruzit,
        feet=(f"left_{d['stopa']}", f"right_{d['stopa']}"),
        contact_z=d["podoshva"] + 0.01,
    )
