// What moves on the field map (landart.js): trees lean a little in the wind, light strokes breathe on the water, a cloud
// tints the paper now and then. Drawn every frame on the resting ground bitmap, no allocation.
// „Bewegung reduzieren“ of the system: the trees stand still, no cloud, no strokes.
import { LAND } from './land-theme.js';
import { CROWN } from './landart.js';
import { CELL, mipFor } from './signs.js';

const TAU = Math.PI * 2;

/** Lean of a tree at time t (share of its height, −lean … lean): its own swing times the gust that crosses the map. */
export function leanAt(t, x, phase) {
  const W = LAND.sway;
  const gust = 0.45 + 0.55 * Math.sin(t * TAU * 0.09 - x * 0.0045);
  return W.lean * (0.35 + 0.65 * gust * gust) * (0.7 * Math.sin(t * TAU * W.gust + phase) + 0.3 * Math.sin(t * TAU * W.cross + phase * 1.7));
}

/** Cloud position 0..1 across the map at time t, or −1 while the sky is clear. */
export function cloudAt(t) {
  const C = LAND.cloud;
  const s = t % C.period;
  return s < C.cross ? s / C.cross : -1;
}

function cloudBitmap() {
  const c = document.createElement('canvas');
  c.width = 192; c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null;
  for (const [x, y, r] of [[58, 70, 52], [96, 56, 56], [134, 72, 50], [88, 84, 44], [118, 44, 40]]) {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, LAND.cloud.color[0]);
    s.addColorStop(1, LAND.cloud.color[1]);
    g.fillStyle = s;
    g.fillRect(0, 0, 192, 128);
  }
  return c;
}

function glintBitmap() { // a short brush stroke of light
  const c = document.createElement('canvas');
  c.width = 64; c.height = 12;
  const g = c.getContext('2d');
  if (!g) return null;
  const s = g.createLinearGradient(0, 0, 64, 0);
  s.addColorStop(0, LAND.water.glint[0]);
  s.addColorStop(0.5, LAND.water.glint[1]);
  s.addColorStop(1, LAND.water.glint[0]);
  g.strokeStyle = s;
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(3, 8); g.quadraticCurveTo(32, 1, 61, 7); g.stroke();
  return c;
}

export function createLandLive(ctx) {
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let cloud = null;
  let glint = null;

  /** live: the list of the terrain bitmap in use (undefined: flat look, nothing to do). cull in world px. */
  return function drawLandLive(live, state, T, cam, dpr, now, cull) {
    if (!live) return;
    const still = calm?.matches ?? false;
    const k = cam.zoom * dpr;
    const ox = (cam.viewW / 2 - cam.x * cam.zoom) * dpr;
    const oy = (cam.viewH / 2 - cam.y * cam.zoom) * dpr;

    if (!still && (glint ??= glintBitmap())) {
      const G = live.glints;
      for (let i = 0; i < G.length; i += 4) {
        const x = G[i];
        const y = G[i + 1];
        if (x < cull.x0 - T || x > cull.x1 + T || y < cull.y0 || y > cull.y1) continue;
        const p = now * 0.45 + G[i + 3];
        const a = Math.sin(p);
        if (a <= 0.05) continue;
        const len = G[i + 2];
        ctx.globalAlpha = a * LAND.water.alpha;
        ctx.drawImage(glint, x - len / 2 + Math.cos(p) * -0.12 * T, y, len, len * 0.19);
      }
    }
    ctx.globalAlpha = 1;

    const L = live.trees;
    for (let i = 0; i < L.length; i += CROWN) {
      const x = L[i];
      const y = L[i + 1];
      const s = L[i + 2];
      if (x + s < cull.x0 || x - s > cull.x1 || y < cull.y0 || y - s > cull.y1) continue;
      const lean = still ? 0 : leanAt(now, x, L[i + 4]); // around its foot: the top moves, the trunk stays
      const m = mipFor(s * k);
      ctx.setTransform(k, 0, -lean * k, k, ox + x * k, oy + y * k);
      ctx.drawImage(live.signs[L[i + 3]].mips[m], 0, 0, CELL >> m, CELL >> m, -s / 2, -s * 0.95, s, s);
    }
    ctx.setTransform(k, 0, 0, k, ox, oy);

    const at = still ? -1 : cloudAt(now);
    if (at >= 0 && (cloud ??= cloudBitmap())) {
      const C = LAND.cloud;
      const span = state.world.cols + C.w;
      const n = Math.floor(now / C.period); // every cloud takes its own row
      const row = ((n * 0.618) % 1) * state.world.rows * 0.7 - 1;
      ctx.globalAlpha = C.alpha / 0.55;
      ctx.drawImage(cloud, (at * span - C.w) * T, (row + at * 3) * T, C.w * T, C.h * T);
      ctx.globalAlpha = 1;
    }
  };
}
