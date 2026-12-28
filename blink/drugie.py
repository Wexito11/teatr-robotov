"""EngineAI T800, Booster T1 и Noetix Bumi: модель для обучения из моделей комплекта (models/).

В моделях комплекта есть звенья, массы и суставы, но нет форм столкновений: они здесь.
T800 и T1 — формы из официальных файлов MuJoCo производителей. У Bumi официальные формы — это сетки,
поэтому стопа и звенья заменены коробками и шарами по размерам тех же сеток.
Звенья и суставы получают имена как у Unitree: так их ждёт BlinkMimic. Настоящие имена сохраняются в imena_sustavov.txt.
"""
import re
import xml.etree.ElementTree as ET

FAYLY = {"t800": "engineai_t800", "t1": "booster_t1_23dof", "bumi": "noetix_bumi"}   # имя в models/ и motions/


def _t800(n: str) -> str:
    n = re.sub(r"^(LINK_|J\d\d_)", "", n).lower()
    m = re.fullmatch(r"(.+)_([lr])", n)
    if m:
        n = {"l": "left_", "r": "right_"}[m[2]] + m[1]
    return {"base": "pelvis", "waist_yaw": "torso", "torso_yaw": "waist_yaw"}.get(n, n).replace("knee_pitch", "knee").replace("elbow_pitch", "elbow")


def _t1(n: str) -> str:
    n = re.sub(r"_(link|joint)$", "", n).replace("aahead", "head")
    return {"trunk": "torso"}.get(n, n).replace("knee_pitch", "knee").replace("elbow_pitch", "elbow")


def _bumi(n: str, sustav: bool) -> str:
    n = re.sub(r"_(link|joint)$", "", n)
    n = re.sub(r"^r_", "right_", re.sub(r"^l_", "left_", n)).replace("_leg_", "_hip_").replace("_arm_", "_shoulder_")
    if not sustav:
        n = {"base": "pelvis", "waist_yaw": "torso"}.get(n, n)
    return n.replace("knee_pitch", "knee").replace("elbow_pitch", "elbow")


def imya(robot: str, n: str, sustav: bool) -> str:
    n = {"t800": lambda: _t800(n), "t1": lambda: _t1(n), "bumi": lambda: _bumi(n, sustav)}[robot]()
    return n if n == "pelvis" else n + ("_joint" if sustav else "_link")


def _para(zveno: str, *formy: tuple) -> dict:
    """Одинаковые формы для левой и правой стороны; у правой координата y с обратным знаком."""
    zerk = lambda pos: " ".join(p if i != 1 else f"{-float(p):g}" for i, p in enumerate(pos.split()))  # noqa: E731
    prav = [(t, s, zerk(p), *(re.sub(r"^(\S+) (\S+) (\S+) (\S+)$", lambda m: f"{m[1]} {-float(m[2]):g} {m[3]} {-float(m[4]):g}", q) for q in k)) for t, s, p, *k in formy]
    return {f"left_{zveno}": list(formy), f"right_{zveno}": prav}


