#!/usr/bin/env python3
"""Камера над сценой: показывает, где стоят роботы, и предупреждает, если они сближаются или идут к зрителям.

Роботам программа ничего не отправляет: «СТОП» видит и слышит человек у пульта.

  bash kamera.sh proverka --okno           # проверка на нарисованном видео, камера не нужна. Без --okno только текст
  bash kamera.sh kalibrovka 0              # один раз для каждой камеры: показать ей доску из docs/metki.pdf
  bash kamera.sh mesto 0 --shirina 9 --glubina 6    # когда камера повешена и метки 1–4 лежат на полу
  bash kamera.sh smotret 0                 # карта сцены. Две камеры: smotret 0 2
  bash kamera.sh vysota x2_1 1.45          # на какой высоте от пола метка робота, м

Камера: номер (0, 1, 2), файл с видео или адрес, например телефон с приложением IP-камеры.
Метки: docs/metki.pdf. На полу 1–4 по углам, при двух камерах ещё 5 и 6 посередине боковых сторон. У роботов номера от 10.
"""
import argparse
import csv
import json
import math
import socket
import sys
import time
from pathlib import Path

import cv2
import numpy as np

from director import ROBOTS, STAGE_D, STAGE_W

FAYL = Path(__file__).with_name("kamera.json")
NOMERA = {10 + i: r for i, r in enumerate(ROBOTS)}         # номер метки: робот
VYSOTA = {"g1": 1.40, "h2": 1.90, "x2": 1.40, "r1": 1.30, "t800": 1.80, "bumi": 1.02, "booster": 1.25, "go2": 0.42}
SLOVAR = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_APRILTAG_36h11)
DOSKA = cv2.aruco.CharucoBoard((7, 5), 0.036, 0.027, cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50))
BLIZKO = 0.65         # доля безопасной зоны, ближе которой пора останавливать
PROPAL = 1.0          # с: сколько робота можно не видеть
KRAY = 0.3            # м: ближе к краю сцены робот не подходит


def nastroyki():
    d = json.loads(FAYL.read_text(encoding="utf-8")) if FAYL.exists() else {}
    d.setdefault("kamery", {})
    d.setdefault("vysoty", {})
    return d


def zapisat(d):
    FAYL.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


def vysota(d, r):
    return d["vysoty"].get(r, VYSOTA[ROBOTS[r][1]])


def otkryt(k):
    c = cv2.VideoCapture(int(k) if k.isdigit() else k)
    if not c.isOpened():
        sys.exit(f"СТОП: камера {k} не открылась. Список камер: ls /dev/video*")
    if k.isdigit():
        c.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*"MJPG"))
        c.set(cv2.CAP_PROP_FRAME_WIDTH, 1920)
        c.set(cv2.CAP_PROP_FRAME_HEIGHT, 1080)
        c.set(cv2.CAP_PROP_BUFFERSIZE, 1)
    return c


def iskatel():
    p = cv2.aruco.DetectorParameters()
    p.cornerRefinementMethod = cv2.aruco.CORNER_REFINE_CONTOUR     # на мелких метках в разы точнее SUBPIX
    p.minMarkerPerimeterRate = 0.01      # метка издалека маленькая
    return cv2.aruco.ArucoDetector(SLOVAR, p)


def nayti(isk, kadr):
    """{номер метки: 4 угла в пикселях}, по порядку от левого верхнего."""
    ugly, nomera, _ = isk.detectMarkers(kadr)
    return {} if nomera is None else {int(n): u.reshape(4, 2) for n, u in zip(np.ravel(nomera), ugly)}


def luchi(k, tochki):
    """Точки кадра без искажений объектива, в единицах фокусного расстояния."""
    p = np.asarray(tochki, np.float64).reshape(-1, 1, 2)
    return cv2.undistortPoints(p, np.array(k["K"]), np.array(k["dist"])).reshape(-1, 2)


