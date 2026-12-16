# -*- coding: utf-8 -*-
import os
from PIL import Image, ImageDraw, ImageFont
res = 'yijing-apk/app/src/main/res'
FONT = 'C:/Windows/Fonts/simkai.ttf'   # 楷体
SEAL = (166, 58, 43)
SEAL_D = (134, 42, 31)
INK = (42, 35, 25)

def glyph(canvas, ratio, fill=(255, 250, 240, 255), dy=0.0):
    """在 canvas 中央画「易」字，字号 = ratio * canvas"""
    fs = int(canvas * ratio)
    font = ImageFont.truetype(FONT, fs)
    layer = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    bb = d.textbbox((0, 0), '易', font=font)
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    x = (canvas - w) / 2 - bb[0]
    y = (canvas - h) / 2 - bb[1] + canvas * dy
    d.text((x, y), '易', font=font, fill=fill)
    # 轻微加粗（描边），小尺寸下更清晰
    sw = max(1, int(canvas * 0.006))
    d.text((x, y), '易', font=font, fill=fill, stroke_width=sw, stroke_fill=fill)
    return layer

def legacy(size):
    S = size * 4
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(S * 0.22)
    # 竖向渐变底
    grad = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        t = y / (S - 1)
        col = tuple(int(SEAL[i] * (1 - t) + SEAL_D[i] * t) for i in range(3)) + (255,)
        gd.line([(0, y), (S, y)], fill=col)
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=255)
    img.paste(grad, (0, 0), mask)
    # 内描边
    d2 = ImageDraw.Draw(img)
    inset = int(S * 0.045)
    d2.rounded_rectangle([inset, inset, S - 1 - inset, S - 1 - inset], radius=int(r * 0.82), outline=(255, 250, 240, 110), width=max(2, int(S * 0.012)))
    img = Image.alpha_composite(img, glyph(S, 0.60, dy=-0.01))
    return img.resize((size, size), Image.LANCZOS)

def adaptive_fg(size):
    S = size * 2
    layer = glyph(S, 0.42, dy=0.0)
    return layer.resize((size, size), Image.LANCZOS)

for d, s in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    os.makedirs(f'{res}/mipmap-{d}', exist_ok=True)
    ic = legacy(s)
    ic.save(f'{res}/mipmap-{d}/ic_launcher.png')
    ic.save(f'{res}/mipmap-{d}/ic_launcher_round.png')
    fg = adaptive_fg(s)
    fg.save(f'{res}/mipmap-{d}/ic_launcher_fg.png')

os.makedirs(f'{res}/mipmap-anydpi-v26', exist_ok=True)
for name in ('ic_launcher.xml', 'ic_launcher_round.xml'):
    open(f'{res}/mipmap-anydpi-v26/{name}', 'w', encoding='utf-8').write(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/seal" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_fg" />\n'
        '</adaptive-icon>\n')
# 预览
legacy(384).save('tools/icon_preview.png')
print('icons ok')
