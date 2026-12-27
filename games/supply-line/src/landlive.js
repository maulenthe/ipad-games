// What moves on the painted landscape (landart.js): crowns and hedges lean in the wind, water glints, a cloud shadow
// crosses now and then, buildings throw a soft shadow. Drawn every frame on the resting ground bitmap, no allocation.
// „Bewegung reduzieren“ of the system: the trees stand still, no cloud, no glints.
import { LAND } from './land-theme.js';
import { CELL, CROWN, HEDGE, mipFor } from './landart.js';
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

/** Lean of a crown at time t (share of its height, −lean … lean): its own swing times the gust that crosses the map. */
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

function softBox() { // one soft dark square for every building
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  g.shadowColor = LAND.building.color;
  g.shadowBlur = 12;
  g.shadowOffsetX = 100;
  g.fillRect(-86, 14, 36, 36);
  return c;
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
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(3, 8); g.quadraticCurveTo(32, 1, 61, 7); g.stroke();
  return c;
}

export function createLandLive(ctx) {
  const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let box = null;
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
        const p = now * 0.55 + G[i + 3];
        const a = Math.sin(p);
        if (a <= 0.05) continue;
        const len = G[i + 2];
        ctx.globalAlpha = a * LAND.water.alpha;
        ctx.drawImage(glint, x - len / 2 + Math.cos(p) * -0.12 * T, y, len, len * 0.19);
      }
    }

    const B = LAND.building;
    box ??= softBox();
    if (box) {
      ctx.globalAlpha = B.alpha;
      for (const b of state.buildings) {
        const s = (CONFIG.buildings[b.type]?.size ?? 1) * T;
        const x = b.col * T;
        const y = b.row * T;
        if (x + 2 * s < cull.x0 || x - s > cull.x1 || y + 2 * s < cull.y0 || y - s > cull.y1) continue;
        const g = s * (1 + B.grow) * 1.5;
        ctx.drawImage(box, x + s / 2 - g / 2 + B.dx * T, y + s / 2 - g / 2 + B.dy * T, g, g);
      }
    }
    ctx.globalAlpha = 1;

    const L = live.crowns;
    const { mips } = live.sprites;
    for (let i = 0; i < L.length; i += CROWN) {
      const x = L[i];
      const y = L[i + 1];
      const s = L[i + 2];
      const reach = L[i + 5] || s;
      if (x + reach < cull.x0 || x - reach > cull.x1 || y + reach < cull.y0 || y - reach > cull.y1) continue;
      const cell = L[i + 3];
      const lean = still ? 0 : leanAt(now, x, L[i + 4]);
      if (cell >= 0) { // leans around its foot: the top moves, the trunk stays
        const m = mipFor(s * k);
        const c = CELL >> m;
        ctx.setTransform(k, 0, -lean * k, k, ox + x * k, oy + y * k);
        ctx.drawImage(mips[m], (cell % 4) * c, (cell >> 2) * c, c, c, -s / 2, -s * 0.92, s, s);
      } else { // a hedge breathes across its length
        const m = mipFor(s * 2 * k);
        const q = 1 / (1 << m);
        const len = L[i + 5];
        const o = lean * s * 0.8;
        if (L[i + 6]) ctx.setTransform(0, -k, k, 0, ox + (x + o) * k, oy + y * k);
        else ctx.setTransform(k, 0, 0, k, ox + x * k, oy + (y + o) * k);
        ctx.drawImage(mips[m], 0, HEDGE.y * q, HEDGE.w * q, HEDGE.h * q, -len / 2, -s / 2, len, s);
      }
    }
    ctx.setTransform(k, 0, 0, k, ox, oy);

    const at = still ? -1 : cloudAt(now);
    if (at >= 0 && (cloud ??= cloudBitmap())) {
      const C = LAND.cloud;
      const span = state.world.cols + C.w;
      const n = Math.floor(now / C.period); // every cloud takes its own row
      const row = ((n * 0.618) % 1) * state.world.rows * 0.7 - 1;
      ctx.globalAlpha = C.alpha / 0.55; // over the frame too: the light of the room changes
      ctx.drawImage(cloud, (at * span - C.w) * T, (row + at * 3) * T, C.w * T, C.h * T);
      ctx.globalAlpha = 1;
    }
  };
}