def centr(u):
    """Центр метки: пересечение диагоналей, верно и под углом."""
    h = np.c_[u, np.ones(4)]
    c = np.cross(np.cross(h[0], h[2]), np.cross(h[1], h[3]))
    return c[:2] / c[2]


def na_vysote(k, l, z):
    """Где на сцене точки, если они на высоте z."""
    R, t = np.array(k["R"]), np.array(k["t"])
    kam, napr = -R.T @ t, np.c_[l, np.ones(len(l))] @ R
    return (kam + napr * ((z - kam[2]) / napr[:, 2])[:, None])[:, :2]


def gde_robot(k, ugly, z):
    """x, y в метрах и поворот в градусах, как в director.py: -90 — лицом к залу."""
    l = luchi(k, ugly)
    p = na_vysote(k, np.vstack([l, centr(l)]), z)
    v = (p[0] + p[1] - p[2] - p[3]) / 2
    return p[4][0], p[4][1], math.degrees(math.atan2(v[1], v[0]))


# ---------------------------------------------------------------- настройка камеры
def razmer_ok(k, kadr, imya):
    if list(kadr.shape[1::-1]) != k["razmer"]:
        sys.exit(f"СТОП: камера {imya} настроена для кадра {k['razmer']}, а даёт {list(kadr.shape[1::-1])}. Повторите kalibrovka")


def kalibrovka(a):
    d, c = nastroyki(), otkryt(a.kamera)
    isk, vidy, pusto = cv2.aruco.CharucoDetector(DOSKA), [], 0
    print(f"Наклейте доску на ровный картон и медленно показывайте камере: ближе, дальше, по углам кадра, с наклоном.\nНужно {a.vidov} разных видов. Esc — закончить раньше.")
    while len(vidy) < a.vidov:
        ok, kadr = c.read()
        if not ok:
            pusto += 1
            if pusto > 30:
                break
            continue
        pusto, r = 0, tuple(kadr.shape[1::-1])
        u, nomera, _, _ = isk.detectBoard(kadr)
        if nomera is not None and len(nomera) >= 12:
            m, s = u.reshape(-1, 2).mean(0), u.reshape(-1, 2).std(0)
            vid = np.r_[m, 2 * s, 200 * (s[0] / s[1])]
            if all(np.linalg.norm(vid - v[0]) > 0.05 * kadr.shape[1] for v in vidy):
                o, p = DOSKA.matchImagePoints(u, nomera)
                vidy.append((vid, o, p))
                print(f"\r{len(vidy)} из {a.vidov}", end="", flush=True)
        if not a.bez_okna:
            if nomera is not None:
                cv2.aruco.drawDetectedCornersCharuco(kadr, u.reshape(-1, 1, 2), nomera.reshape(-1, 1))
            cv2.imshow("kalibrovka", cv2.resize(kadr, None, fx=0.5, fy=0.5))
            if cv2.waitKey(1) == 27:
                break
    print()
    if len(vidy) < 8:
        sys.exit(f"СТОП: доску видно только в {len(vidy)} разных положениях, нужно хотя бы 8. Проверьте свет и что доска ровная")
    osh, K, dist, _, _ = cv2.calibrateCamera([v[1] for v in vidy], [v[2] for v in vidy], r, None, None)
    d["kamery"][a.kamera] = {"razmer": list(r), "K": K.tolist(), "dist": dist.ravel().tolist(), "oshibka": osh}
    zapisat(d)
    print(f"Камера {a.kamera} настроена: угол обзора {2 * math.degrees(math.atan(r[0] / 2 / K[0, 0])):.0f}°, ошибка {osh:.2f} пикселя"
          + (". Это много, повторите медленнее и при хорошем свете" if osh > 1 else ", хорошо"))


def mesta_metok(a):
    x, y0, y1 = a.shirina / 2, a.ot_kraya, a.ot_kraya + a.glubina
    return {1: (-x, y0), 2: (x, y0), 3: (x, y1), 4: (-x, y1), 5: (-x, (y0 + y1) / 2), 6: (x, (y0 + y1) / 2)}


