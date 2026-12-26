"""Bakes assets/look-atlas.png into assets/atlas.webp: calmer gouache, twice the size, more sea in the west and the south.
Run once by hand: python3 atlas.py (needs numpy and opencv). Not used by the game."""
import cv2, numpy as np
WEST = 140  # painted sea added left of the original, in pixels of the original
SOUTH = 64  # the same below it
src = cv2.imread('look-atlas.png'); h, w = src.shape[:2]

# West: the edge colours run on (the African coast turns south), with brush texture from the open sea.
rng = np.random.default_rng(3)
edge = cv2.GaussianBlur(src[:, :14].astype(np.float32).mean(1, keepdims=True), (1, 0), sigmaX=.1, sigmaY=5)
wob = cv2.GaussianBlur(rng.normal(0, 1, (h, WEST)).astype(np.float32), (0, 0), 14); wob *= 7 / wob.std()
yy, xx = np.mgrid[0:h, 0:WEST].astype(np.float32); d = WEST - xx
sy = np.clip(yy - d * .55 * np.clip((yy - 860) / 90, 0, 1) + wob * np.clip(d / 20, 0, 1), 0, h - 1)
west = cv2.remap(np.repeat(edge, 2, 1), np.zeros_like(sy), sy, cv2.INTER_LINEAR)
sea = src[455:630, 95:235].astype(np.float32); sea -= cv2.GaussianBlur(sea, (0, 0), 16)
tex = np.vstack([sea, sea[::-1]] * 3)[:h]
west += tex * np.clip(d / 12, 0, 1)[..., None]
im = np.hstack([np.clip(west, 0, 255).astype(np.uint8), src])

# South: the same for the lower edge, so Athens and Lisbon stand clear of the bar at the bottom of the screen.
wide = w + WEST
edge = cv2.GaussianBlur(im[-10:].astype(np.float32).mean(0, keepdims=True), (0, 1), sigmaX=6, sigmaY=.1)
wob = cv2.GaussianBlur(rng.normal(0, 1, (SOUTH, wide)).astype(np.float32), (0, 0), 14); wob *= 9 / wob.std()
yy, xx = np.mgrid[0:SOUTH, 0:wide].astype(np.float32)
sx = np.clip(xx + wob * np.clip(yy / 16, 0, 1), 0, wide - 1)
south = cv2.remap(np.repeat(edge, 2, 0), sx, np.zeros_like(sx), cv2.INTER_LINEAR)
dab = cv2.GaussianBlur(rng.normal(0, 1, (SOUTH, wide)).astype(np.float32), (0, 0), sigmaX=9, sigmaY=4); dab *= 3 / dab.std()
south += (dab * np.clip(yy / 10, 0, 1))[..., None]
im = np.vstack([im, np.clip(south, 0, 255).astype(np.uint8)])
h += SOUTH

H, W = h * 2, wide * 2
a = cv2.resize(im, (W, H), interpolation=cv2.INTER_LANCZOS4)

def kuwahara(im, r):
    f = im.astype(np.float32); g = f.mean(2)
    m = cv2.blur(f, (r + 1, r + 1)); v = cv2.blur(g * g, (r + 1, r + 1)) - cv2.blur(g, (r + 1, r + 1)) ** 2
    s = r // 2 + 1; best = np.full(g.shape, 1e9, np.float32); out = f.copy()
    for dy in (-s, s):
        for dx in (-s, s):
            M = np.float32([[1, 0, dx], [0, 1, dy]])
            vv = cv2.warpAffine(v, M, (W, H), borderMode=1); mm = cv2.warpAffine(m, M, (W, H), borderMode=1)
            p = vv < best; best[p] = vv[p]; out[p] = mm[p]
    return out

b, g, r = [a[..., i].astype(np.float32) for i in range(3)]
land = (r > b + 4).astype(np.float32)
at = lambda x: (x + WEST) * 2
land[:960, :at(150)] = 0; land[:460, :at(275)] = 0; land[1000:1250, :at(60)] = 0  # sun and cloud over the Atlantic
m = cv2.GaussianBlur(land, (0, 0), 1.8)
p = kuwahara(a, 6) * .5 + cv2.edgePreservingFilter(a, flags=1, sigma_s=34, sigma_r=.36).astype(np.float32) * .5
lab = cv2.cvtColor(np.clip(p, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
L, A, B = lab[..., 0], lab[..., 1] - 128, lab[..., 2] - 128
lo = cv2.GaussianBlur(L, (0, 0), 68)
Ll = 188 + (lo - 150) * .4 + (L - lo) * .66; Ls = 184 + (lo - 120) * .28 + (L - lo) * .5
sn = np.clip((L - B * 1.6 - 165) / 40, 0, 1) * m  # snow stays white, only on the Alps
sn[:1036] = 0; sn[1442:] = 0; sn[:, at(936):] = 0; sn[:, :at(460)] = 0
Ll = Ll * (1 - sn) + 238 * sn; B = B * (1 - sn)
out = np.dstack([Ll * m + Ls * (1 - m), A * (.70 * m + .66 * (1 - m)) + 128, B * (.60 * m + .70 * (1 - m)) + 128])
res = cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
cv2.imwrite('atlas.webp', res, [cv2.IMWRITE_WEBP_QUALITY, 90])
