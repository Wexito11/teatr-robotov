#!/usr/bin/env python3
"""Рисует docs/metki.pdf: метки для пола и роботов и доску для настройки камеры. Нужны opencv-python и reportlab."""
import sys
from pathlib import Path

import cv2
import numpy as np
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from director import ROBOTS  # noqa: E402
from kamera import DOSKA, NOMERA, SLOVAR  # noqa: E402

D = "/usr/share/fonts/truetype/dejavu/DejaVuSans"
pdfmetrics.registerFont(TTFont("t", D + ".ttf"))
pdfmetrics.registerFont(TTFont("b", D + "-Bold.ttf"))
c = canvas.Canvas(str(Path(__file__).with_name("metki.pdf")), pagesize=A4)
c.setTitle("Метки для камеры над сценой")
W, H, S = A4[0], A4[1], 160 * mm


def metka(n, imya, stroki, strelka):
    m = cv2.aruco.generateImageMarker(SLOVAR, n, 8)
    x0, y0, k = (W - S) / 2, H - 45 * mm - S, S / 8
    for i, j in zip(*np.nonzero(m == 0)):
        c.rect(x0 + j * k, y0 + (7 - i) * k, k + 0.05, k + 0.05, stroke=0, fill=1)
    if strelka:
        p = c.beginPath()
        p.moveTo(W / 2, H - 8 * mm)
        p.lineTo(W / 2 - 9 * mm, H - 20 * mm)
        p.lineTo(W / 2 + 9 * mm, H - 20 * mm)
        p.close()
        c.drawPath(p, stroke=0, fill=1)
        c.setFont("t", 11)
        c.drawString(W / 2 + 14 * mm, H - 17 * mm, "сюда смотрит робот")
    c.setFont("b", 24)
    c.drawCentredString(W / 2, y0 - 34 * mm, imya)
    c.setFont("t", 12)
    for i, s in enumerate(stroki):
        c.drawCentredString(W / 2, y0 - (44 + 7 * i) * mm, s)
    c.showPage()


POL = {1: "спереди слева, если смотреть из зала", 2: "спереди справа, если смотреть из зала", 3: "сзади справа", 4: "сзади слева",
       5: "посередине левой стороны, только при двух камерах", 6: "посередине правой стороны, только при двух камерах"}
for n, s in POL.items():
    metka(n, f"Пол {n}", [s, "Приклеить к полу ровно, без складок. Как повёрнута, не важно", "Чёрный квадрат после печати: 16 см"], False)
for n, r in NOMERA.items():
    metka(n, ROBOTS[r][0], [f"метка {n}, в программе {r}", "Закрепить горизонтально на головном уборе, у собаки на спине", "Белые поля не обрезать. Чёрный квадрат после печати: 16 см"], True)
c.setPageSize(landscape(A4))
im = cv2.imencode(".png", DOSKA.generateImage((2520, 1800), marginSize=0))[1].tobytes()
import io  # noqa: E402

c.drawImage(ImageReader(io.BytesIO(im)), (H - 252 * mm) / 2, 18 * mm, 252 * mm, 180 * mm)
c.setFont("t", 10)
c.drawCentredString(H / 2, 9 * mm, "Доска для настройки камеры: bash kamera.sh kalibrovka 0. Наклеить на ровный картон, не ламинировать")
c.save()
