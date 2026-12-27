"""Unitree R1 и H2 для BlinkMimic: одна политика на все движения спектакля.

podgotovka.py копирует этот файл в blinkmimic/ и делает рядом пакеты r1 и h2.
Моторы (жёсткость, демпфирование, предел момента) и исходная поза взяты из официального кода обучения Unitree
unitree_rl_mjlab 9a8e131 (src/assets/robots/unitree_<робот>/<робот>_constants.py). Те же значения стоят
в программах запуска Unitree: deploy/robots/<робот>/config/policy/velocity/v0/params/deploy.yaml.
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
        "kist": "wrist_roll_link",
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
        "kist": "wrist_yaw_link",
    },
}
RUKI = {".*_shoulder_pitch_joint": 0.35, ".*_elbow_joint": 0.87, "left_shoulder_roll_joint": 0.18, "right_shoulder_roll_joint": -0.18}


@dataclass(frozen=True)
class TeatrSpec(RobotSpec):
    feet: tuple[str, ...] = ()
    contact_z: float = 0.045
    """Высота сустава стопы, ниже которой стопа считается стоящей на полу."""


def _motor(name: str, robot: str) -> tuple[float, float, float]:
    est = [v for p, v in ROBOTY[robot]["motory"].items() if re.fullmatch(p, name)]
    assert len(est) == 1, f"{robot}: для сустава {name} подходит моторов: {len(est)}"
    return est[0]


def sdelat(robot: str) -> TeatrSpec:
    d = ROBOTY[robot]
    papka = os.path.join(DATA, f"{robot}_description")
    mjcf = os.path.join(papka, f"{robot}.xml")
    m = mujoco.MjModel.from_xml_path(mjcf)
    sustavy = tuple(m.joint(j).name for j in range(m.njnt) if m.jnt_type[j] != mujoco.mjtJoint.mjJNT_FREE)
    stolbtsy = open(os.path.join(papka, "stolbtsy.txt"), encoding="utf-8").read().split()
    nuzhny = [stolbtsy.index(n) for n in sustavy]  # в CSV есть ещё суставы головы: в модели Unitree для обучения она закреплена
    motory = {n: _motor(n, robot) for n in sustavy}
    poza = {**d["poza"], **RUKI}
    storona = lambda s: [f"{s}_{x}" for x in ("hip_roll_link", "knee_link", d["stopa"])]  # noqa: E731
    ruka = lambda s: [f"{s}_{x}" for x in ("shoulder_roll_link", "elbow_link", d["kist"])]  # noqa: E731

    def spec() -> mujoco.MjSpec:
        s = mujoco.MjSpec.from_file(mjcf)
        for g in s.geoms:  # как у G1 в BlinkMimic: робот касается пола, но не самого себя
            if g.contype or g.conaffinity:
                g.contype, g.conaffinity = 0, 1
        return s

    def cfg() -> EntityCfg:
        act = tuple(
            BuiltinPositionActuatorCfg(target_names_expr=(n,), stiffness=kp, damping=kd, effort_limit=e, armature=ARMATURE)
            for n, (kp, kd, e) in motory.items()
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
        tracked_bodies=("pelvis", *storona("left"), *storona("right"), "torso_link", *ruka("left"), *ruka("right")),
        default_joint_pos=poza,
        action_scale={n: 0.25 * e / kp for n, (kp, _, e) in motory.items()},
        com_body="torso_link",
        com_range=((-0.025, 0.025), (-0.05, 0.05), (-0.05, 0.05)),
        robot_cfg=cfg,
        motion_dir=papka,
        motion_glob="*.csv",
        load_motion=zagruzit,
        feet=(f"left_{d['stopa']}", f"right_{d['stopa']}"),
        contact_z=d["podoshva"] + 0.01,
    )
