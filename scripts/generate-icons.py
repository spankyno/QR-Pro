#!/usr/bin/env python3
"""Genera los iconos PWA y la imagen Open Graph de QR Pro (Pillow).

Uso: python3 scripts/generate-icons.py
Dibuja un QR estilizado sobre degradado violeta -> menta.
"""
import os
import random

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
ICONS = os.path.join(ROOT, "public", "icons")
os.makedirs(ICONS, exist_ok=True)

VIOLET = (109, 92, 255)
MINT = (45, 212, 167)
DARK = (23, 18, 46)


def gradient(size, c1=VIOLET, c2=MINT):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    return img


def draw_qr(draw, x0, y0, box, color=(255, 255, 255)):
    """QR estilizado: tres ojos + módulos pseudoaleatorios deterministas."""
    cells = 13
    cell = box / cells
    rng = random.Random(20261219)

    def in_eye(cx, cy):
        return (cx < 4 and cy < 4) or (cx >= cells - 4 and cy < 4) or (cx < 4 and cy >= cells - 4)

    for cy in range(cells):
        for cx in range(cells):
            if in_eye(cx, cy):
                continue
            if rng.random() < 0.46:
                draw.rounded_rectangle(
                    [x0 + cx * cell, y0 + cy * cell, x0 + (cx + 1) * cell - 1, y0 + (cy + 1) * cell - 1],
                    radius=cell * 0.22, fill=color,
                )

    def eye(ox, oy):
        draw.rounded_rectangle([x0 + ox * cell, y0 + oy * cell, x0 + (ox + 4) * cell, y0 + (oy + 4) * cell],
                               radius=cell * 0.9, fill=color)
        draw.rounded_rectangle([x0 + (ox + 0.7) * cell, y0 + (oy + 0.7) * cell,
                                x0 + (ox + 3.3) * cell, y0 + (oy + 3.3) * cell],
                               radius=cell * 0.6, fill=DARK)
        draw.rounded_rectangle([x0 + (ox + 1.3) * cell, y0 + (oy + 1.3) * cell,
                                x0 + (ox + 2.7) * cell, y0 + (oy + 2.7) * cell],
                               radius=cell * 0.4, fill=color)

    eye(0, 0)
    eye(cells - 4, 0)
    eye(0, cells - 4)


def make_icon(size, maskable=False):
    img = gradient(size)
    draw = ImageDraw.Draw(img)
    pad = size * (0.22 if maskable else 0.14)
    # Tarjeta oscura redondeada con el QR dentro
    draw.rounded_rectangle([pad * 0.55, pad * 0.55, size - pad * 0.55, size - pad * 0.55],
                           radius=size * 0.16, fill=DARK)
    draw_qr(draw, pad, pad, size - 2 * pad)
    return img


for name, size, maskable in [
    ("icon-192.png", 192, False),
    ("icon-512.png", 512, False),
    ("icon-maskable-512.png", 512, True),
    ("apple-touch-icon.png", 180, False),
]:
    make_icon(size, maskable).save(os.path.join(ICONS, name))
    print("icon", name)

# Open Graph 1200x630
og = Image.new("RGB", (1200, 630), (11, 10, 20))
draw = ImageDraw.Draw(og)
for i in range(1200):
    t = i / 1200
    color = tuple(int(VIOLET[j] + (MINT[j] - VIOLET[j]) * t) for j in range(3))
    draw.line([(i, 618), (i, 630)], fill=color)
icon = make_icon(420)
og.paste(icon, (90, 105))
try:
    font_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 96)
    font_mid = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 40)
    font_small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 32)
except OSError:
    font_big = font_mid = font_small = ImageFont.load_default()
draw.text((570, 150), "QR Pro", font=font_big, fill=(255, 255, 255))
draw.text((574, 275), "Lector y generador de", font=font_mid, fill=(200, 196, 230))
draw.text((574, 330), "códigos QR", font=font_mid, fill=(200, 196, 230))
draw.text((574, 420), "Gratis · Privado · Sin cuenta", font=font_small, fill=MINT)
og.save(os.path.join(ROOT, "public", "og-image.png"))
print("og-image.png 1200x630")