def mesto(a):
    d = nastroyki()
    k = d["kamery"].get(a.kamera) or sys.exit(f"СТОП: сначала bash kamera.sh kalibrovka {a.kamera}")
    c, isk, sobr = otkryt(a.kamera), iskatel(), {}
    for _ in range(60):
        ok, kadr = c.read()
        if ok:
            razmer_ok(k, kadr, a.kamera)
            for n, u in nayti(isk, kadr).items():
                if n <= 6:
                    sobr.setdefault(n, []).append(centr(luchi(k, u)))
    vidno = sorted(n for n, v in sobr.items() if len(v) >= 15)
    if len(vidno) < 4:
        sys.exit(f"СТОП: на полу нужно видеть 4 метки, а видно {vidno or 'ни одной'}. Проверьте свет и что метки в кадре")
    gde = mesta_metok(a)
    o = np.array([[*gde[n], 0.0] for n in vidno])
    p = np.array([np.median(sobr[n], 0) for n in vidno])
    _, rv, tv, osh = cv2.solvePnPGeneric(o, p.reshape(-1, 1, 2), np.eye(3), None, flags=cv2.SOLVEPNP_IPPE)
    R, t = cv2.Rodrigues(rv[0])[0], tv[0].ravel()
    kam = -R.T @ t
    k["R"], k["t"] = R.tolist(), t.tolist()
    err = 100 * np.linalg.norm(na_vysote(k, p, 0.0) - o[:, :2], axis=1)
    if kam[2] < 0 or err.max() > 15:
        sys.exit(f"СТОП: метки не сходятся с размерами, расхождение {err.max():.0f} см. Проверьте порядок меток 1–4 и расстояния между их центрами")
    zapisat(d)
    print(f"Метки на полу: {', '.join(map(str, vidno))}. Расхождение с размерами до {err.max():.1f} см")
    w, h = k["razmer"]
    kraya = luchi(k, [[0, h / 2], [w, h / 2], [w / 2, h], [w / 2, 0]])
    for z, kto in ((0.4, "собак"), (1.4, "роботов ростом 1,3 м"), (1.8, "роботов ростом 1,7 м")):
        if kam[2] > z + 0.5:
            v = na_vysote(k, kraya, z)
            print(f"Метки {kto} видно при x от {v[:, 0].min():.1f} до {v[:, 0].max():.1f}, y от {v[:, 1].min():.1f} до {v[:, 1].max():.1f}")
    print(f"По расчёту камера висит на высоте {kam[2]:.2f} м, x {kam[0]:+.2f}, y {kam[1]:+.2f}. Сверьте высоту рулеткой: разница должна быть не больше 10 см")


# ---------------------------------------------------------------- наблюдение
def opasnosti(gde):
    """[(уровень, текст)]: 2 — пора останавливать, 1 — внимание."""
    itog, imena = [], sorted(gde)
    for i, a in enumerate(imena):
        x, y = gde[a][:2]
        if y < KRAY:
            itog.append((2, f"{ROBOTS[a][0]} у края сцены, {y:.1f} м"))
        for b in imena[i + 1:]:
            s, zona = math.dist(gde[a][:2], gde[b][:2]), ROBOTS[a][2] + ROBOTS[b][2]
            if s < zona:
                itog.append((2 if s < BLIZKO * zona else 1, f"{ROBOTS[a][0]} и {ROBOTS[b][0]}: {s:.1f} м при зоне {zona:.1f} м"))
    return sorted(itog, reverse=True)


def ekran(kart, kadry):
    """Карта сцены, а рядом то, что видят камеры."""
    h = kart.shape[0] // len(kadry)
    vid = [cv2.resize(k, (round(k.shape[1] * h / k.shape[0]), h), interpolation=cv2.INTER_AREA) for k in kadry]
    w = max(v.shape[1] for v in vid)
    st = np.vstack([cv2.copyMakeBorder(v, 0, 0, 0, w - v.shape[1], cv2.BORDER_CONSTANT) for v in vid])
    return np.hstack([kart, cv2.copyMakeBorder(st, 0, kart.shape[0] - st.shape[0], 0, 0, cv2.BORDER_CONSTANT)])


