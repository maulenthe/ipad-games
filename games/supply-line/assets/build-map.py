# Builds the game files of the look „Die Feldkarte“ from the Gemini pictures (map-*.png, chapter-*-karte.png), by hand:
#   python3 games/supply-line/assets/build-map.py        (needs Pillow, numpy and scipy; not part of the game)
# map-land.webp and map-signs.webp: ink signs, 8 cells of 192 px per row, in the order of the lists in src/signs.js. The colour comes in the game.
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
CELL = 192
LAND = [('map-trees', 2, 0), ('map-pines', 2, 0), ('map-goods', 2, 0), ('map-country', 3, 0), ('map-far', 3, 0), ('map-rose', 1, 0)]
SIGNS = [('map-works', 3, 2), ('map-halls', 3, 2), ('map-foes', 3, 2), ('map-foes2', 2, 2), ('map-towers', 3, 3)]


def load(name, mode='RGBA'):
    return Image.open(os.path.join(HERE, name + '.png')).convert(mode)


def save(im, name, q=84):
    p = os.path.join(HERE, name + '.webp')
    im.save(p, quality=q, method=6)
    print(name, im.size, os.path.getsize(p) // 1024, 'KB')


def clean(im):  # what the magenta key left behind: pink becomes ink, a soft rim gets tighter
    a = np.asarray(im, float).copy()
    pink = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) > 28
    a[pink, :3] = a[pink, :3] * 0.25 + np.array([58, 40, 26]) * 0.75
    a[..., 3] = np.clip((a[..., 3] - 40) * 255 / 215, 0, 255)
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def cut(im):
    box = Image.fromarray(np.where(np.asarray(im)[..., 3] > 60, 255, 0).astype('uint8')).getbbox()
    return im.crop(box)


def apart(im, n):  # every drawing with all its pieces: a piece belongs to the cell of its middle, a big one to itself
    a = np.asarray(im)
    ids, count = ndimage.label(ndimage.binary_dilation(a[..., 3] > 60, iterations=3))
    h, w = ids.shape
    mid = ndimage.center_of_mass(np.ones_like(ids), ids, range(1, count + 1))
    size = ndimage.sum(np.ones_like(ids), ids, range(1, count + 1))
    out = []
    for i in range(n * n):
        keep = [k + 1 for k, (y, x) in enumerate(mid) if size[k] > 60 and int(y * n / h) * n + int(x * n / w) == i]
        c = a.copy()
        c[~np.isin(ids, keep), 3] = 0
        out.append(cut(Image.fromarray(c)))
    return out


def ink(im, px):  # thin lines a little stronger, so a sign still reads at 40 px
    return Image.fromarray(np.dstack([ndimage.grey_erosion(np.asarray(im)[..., k], size=px) for k in range(3)] + [np.asarray(im)[..., 3]])) if px else im


def signs(out, sheets):
    cells = []
    for name, n, px in sheets:
        for c in apart(clean(load(name)), n):
            c = ink(c, px)
            s = (CELL - 16) / max(c.size)
            cells.append(c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS))
    rows = -(-len(cells) // 8)
    sheet = Image.new('RGBA', (8 * CELL, rows * CELL))
    for i, c in enumerate(cells):
        sheet.paste(c, (i % 8 * CELL + (CELL - c.width) // 2, i // 8 * CELL + (CELL - c.height) // 2))
    save(sheet, out, 72)


def paper():
    im = load('map-sheet', 'RGB')
    w, h = im.size
    for xy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)):
        if min(im.getpixel(xy)) > 235:
            ImageDraw.floodfill(im, xy, (255, 0, 255), thresh=26)
    a = np.dstack([np.asarray(im), np.full((h, w), 255, 'uint8')])
    a[(a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255)] = 0
    save(cut(Image.fromarray(a)).resize((1500, 1000), Image.LANCZOS), 'map-sheet', 80)


def wash():
    a = np.asarray(load('map-wash', 'L').resize((600, 600), Image.LANCZOS), float)
    band = 88
    a = (a - a.mean()) * 1.25 + 128
    k = np.linspace(0, 1, band)
    a[:, :band] = a[:, :band] * k + a[:, 512:] * (1 - k)
    a = a[:, :512]
    a[:band] = a[:band] * k[:, None] + a[512:] * (1 - k)[:, None]
    save(Image.fromarray(np.clip(a[:512], 0, 255).astype('uint8')), 'map-wash', 70)


def blobs():  # only the pigment counts: dark = much colour
    im = np.asarray(load('map-blobs').resize((768, 768), Image.LANCZOS), float)
    y = im[..., :3].mean(2)
    a = np.clip((225 - y) / 150, 0, 1) * im[..., 3]
    out = np.zeros(im.shape)
    out[..., 3] = a
    save(Image.fromarray(out.astype('uint8')), 'map-blobs', 70)


def chapters():
    for k in (1, 2, 3):
        im = load(f'chapter-{k}-karte', 'RGB')
        w, h = im.size
        im = im.crop((w // 60, h // 40, w - w // 60, h - h // 40))
        save(im.resize((1536, 1024), Image.LANCZOS), f'chapter-{k}-karte-menu', 70)
        save(im.resize((768, 512), Image.LANCZOS), f'chapter-{k}-karte-net', 72)


signs('map-land', LAND); signs('map-signs', SIGNS); paper(); wash(); blobs(); chapters()
