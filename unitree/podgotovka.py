#!/usr/bin/env python3
"""Подключает Unitree R1 или H2 к BlinkMimic.

    python podgotovka.py <папка blinkmimic> <папка unitree_rl_mjlab> <r1|h2>
"""
import re
import shutil
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent


def pravka(p: Path, old: str, new: str) -> None:
    s = p.read_text(encoding="utf-8")
    if new in s:
        return
    assert s.count(old) == 1, f"{p.name}: место для правки не найдено, код BlinkMimic изменился"
    p.write_text(s.replace(old, new), encoding="utf-8")


def model(xml: str) -> str:
    """Официальная модель для обучения: без датчиков (не нужны и замедляют) и с цветом у форм столкновений."""
    xml = re.sub(r"\s*<sensor>.*?</sensor>", "", xml, flags=re.S)
    return re.sub(r'<geom (?![^>]*rgba=)([^>]*class="collision")', r'<geom rgba="0.7 0.7 0.7 1" \1', xml)


def main() -> None:
    blink, mjl, robot = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
    assert robot in ("r1", "h2"), "робот: r1 или h2"
    paket = blink / "src" / "blinkmimic"
    shutil.copy(KIT / "unitree" / "roboty.py", paket / "teatr_roboty.py")
    (paket / robot).mkdir(exist_ok=True)
    (paket / robot / "__init__.py").write_text("")
    (paket / robot / f"{robot}_constants.py").write_text(f'from blinkmimic.teatr_roboty import sdelat\n\nSPEC = sdelat("{robot}")\n')
    src, dst = mjl / "src" / "assets" / "robots" / f"unitree_{robot}" / "xmls", blink / "data" / f"{robot}_description"
    shutil.copytree(src / "assets", dst / "assets", dirs_exist_ok=True)
    (dst / f"{robot}.xml").write_text(model((src / f"{robot}.xml").read_text(encoding="utf-8")), encoding="utf-8")
    shutil.copy(KIT / "motions" / "joints" / f"unitree_{robot}.txt", dst / "stolbtsy.txt")
    # стопы для награды за касание пола были прописаны только для G1
    pravka(paket / "train.py",
           'FEET = [robot.tracked_bodies.index(b) for b in ("left_ankle_roll_link", "right_ankle_roll_link")] if robot.name == "g1" else []\n',
           'FEET = [robot.tracked_bodies.index(b) for b in getattr(robot, "feet", ("left_ankle_roll_link", "right_ankle_roll_link"))]\n'
           "import blinkmimic.mdp as _mdp\n"
           '_mdp.CONTACT_Z = getattr(robot, "contact_z", _mdp.CONTACT_Z)\n')
    print(f"Модель {robot.upper()} подключена.")


if __name__ == "__main__":
    main()
