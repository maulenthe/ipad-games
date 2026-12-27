# Builds the game files of the painted landscape (land-*.webp) from the Gemini pictures (land-*.png), by hand:
#   python3 games/supply-line/assets/build-land.py        (needs Pillow and numpy; not part of the game)
# Textures: slow brightness drift taken out, set to a fixed mean colour, edges cross-faded so they tile.
# land-sprites.webp: 4 × 4 cells of 192 px (trees, pines, rocks, farm), below them the hedge (0, 768, 768 × 96).
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CELL = 192


def load(name, mode='RGB'):
    return Image.open(os.path.join(HERE, name + '.png')).convert(mode)


def texture(name, mean, size, detail=1.0, slow=0.4, sat=1.0, tile=True, out=None, q=80):
    im = load(name)
    band = size // 6 if tile else 0
    im = im.resize((size + band, size + band), Image.LANCZOS)
    a = np.asarray(im, float)
    low = np.asarray(im.filter(ImageFilter.GaussianBlur(size / 14)), float)
    m = np.array([int(mean[i:i + 2], 16) for i in (1, 3, 5)], float)
    a = (a - low) * detail + (low - a.mean((0, 1))) * slow
    if sat != 1:
        g = a.mean(2, keepdims=True)
        a = g + (a - g) * sat
    if tile:  # fade the overhang of the right and bottom edge over the left and top edge
        w = np.linspace(0, 1, band)
        k = np.sqrt(w), np.sqrt(1 - w)  # keeps the grain strength in the seam
        a[:, :band] = a[:, :band] * k[0][None, :, None] + a[:, size:] * k[1][None, :, None]
        a = a[:, :size]
        a[:band] = a[:band] * k[0][:, None, None] + a[size:] * k[1][:, None, None]
        a = a[:size]
    save(Image.fromarray(np.clip(a + m, 0, 255).astype('uint8')), out or name, q)


def save(im, name, q=84):
    p = os.path.join(HERE, name + '.webp')
    im.save(p, quality=q, method=6)
    print(name, im.size, os.path.getsize(p) // 1024, 'KB')


def clean(im):  # a half see-through magenta rim of the key goes: alpha a little tighter, no pink
    a = np.asarray(im, float).copy()
    pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    k = np.clip(pink, 0, None)[..., None]
    a[..., [0, 2]] -= k
    a[..., 3] = np.clip((a[..., 3] - 40) * 255 / 215, 0, 255)
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def green(im):  # the foam trees came out autumnal: less red
    r, g, b, a = im.split()
    return Image.merge('RGBA', (r.point(lambda v: v * 0.8), g, b.point(lambda v: min(255, v * 1.1)), a))


def cut(im):
    return im.crop(Image.fromarray(np.where(np.asarray(im)[..., 3] > 60, 255, 0).astype('uint8')).getbbox())


def level(im, k):  # shear a slanted strip straight
    w, h = im.size
    pad = int(abs(k) * w)
    big = Image.new('RGBA', (w, h + 2 * pad))
    big.paste(im, (0, pad))
    return cut(big.transform(big.size, Image.AFFINE, (1, 0, 0, -k, 1, k * w / 2), Image.BICUBIC))


def sprites():
    sheet = Image.new('RGBA', (4 * CELL, 4 * CELL + 96))
    for r, name in enumerate(['land-trees', 'land-pines', 'land-rocks', 'land-farm']):
        im = clean(load(name, 'RGBA'))
        if name == 'land-trees':
            im = green(im)
        w, h = im.size
        for i in range(4):
            c = cut(im.crop((i % 2 * w // 2, i // 2 * h // 2, (i % 2 + 1) * w // 2, (i // 2 + 1) * h // 2)))
            if name == 'land-farm' and i == 2:
                c = level(c, 0.57)  # the fence
            s = (CELL - 12) / max(c.size)
            c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
            sheet.paste(c, (i * CELL + (CELL - c.width) // 2, r * CELL + (CELL - c.height) // 2))
    c = level(green(clean(load('land-hedge', 'RGBA'))), 0.185)
    sheet.paste(c.resize((760, 84), Image.LANCZOS), (4, 4 * CELL + 6))
    save(sheet, 'land-sprites', 86)


texture('land-meadow', '#7d8a49', 768, detail=0.8, slow=0.7, sat=0.8, q=72)
texture('land-heath', '#949a76', 768, detail=0.8, slow=0.5, sat=0.55, q=72)
texture('land-snow', '#d0d9e3', 512, detail=1.2, slow=0.6)
texture('land-crop', '#b89c6a', 640, detail=0.75, slow=0.4, sat=0.8, tile=False, q=74)
texture('land-road', '#584431', 512, detail=1.1, slow=0.5)
texture('land-water', '#808080', 640, detail=2.2, slow=1.4, sat=0.3)
texture('land-wood', '#4a2f1f', 512, detail=1.0, slow=0.6)
sprites()
c = cut(clean(load('land-corner', 'RGBA')))
save(c.resize((192, 192), Image.LANCZOS), 'land-corner')