# звено: (форма, размер, положение, поворот); кости и коробки задаёт производитель
FORMY = {
    "t800": {
        "pelvis": [("sphere", "0.09", "-0.01 0 0.01")],
        "torso_link": [("box", "0.09 0.10 0.07", "-0.007 -0.001 0.075"), ("box", "0.11 0.14 0.095", "-0.007 -0.001 0.25")],
        "head_yaw_link": [("sphere", "0.09", "0.018 0 0.08")],
        **_para("hip_pitch_link", ("cylinder", "0.062 0.08", "0 0.04 -0.10", "1 0 1 0")),
        **_para("hip_yaw_link", ("box", "0.06 0.06 0.11", "0 0.002 -0.10")),
        **_para("knee_link", ("sphere", "0.08", "0 0 0"), ("box", "0.05 0.05 0.14", "-0.02 0 -0.25")),
        **_para("ankle_roll_link", ("box", "0.057 0.055 0.01", "0.1 0.00166 -0.054"), ("box", "0.03 0.05 0.01", "-0.053 0.00166 -0.054"),
                ("box", "0.018 0.05 0.01", "-0.092 0.00166 -0.045", "0.956 0 0.292 0")),
        **_para("shoulder_roll_link", ("cylinder", "0.042 0.06", "0 0 0", "1 0 1 0")),
        **_para("shoulder_yaw_link", ("cylinder", "0.042 0.06", "0 0 -0.04")),
        **_para("elbow_link", ("sphere", "0.05", "0 0 0")),
        **_para("elbow_yaw_link", ("box", "0.035 0.035 0.08", "0.014 0.005 -0.05", "0.988 0.011 -0.087 0.130"),
                ("sphere", "0.05", "0.055436 0.0034855 -0.1922215")),
    },
    "t1": {
        "torso_link": [("box", "0.085 0.09 0.145", "0.06 0 0.12")],
        "head_pitch_link": [("sphere", "0.08", "0.01 0 0.11")],
        "waist_yaw_link": [("cylinder", "0.06 0.05", "0 0 0", "0.707105 0.707108 0 0")],
        **_para("shoulder_pitch_link", ("cylinder", "0.03 0.035", "0 0.047 0", "0.707105 0 0.707108 0")),
        **_para("elbow_link", ("cylinder", "0.03 0.095", "0 0.07 0", "0.707105 0.707108 0 0")),
        **_para("elbow_yaw_link", ("cylinder", "0.029 0.065", "0 0.12 0", "0.707105 0.707108 0 0"), ("sphere", "0.031", "0 0.216 0")),
        **_para("hip_pitch_link", ("cylinder", "0.045 0.0425", "-0.002 0 -0.02", "0.707105 0 0.707108 0")),
        **_para("hip_roll_link", ("cylinder", "0.045 0.04", "0 0 -0.11")),
        **_para("hip_yaw_link", ("cylinder", "0.055 0.045", "-0.015 0 -0.135", "0.707105 0.707108 0 0")),
        **_para("knee_link", ("box", "0.05 0.04 0.07", "0 0 -0.15")),
        **_para("ankle_roll_link", ("box", "0.112434 0.05 0.02183", "0.0101079 0 -0.0214208")),
    },
    "bumi": {
        "torso_link": [("box", "0.08 0.095 0.075", "-0.005 0 0.125"), ("sphere", "0.085", "-0.005 0 0.29")],
        **_para("elbow_link", ("sphere", "0.033", "0 0 -0.02"), ("sphere", "0.033", "0 0 -0.15")),
        **_para("hip_pitch_link", ("sphere", "0.052", "0 0 -0.05")),
        **_para("knee_link", ("sphere", "0.045", "0.005 0 0"), ("box", "0.035 0.04 0.06", "0.005 0 -0.12")),
        # подошва скруглена по краям: коробка чуть короче самой стопы
        **_para("ankle_roll_link", ("box", "0.086 0.0385 0.0125", "0.0225 0 -0.0391")),
    },
}
TRENIE = {"t800": {}, "t1": {}, "bumi": {"damping": "0.001", "frictionloss": "0.1"}}   # в суставах, из официальных моделей


def model(put_xml: str, robot: str) -> tuple[str, dict[str, str]]:
    """Возвращает MJCF для BlinkMimic и словарь «новое имя сустава → имя у производителя»."""
    root = ET.parse(put_xml).getroot()
    cveta = {m.get("name"): m.get("rgba") for m in root.find("asset").findall("material")}
    novy = ET.Element("mujoco", model=robot)
    ET.SubElement(novy, "compiler", angle="radian", meshdir="assets", autolimits="true")
    asset = ET.SubElement(novy, "asset")
    for m in root.find("asset").findall("mesh"):
        asset.append(m)
    telo = root.find("worldbody").find("body")
    imena, formy = {}, dict(FORMY[robot])
    for b in telo.iter("body"):
        b.set("name", imya(robot, b.get("name"), False))
        fj = b.find("freejoint")
        if fj is not None:
            fj.set("name", "floating_base_joint")
        for j in b.findall("joint"):
            staroe = j.get("name")
            j.set("name", imya(robot, staroe, True))
            imena[j.get("name")] = staroe
            j.attrib.pop("damping", None)
            j.attrib.update(TRENIE[robot])
        for g in b.findall("geom"):
            g.set("group", "2")
            g.set("rgba", cveta.get(g.attrib.pop("material", ""), "0.7 0.7 0.7 1"))
        mesto = max(i for i, e in enumerate(b) if e.tag in ("inertial", "joint", "freejoint", "geom")) + 1
        for i, (t, razmer, pos, *q) in enumerate(formy.pop(b.get("name"), []), 1):
            a = {"name": f"{b.get('name').removesuffix('_link')}{i}_collision", "type": t, "size": razmer, "pos": pos,
                 "group": "3", "density": "0", "rgba": "0.7 0.7 0.7 1"}
            if q:
                a["quat"] = q[0]
            b.insert(mesto, ET.Element("geom", a))
            mesto += 1
    assert not formy, f"{robot}: в модели нет звеньев {list(formy)}"
    assert telo.find("freejoint") is not None, f"{robot}: у корпуса нет свободного сустава"
    ET.SubElement(novy, "worldbody").append(telo)
    ET.indent(novy)
    return ET.tostring(novy, encoding="unicode") + "\n", imena
