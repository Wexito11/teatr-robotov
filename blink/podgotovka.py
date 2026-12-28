#!/usr/bin/env python3
"""Подключает к BlinkMimic робота спектакля: Unitree R1 или H2, EngineAI T800, Booster T1, Noetix Bumi.

    python podgotovka.py <папка blinkmimic> <папка unitree_rl_mjlab> <r1|h2|t800|t1|bumi>

Папка unitree_rl_mjlab нужна только для R1 и H2: их модели берутся оттуда, остальные — из models/ комплекта.
"""
import re
import shutil
import sys
from pathlib import Path

import drugie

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
    assert robot in ("r1", "h2", *drugie.FAYLY), "робот: r1, h2, t800, t1 или bumi"
    paket = blink / "src" / "blinkmimic"
    shutil.copy(KIT / "blink" / "roboty.py", paket / "teatr_roboty.py")
    (paket / robot).mkdir(exist_ok=True)
    (paket / robot / "__init__.py").write_text("")
    (paket / robot / f"{robot}_constants.py").write_text(f'from blinkmimic.teatr_roboty import sdelat\n\nSPEC = sdelat("{robot}")\n')
    dst = blink / "data" / f"{robot}_description"
    if robot in drugie.FAYLY:
        fayl = drugie.FAYLY[robot]
        shutil.copytree(KIT / "models" / "meshes" / fayl, dst / "assets", dirs_exist_ok=True)
        xml, imena = drugie.model(str(KIT / "models" / f"{fayl}.xml"), robot)
        kak = {staroe: novoe for novoe, staroe in imena.items()}
        stolbtsy = [kak[n] for n in (KIT / "motions" / "joints" / f"{fayl}.txt").read_text().split()]
        (dst / f"{robot}.xml").write_text(xml, encoding="utf-8")
        (dst / "stolbtsy.txt").write_text("\n".join(stolbtsy) + "\n")
        (dst / "imena_sustavov.txt").write_text("".join(f"{n} {s}\n" for n, s in imena.items()))
    else:
        src = mjl / "src" / "assets" / "robots" / f"unitree_{robot}" / "xmls"
        shutil.copytree(src / "assets", dst / "assets", dirs_exist_ok=True)
        (dst / f"{robot}.xml").write_text(model((src / f"{robot}.xml").read_text(encoding="utf-8")), encoding="utf-8")
        shutil.copy(KIT / "motions" / "joints" / f"unitree_{robot}.txt", dst / "stolbtsy.txt")
    # стопы для награды за касание пола были прописаны только для G1
    pravka(paket / "train.py",
           'FEET = [robot.tracked_bodies.index(b) for b in ("left_ankle_roll_link", "right_ankle_roll_link")] if robot.name == "g1" else []\n',
           'FEET = [robot.tracked_bodies.index(b) for b in getattr(robot, "feet", ("left_ankle_roll_link", "right_ankle_roll_link"))]\n'
           "import blinkmimic.mdp as _mdp\n"
           '_mdp.CONTACT_Z = getattr(robot, "contact_z", _mdp.CONTACT_Z)\n')
    # в видео у полупрозрачного образца не рисовать невидимые формы столкновений
    pravka(blink / "tools" / "render.py", "    scene = \"\"\"\n    <light pos",
           "    ghost = re.sub(r'<geom [^>]*collision[^>]*/>', '', ghost)\n    scene = \"\"\"\n    <light pos")
    print(f"Модель {robot.upper()} подключена.")


if __name__ == "__main__":
    main()