def karta(gde, starye, uroven, M=90):
    h, w = int((STAGE_D + 1) * M), int((STAGE_W + 1) * M)
    im = np.full((h, w, 3), 40, np.uint8)
    px = lambda x, y: (int((x + STAGE_W / 2 + 0.5) * M), int((STAGE_D + 0.5 - y) * M))
    cv2.rectangle(im, px(-STAGE_W / 2, 0), px(STAGE_W / 2, STAGE_D), (90, 90, 90), 2)
    cv2.line(im, px(-STAGE_W / 2, KRAY), px(STAGE_W / 2, KRAY), (60, 60, 200), 2)
    for r, (x, y, u, *_) in {**starye, **gde}.items():
        cvet = (130, 130, 130) if r not in gde else (80, 200, 80)
        cv2.circle(im, px(x, y), int(ROBOTS[r][2] * M), cvet, 2)
        cv2.arrowedLine(im, px(x, y), px(x + 0.5 * math.cos(math.radians(u)), y + 0.5 * math.sin(math.radians(u))), cvet, 3)
        cv2.putText(im, r + ("" if r in gde else " ?"), (px(x, y)[0] - 30, px(x, y)[1] + 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    if uroven:
        cv2.rectangle(im, (0, 0), (w - 1, h - 1), (0, 0, 255) if uroven == 2 else (0, 190, 255), 14)
        if uroven == 2:
            cv2.putText(im, "STOP", (w // 2 - 110 * M // 90, M), cv2.FONT_HERSHEY_SIMPLEX, M / 30, (0, 0, 255), 8)
    return im


def smotret(a, na_kadr=None):
    d = nastroyki()
    for k in a.kamery:
        if "R" not in d["kamery"].get(k, {}):
            sys.exit(f"СТОП: камера {k} не настроена. Сначала kalibrovka {k}, потом mesto {k}")
    kam, isk = {k: otkryt(k) for k in a.kamery}, iskatel()
    udp = socket.socket(socket.AF_INET, socket.SOCK_DGRAM) if a.udp else None
    videl, bylo, t0, n, pusto = {}, None, time.time(), 0, 0
    f = open(FAYL.with_name(f"rezultat_kamera_{time.strftime('%m%d_%H%M%S')}.csv"), "w", newline="", encoding="utf-8")
    zh = csv.writer(f)
    zh.writerow(["секунда", "робот", "x", "y", "поворот"])
    if not a.bez_okna:
        cv2.namedWindow("scena", cv2.WINDOW_NORMAL)
        cv2.resizeWindow("scena", 1300, 412)
    print("Смотрю на сцену. Закончить: Esc в окне или Ctrl+C здесь")
    try:
        while not a.sek or time.time() - t0 < a.sek:
            nabl, est, kadry = {}, False, []
            for imya, c in kam.items():
                ok, kadr = c.read()
                if not ok:
                    continue
                est, k = True, d["kamery"][imya]
                razmer_ok(k, kadr, imya)
                metki = nayti(isk, kadr)
                if not a.bez_okna:
                    for u in metki.values():
                        cv2.polylines(kadr, [u.round().astype(np.int32)], True, (0, 255, 0), 4)
                    kadry.append(kadr)
                for nm, u in metki.items():
                    if nm in NOMERA:
                        ves = cv2.contourArea(u.astype(np.float32))      # камера, которая видит метку крупнее, точнее
                        nabl.setdefault(NOMERA[nm], []).append((ves, *gde_robot(k, u, vysota(d, NOMERA[nm]))))
            if not est:
                pusto += 1
                if pusto > 30:
                    print("Камера больше не даёт кадров")
                    break
                time.sleep(0.03)
                continue
            pusto, n, t = 0, n + 1, time.time()
            for r, v in nabl.items():
                w = np.array([x[0] for x in v])
                x, y = (np.average([p[i] for p in v], weights=w) for i in (1, 2))
                videl[r] = (float(x), float(y), max(v)[3], t)
                zh.writerow([f"{t - t0:.2f}", r, f"{x:.3f}", f"{y:.3f}", f"{max(v)[3]:.0f}"])
            gde = {r: v for r, v in videl.items() if t - v[3] < PROPAL}
            op = opasnosti(gde)
            uroven = op[0][0] if op else 0
            propali = tuple(r for r in videl if r not in gde)
            seychas = (tuple((u, s.split(":")[0].split(",")[0]) for u, s in op), propali)
            if seychas != bylo:
                bylo = seychas
                chas = time.strftime("%H:%M:%S")
                for u, s in op:
                    print(f"{chas}  {'СТОП  ' if u == 2 else 'ближе '} {s}" + ("\a" if u == 2 else ""), flush=True)
                if propali:
                    print(f"{chas}  не вижу: {', '.join(ROBOTS[r][0] for r in propali)}", flush=True)
                if not op and not propali:
                    print(f"{chas}  всё спокойно, вижу роботов: {len(gde)}", flush=True)
            if udp:
                udp.sendto(json.dumps({"t": t, "uroven": uroven, "roboty": {r: [round(q, 3) for q in v[:3]] for r, v in gde.items()}}).encode(), ("127.0.0.1", a.udp))
            if na_kadr:
                na_kadr(n - 1, gde, uroven)
            if not a.bez_okna:
                posl = ekran(karta(gde, videl, uroven, 60), kadry)
                cv2.imshow("scena", posl)
                if cv2.waitKey(getattr(a, "pauza", 1)) == 27:
                    break
    except KeyboardInterrupt:
        pass
    f.close()
    print(f"Кадров {n}, в среднем {n / max(time.time() - t0, 1e-3):.0f} в секунду. Запись: {f.name}")


# ---------------------------------------------------------------- проверка без камеры
def narisovat(K, dist, R, t, razmer, metki, shum, rng):
    """Кадр с метками: [(номер, x, y, z, поворот, сторона в метрах)]."""
    im = np.full((razmer[1], razmer[0]), 110, np.uint8)
    for nm, x, y, z, u, st in sorted(metki, key=lambda m: m[3]):
        S, u = 400, math.radians(u)
        list_ = np.full((S, S), 255, np.uint8)
        list_[S // 10:S - S // 10, S // 10:S - S // 10] = cv2.aruco.generateImageMarker(SLOVAR, nm, S - 2 * (S // 10))
        e, l = np.array([math.cos(u), math.sin(u)]), np.array([-math.sin(u), math.cos(u)])
        p = st / 2 * 1.25
        mir = np.array([[*(np.array([x, y]) + p * (a * e + b * l)), z] for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
        q = mir @ R.T + t
        ekr = ((q[:, :2] / q[:, 2:]) @ np.diag([K[0, 0], K[1, 1]]) + K[:2, 2]).astype(np.float32)
        H = cv2.getPerspectiveTransform(np.array([[0, 0], [S, 0], [S, S], [0, S]], np.float32), ekr)
        sl = cv2.warpPerspective(list_, H, razmer, flags=cv2.INTER_AREA)
        ma = cv2.warpPerspective(np.full((S, S), 255, np.uint8), H, razmer)
        im = np.where(ma > 127, sl, im)
    if narisovat.karta is None:      # искажения объектива
        g = np.stack(np.meshgrid(np.arange(razmer[0]), np.arange(razmer[1])), -1).reshape(-1, 1, 2).astype(np.float64)
        narisovat.karta = cv2.undistortPoints(g, K, dist, P=K).reshape(razmer[1], razmer[0], 2).astype(np.float32)
    im = cv2.GaussianBlur(cv2.remap(im, narisovat.karta, None, cv2.INTER_LINEAR, borderValue=110), (3, 3), 0)
    return cv2.cvtColor(np.clip(im + rng.normal(0, shum, im.shape), 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)


narisovat.karta = None


def proverka(a):
    """Рисует видео с «Теремком» на четырёх роботах, снятое кривой камерой, и сравнивает найденные места с настоящими."""
    global FAYL
    import tempfile
    papka = Path(tempfile.mkdtemp(prefix="kamera_"))
    FAYL = papka / "kamera.json"
    rng, razmer = np.random.default_rng(1), (1920, 1080)
    K = np.array([[930.0, 0, 975], [0, 930, 530], [0, 0, 1]])
    dist = np.array([-0.12, 0.03, 0.0005, -0.0004, 0.0])
    kod = cv2.VideoWriter_fourcc(*"MJPG")

    video = cv2.VideoWriter(str(papka / "doska.avi"), kod, 10, razmer)
    doska = DOSKA.generateImage((1400, 1000), marginSize=0)
    for i in range(26):          # доска перед камерой
        rv = np.array([rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), rng.uniform(-0.4, 0.4)])
        R, z = cv2.Rodrigues(rv)[0], rng.uniform(0.28, 0.6)
        q = (np.array([[0, 0, 0], [.252, 0, 0], [.252, .18, 0], [0, .18, 0]]) - [.126, .09, 0]) @ R.T + [rng.uniform(-.55, .55) * z, rng.uniform(-.3, .3) * z, z]
        ekr = ((q[:, :2] / q[:, 2:]) * 930 + K[:2, 2]).astype(np.float32)
        H = cv2.getPerspectiveTransform(np.array([[0, 0], [1400, 0], [1400, 1000], [0, 1000]], np.float32), ekr)
        im = cv2.warpPerspective(doska, H, razmer, flags=cv2.INTER_AREA, borderValue=230)
        if narisovat.karta is None:
            narisovat(K, dist, np.eye(3), np.zeros(3), razmer, [], 0, rng)
        im = cv2.remap(im, narisovat.karta, None, cv2.INTER_LINEAR, borderValue=230)
        video.write(cv2.cvtColor(im, cv2.COLOR_GRAY2BGR))
    video.release()

    kam = np.array([0.3, 2.6, 4.8])          # камера висит не ровно и не по центру
    R = cv2.Rodrigues(np.array([-0.03, 0.05, 0.06]))[0] @ np.diag([1.0, -1, -1])
    t = -R @ kam
    mesta = mesta_metok(argparse.Namespace(shirina=7.0, glubina=4.0, ot_kraya=0.5))
    pol = [(i, *mesta[i], 0.0, 90, 0.16) for i in range(1, 5)]
    put = {"x2_1": lambda s: (-2 + 0.5 * s, 2.0 + 0.4 * math.sin(s), -90 + 40 * s), "t800": lambda s: (2.4, 3.6 - 0.2 * s, 180 - 20 * s),
           "bumi": lambda s: (-2.6 + 0.05 * s, 3.9, 30 * s), "go2_1": lambda s: (2.4 - 0.3 * s, 1.2, 175)}
    kadry = 90
    video = cv2.VideoWriter(str(papka / "scena.avi"), kod, 15, razmer)
    for i in range(kadry):
        s = i / 15
        rob = [(n, *put[r](s)[:2], VYSOTA[ROBOTS[r][1]], put[r](s)[2], 0.16) for n, r in NOMERA.items() if r in put]
        video.write(narisovat(K, dist, R, t, razmer, pol + rob, 6, rng))
    video.release()

    print("— kalibrovka")
    kalibrovka(argparse.Namespace(kamera=str(papka / "doska.avi"), vidov=20, bez_okna=True))
    d = nastroyki()
    d["kamery"][str(papka / "scena.avi")] = d["kamery"].pop(str(papka / "doska.avi"))
    zapisat(d)
    print("— mesto")
    mesto(argparse.Namespace(kamera=str(papka / "scena.avi"), shirina=7.0, glubina=4.0, ot_kraya=0.5))
    osh, ugl, vsego, stop = [], [], 0, []

    def sverit(i, gde, uroven):
        nonlocal vsego
        vsego += len(put)
        for r, v in gde.items():
            x, y, u = put[r](i / 15)
            osh.append(100 * math.dist(v[:2], (x, y)))
            if osh[-1] > 4 and a.podrobno:
                print(i, r, v, (x, y))
            ugl.append(abs((v[2] - u + 180) % 360 - 180))
        stop.append(uroven)

    print("— smotret")
    smotret(argparse.Namespace(kamery=[str(papka / "scena.avi")], bez_okna=not a.okno, sek=0, udp=0, pauza=120), sverit)
    pravda = [opasnosti({r: put[r](i / 15) for r in put}) for i in range(kadry)]
    nado = [p[0][0] if p else 0 for p in pravda]
    sovpalo = np.mean([x == y for x, y in zip(stop, nado)])
    osh, ugl = np.array(osh), np.array(ugl)
    print(f"\nРоботов видно в {100 * len(osh) / vsego:.0f}% случаев, ошибка места обычно {np.median(osh):.1f} см, в 99% случаев до {np.quantile(osh, 0.99):.1f} см; поворота до {ugl.max():.1f}°")
    print(f"Предупреждения совпали с настоящими в {100 * sovpalo:.0f}% кадров")
    horosho = len(osh) > 0.97 * vsego and np.median(osh) < 3 and np.quantile(osh, 0.99) < 10 and ugl.max() < 5 and sovpalo > 0.95 and 2 in nado and 0 in nado
    print("Всё в порядке" if horosho else "ПРОВЕРКА НЕ ПРОШЛА")
    if a.okno:
        print("Закрыть окно: нажмите в нём любую клавишу")
        t = time.time()
        while time.time() - t < 120 and cv2.waitKey(100) < 0 and cv2.getWindowProperty("scena", cv2.WND_PROP_VISIBLE) > 0:
            pass
    sys.exit(not horosho)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p = ap.add_subparsers(dest="chto", required=True)
    x = p.add_parser("proverka")
    x.add_argument("--okno", action="store_true", help="показать карту и вид с камеры")
    x.add_argument("--podrobno", action="store_true")
    x = p.add_parser("kalibrovka")
    x.add_argument("kamera")
    x.add_argument("--vidov", type=int, default=25)
    x.add_argument("--bez-okna", action="store_true")
    x = p.add_parser("mesto")
    x.add_argument("kamera")
    x.add_argument("--shirina", type=float, required=True, help="между центрами меток 1 и 2, м")
    x.add_argument("--glubina", type=float, required=True, help="между центрами меток 1 и 4, м")
    x.add_argument("--ot-kraya", type=float, default=0.5, help="от края сцены до центров меток 1 и 2, м")
    x = p.add_parser("smotret")
    x.add_argument("kamery", nargs="+")
    x.add_argument("--bez-okna", action="store_true")
    x.add_argument("--sek", type=float, default=0, help="остановиться через столько секунд")
    x.add_argument("--udp", type=int, default=0, help="порт на этом компьютере, куда отправлять места роботов")
    x = p.add_parser("vysota")
    x.add_argument("robot", nargs="?")
    x.add_argument("metrov", nargs="?", type=float)
    a = ap.parse_args()
    if a.chto == "vysota":
        d = nastroyki()
        if a.robot:
            if a.robot not in ROBOTS or a.metrov is None:
                sys.exit("СТОП: например, bash kamera.sh vysota x2_1 1.45. Роботы: " + ", ".join(ROBOTS))
            d["vysoty"][a.robot] = a.metrov
            zapisat(d)
        for n, r in NOMERA.items():
            print(f"метка {n}  {r:<8} {ROBOTS[r][0]:<18} {vysota(d, r):.2f} м" + ("" if r in d["vysoty"] else "  (примерно, измерьте)"))
        return
    {"proverka": proverka, "kalibrovka": kalibrovka, "mesto": mesto, "smotret": smotret}[a.chto](a)


if __name__ == "__main__":
    main()
