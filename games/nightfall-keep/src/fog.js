// Fog instead of a map edge (Gesellschafter 20.12.): towards the edge the land fades into a soft veil, slow banks drift in it,
// and the enemies walk out of it. Draws only; the geometry (where the fog starts) is pure and shared with the camera.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';

const F = CONFIG.map.fog;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Where the fog begins on this map: distance from the keep (rounded square). It starts before the nearest road start,
 * so every enemy appears inside the fog, and never later than `depth` before the map edge. */
export function fogStart(paths) {
  let near = Infinity;
  for (const { pts } of paths) near = Math.min(near, Math.max(Math.abs(pts[0].x), Math.abs(pts[0].y)));
  return Math.min(CONFIG.map.half - F.depth, near - F.lead);
}

/** How thick the fog is at (x, y): 0 = clear, 1 = nothing left of the land. `start` from fogStart. */
export function fogAt(start, x, y) {
  // A square with round corners: straight along the sides, a wide arc at the corners.
  const core = start - F.corner;
  const dx = Math.max(0, Math.abs(x) - core); const dy = Math.max(0, Math.abs(y) - core);
  const d = dx && dy ? Math.hypot(dx, dy) : Math.max(dx, dy);
  return smooth((d - F.corner) / F.depth);
}

/** The camera centre stays this far from the keep: it stops before the fog begins, so the view ends in fog, never at a bare edge. */
export function fogBounds(paths) {
  const r = fogStart(paths) - F.camera;
  return { minX: -r, minY: -r, maxX: r, maxY: r };
}

const T = THEME.fog;
const veils = new Map(); // 'start|t' → canvas
const banks = [null, null];

/** The veil for one map and time of day, painted once into a small picture (it is all soft gradient). */
function veil(start, t, reach) {
  const key = start + '|' + t;
  let cv = veils.get(key);
  if (cv) return cv;
  const n = T.veilSize;
  cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d');
  const img = c.createImageData(n, n);
  const [r, g, b] = T.color[t];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n * 2 - 1) * reach; const y = ((j + 0.5) / n * 2 - 1) * reach;
      const o = (j * n + i) * 4;
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b;
      img.data[o + 3] = Math.round(255 * fogAt(start, x, y));
    }
  }
  c.putImageData(img, 0, 0);
  if (veils.size > 6) veils.clear(); // a few maps in one sitting; never a pile of pictures
  veils.set(key, cv);
  return cv;
}

function bank(t) {
  if (banks[t]) return banks[t];
  const n = T.bankSize;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d');
  const [r, g, b] = T.bankColor[t];
  const wash = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  wash.addColorStop(0, `rgba(${r},${g},${b},${T.bankCore})`);
  wash.addColorStop(0.55, `rgba(${r},${g},${b},${T.bankCore * 0.45})`);
  wash.addColorStop(1, `rgba(${r},${g},${b},0)`);
  c.fillStyle = wash;
  c.fillRect(0, 0, n, n);
  return (banks[t] = cv);
}

/** Where bank `i` of `count` floats at time `now`: on the fog's inner rim, drifting slowly along it. Fills and returns `out` { x, y, rx, ry }. */
export function bankPlace(start, i, count, now, out) {
  const side = 2 * (start + T.rim);
  const u = ((i / count + now * T.drift / (4 * side) * (i % 2 ? 1 : 0.6)) % 1) * 4; // 0..4 around the square
  const k = Math.floor(u); const f = (u - k) * side - side / 2;
  const off = start + T.rim + Math.sin(now * T.breathe + i * 2.4) * T.sway + (i % 3) * T.rows;
  out.x = k === 0 ? f : k === 1 ? off : k === 2 ? -f : -off;
  out.y = k === 0 ? -off : k === 1 ? f : k === 2 ? off : -f;
  out.rx = T.bank[0] + (i * 53 % 100) / 100 * (T.bank[1] - T.bank[0]);
  out.ry = out.rx * T.flat;
  return out;
}

const at = { x: 0, y: 0, rx: 0, ry: 0 };

/** Draws the fog over the finished world. `view` is the visible world rect, `blend` 0 = day, 1 = night.
 * Costs nothing while the view shows only clear land (the usual village view). */
export function drawFog(ctx, paths, view, now, blend) {
  const start = fogStart(paths);
  const clear = start - T.bank[1];
  if (view.minX > -clear && view.maxX < clear && view.minY > -clear && view.maxY < clear) return false;
  const reach = CONFIG.map.half + T.beyond;
  const before = ctx.globalAlpha;
  for (let t = 0; t < 2; t++) {
    if (t ? blend <= 0 : blend >= 1) continue;
    ctx.globalAlpha = t ? blend : 1;
    // Only the part of the veil in view (the picture is small, the map is large).
    const x0 = Math.max(-reach, view.minX); const x1 = Math.min(reach, view.maxX);
    const y0 = Math.max(-reach, view.minY); const y1 = Math.min(reach, view.maxY);
    if (x1 > x0 && y1 > y0) {
      const cv = veil(start, t, reach); const k = cv.width / (2 * reach);
      ctx.drawImage(cv, (x0 + reach) * k, (y0 + reach) * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
    }
    const pic = bank(t);
    for (let i = 0; i < T.banks; i++) {
      bankPlace(start, i, T.banks, now, at);
      if (at.x + at.rx < view.minX || at.x - at.rx > view.maxX || at.y + at.ry < view.minY || at.y - at.ry > view.maxY) continue;
      ctx.drawImage(pic, at.x - at.rx, at.y - at.ry, 2 * at.rx, 2 * at.ry);
    }
  }
  ctx.globalAlpha = before;
  return true;
}
