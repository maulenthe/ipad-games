// ART.md F „Kämpfe mit Uhrwerk-Gefühl“: view-only combat and player effects.
// - F1 soft smoke: one pre-rendered soft circle (64 px) per colour, drawn with drawImage + globalAlpha.
// - A fixed particle pool (no allocation per frame) for sparks, shards, gears, rings and violet short-circuits,
//   plus a small pool of scorch marks on the ground. Particles start from new entries in state.fx.
// - Budget (F5): at most CONFIG.anim.fx.maxParts effect parts in the picture (gears always stay); under minZoom no
//   sparks and death shows the gear only; at 3× speed death shards are halved.
// Math.random is used here only (view), never in the simulation.
import { CONFIG } from './config.js';
import { THEME, hexAlpha } from './theme.js';

const TAU = Math.PI * 2;
const X = () => CONFIG.anim.fx;
const C = () => THEME.fx;

// ---------- F1 soft puff ----------

const sprites = new Map(); // colour -> canvas | null (no DOM: plain circle fallback)

function sprite(color) {
  let c = sprites.get(color);
  if (c !== undefined) return c;
  c = null;
  if (typeof document !== 'undefined' && hexAlpha(color, 1)) {
    const px = X().puffPx;
    c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    const r = px / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    for (const [at, a] of X().puffStops) gr.addColorStop(at, hexAlpha(color, a));
    g.fillStyle = gr;
    g.fillRect(0, 0, px, px);
  }
  sprites.set(color, c);
  return c;
}

/** F1: a smoke or steam puff with a soft edge (radius r in world px, centre x, y). */
export function softPuff(ctx, x, y, r, alpha, color) {
  if (alpha <= 0 || r <= 0) return;
  const img = sprite(color);
  const a0 = ctx.globalAlpha;
  ctx.globalAlpha = alpha; // absolute, like the old puffs
  if (img) ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  else {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = a0;
}

// ---------- particle pool ----------

export const KIND = { SPARK: 1, SHARD: 2, GEAR: 3, RING: 4, ZAP: 5 };
const POOL = 72;
const parts = Array.from({ length: POOL }, () => ({
  live: false, kind: 0, x: 0, y: 0, dx: 0, dy: 0, t0: 0, life: 0, size: 0, size2: 0, rot: 0, color: '', alpha: 0, width: 0,
}));
let alive = 0; // live parts without gears (the budget)
let gears = 0;

/** F5 budget (pure): may a new part of `kind` start with `n` parts (without gears) already in the picture? */
export function fxAllowed(n, kind) {
  return kind === KIND.GEAR || n < X().maxParts;
}

/** Parts in the picture (gears included) – for the developer overlay and the F5 check. */
export function fxAlive() {
  return alive + gears;
}

function spawn(kind, x, y, now) {
  if (!fxAllowed(alive, kind)) return null;
  for (const p of parts) {
    if (p.live) continue;
    p.live = true; p.kind = kind; p.x = x; p.y = y; p.dx = 0; p.dy = 0; p.t0 = now; p.life = 0.2;
    p.size = 0; p.size2 = 0; p.rot = 0; p.color = ''; p.alpha = 1; p.width = 1;
    if (kind === KIND.GEAR) gears++; else alive++;
    return p;
  }
  return null;
}

function kill(p) {
  p.live = false;
  if (p.kind === KIND.GEAR) gears--; else alive--;
}

const scorch = Array.from({ length: 8 }, () => ({ live: false, x: 0, y: 0, t0: 0 }));
let scorchNext = 0;

/** Clears every effect (new match, loaded save). */
export function resetFx() {
  for (const p of parts) p.live = false;
  for (const s of scorch) s.live = false;
  alive = 0;
  gears = 0;
}

// ---------- spawners (world px) ----------

/** F3: 3 sparks fly away from the hit point (dir = angle of the incoming shot, or null = any). */
export function spawnSparks(x, y, dir, T, now, zoom) {
  if (zoom < X().minZoom) return;
  const S = X().spark;
  for (let i = 0; i < S.n; i++) {
    const a = (dir ?? Math.random() * TAU) + (Math.random() - 0.5) * 1.6;
    const p = spawn(KIND.SPARK, x, y, now);
    if (!p) return;
    p.dx = Math.cos(a) * S.fly * T; p.dy = Math.sin(a) * S.fly * T;
    p.size = S.len * T; p.life = S.life; p.color = C().spark; p.width = 1.5;
  }
}

/** A ring from r0 to r1 world px (dust, boss death, muzzle steam). */
export function spawnRing(x, y, r0, r1, life, color, alpha, width, now) {
  const p = spawn(KIND.RING, x, y, now);
  if (!p) return;
  p.size = r0; p.size2 = r1; p.life = life; p.color = color; p.alpha = alpha; p.width = width;
}

function spawnShards(x, y, n, color, size, fly, life, T, now) {
  const off = Math.random() * TAU;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * TAU;
    const p = spawn(KIND.SHARD, x, y, now);
    if (!p) return;
    p.dx = Math.cos(a) * fly * T; p.dy = Math.sin(a) * fly * T;
    p.size = size * T; p.life = life; p.color = color; p.rot = a;
  }
}

function spawnGear(x, y, T, now) {
  const D = X().death;
  const p = spawn(KIND.GEAR, x, y, now);
  if (!p) return;
  const a = Math.random() * TAU;
  p.dx = Math.cos(a) * D.roll * T; p.dy = Math.sin(a) * D.roll * T * 0.6;
  p.size = D.gear * T / 2; p.life = D.gearLife; p.color = C().gear; p.rot = Math.random() * TAU;
}

/**
 * F3 death (world px): body-coloured shards plus a brass gear; bosses 3 gears and a brass ring;
 * net enemies (violet) a short-circuit spark instead of a gear. Returns the number of parts started (tests).
 */
export function spawnDeath(type, x, y, T, now, zoom, fast) {
  const D = X().death;
  const d = CONFIG.enemies[type] ?? {};
  const before = alive + gears;
  const near = zoom >= X().minZoom;
  const net = !!d.saboteur;
  if (near) {
    const n = fast ? Math.ceil(D.shards / 2) : D.shards;
    spawnShards(x, y, n, THEME.enemies[type]?.body ?? THEME.danger, D.shard, D.fly, D.life, T, now);
  }
  if (net) {
    const p = spawn(KIND.ZAP, x, y, now);
    if (p) { p.size = D.zapLen * T; p.life = D.zapLife; p.color = C().netZap; }
  } else {
    const g = d.boss ? D.bossGears : 1;
    for (let i = 0; i < g; i++) spawnGear(x, y, T, now);
  }
  if (d.boss) spawnRing(x, y, D.bossRing[0] * T / 2, D.bossRing[1] * T / 2, D.bossRingLife, C().gear, 0.5, 3, now);
  return alive + gears - before;
}

/** F3 mortar impact (world px): grey splinters and a scorch mark on the ground. */
export function spawnImpact(x, y, T, now, zoom) {
  const B = X().blast;
  if (zoom >= X().minZoom) spawnShards(x, y, B.splinters, C().splinter, B.splinter, B.fly, B.life, T, now);
  const s = scorch[scorchNext];
  scorchNext = (scorchNext + 1) % scorch.length;
  s.live = true; s.x = x; s.y = y; s.t0 = now;
}

// ---------- new sim effects → particles ----------

const seen = new WeakSet();
let seenState = null;

function armoured(type) {
  const d = CONFIG.enemies[type];
  return !!d && ((d.armor ?? 0) > 0 || !!d.boss);
}

function enemyById(state, id) {
  for (const e of state.enemies) if (e.id === id) return e;
  return null;
}

/**
 * Starts particles for every new entry of state.fx (death, hits on armour, mortar impacts).
 * A new state (load, new match) marks its old entries as seen and clears the pool. Returns parts started.
 */
export function noteFx(state, T, now, zoom, fast) {
  const fresh = state !== seenState;
  if (fresh) { seenState = state; resetFx(); }
  const before = alive + gears;
  for (const f of state.fx) {
    if (seen.has(f)) continue;
    seen.add(f);
    if (fresh) continue;
    if (f.kind === 'death') spawnDeath(f.type, f.x * T, f.y * T, T, now, zoom, fast);
    else if (f.kind === 'blast') spawnImpact(f.x * T, f.y * T, T, now, zoom);
    else if (f.kind === 'shot' || f.kind === 'hit') {
      const e = enemyById(state, f.id);
      if (!e || !armoured(e.type)) continue;
      const dir = f.kind === 'shot' ? Math.atan2(f.y - f.y2, f.x - f.x2) : null; // back towards the shooter
      spawnSparks(e.x * T, e.y * T, dir, T, now, zoom);
    }
  }
  return alive + gears - before;
}

// ---------- drawing ----------

/** Scorch marks on the path (layer under the enemies). */
export function drawScorch(ctx, T, now) {
  const B = X().blast;
  ctx.fillStyle = C().scorch;
  for (const s of scorch) {
    if (!s.live) continue;
    const f = (now - s.t0) / B.scorchLife;
    if (f >= 1 || f < 0) { s.live = false; continue; }
    ctx.globalAlpha = B.scorchAlpha * (1 - f * f);
    ctx.beginPath(); ctx.ellipse(s.x, s.y, B.scorch * T / 2, B.scorch * T * 0.4, 0, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function gearPath(ctx, r) {
  const teeth = 6;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * TAU;
    const a1 = ((i + 1) / (teeth * 2)) * TAU;
    const rr = i % 2 === 0 ? r : r * 0.72;
    ctx.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
    ctx.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
  }
  ctx.closePath();
}

/** Sparks, shards, gears, rings and violet short-circuits (layer above the enemies). */
export function drawParticles(ctx, T, now) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const p of parts) {
    if (!p.live) continue;
    const f = (now - p.t0) / p.life;
    if (f >= 1 || f < 0) { kill(p); continue; }
    const e = 1 - (1 - f) * (1 - f); // ease out
    if (p.kind === KIND.SPARK) {
      const x = p.x + p.dx * e;
      const y = p.y + p.dy * e;
      const k = p.size / Math.hypot(p.dx, p.dy || 1e-6);
      ctx.globalAlpha = 1 - f;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.width;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.dx * k, y - p.dy * k); ctx.stroke();
    } else if (p.kind === KIND.SHARD) {
      const x = p.x + p.dx * e;
      const y = p.y + p.dy * e;
      const s = p.size * (1 - f * 0.4);
      ctx.globalAlpha = 1 - f;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = p.rot + f * 4 + (i / 3) * TAU;
        ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
      }
      ctx.closePath(); ctx.fill();
    } else if (p.kind === KIND.GEAR) {
      // rolls away, one turn, fades out (ART F3 „Tod (Uhrwerk)“)
      const x = p.x + p.dx * e;
      const y = p.y + p.dy * e;
      ctx.globalAlpha = f < 0.5 ? 1 : 1 - (f - 0.5) * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.rot + e * TAU);
      gearPath(ctx, p.size);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = C().gearRim;
      ctx.lineWidth = Math.max(1, p.size * 0.18);
      ctx.stroke();
      ctx.fillStyle = C().gearRim;
      ctx.beginPath(); ctx.arc(0, 0, p.size * 0.28, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (p.kind === KIND.RING) {
      ctx.globalAlpha = p.alpha * (1 - f);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.width;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size + (p.size2 - p.size) * e, 0, TAU); ctx.stroke();
    } else if (p.kind === KIND.ZAP) {
      ctx.globalAlpha = 1 - f;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const n = 4;
      for (let i = 0; i <= n; i++) {
        const u = i / n - 0.5;
        const j = i % 2 === 0 ? -1 : 1;
        ctx.lineTo(p.x + u * p.size, p.y + j * p.size * 0.18 * (0.6 + Math.random() * 0.8));
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Zigzag points for a tesla arc (F2): `segs` segments, side offset ±jitter world px; a new seed each frame. */
export function zigzag(ctx, x1, y1, x2, y2, segs, jitter, seed) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const h = Math.sin((seed + i) * 12.9898) * 43758.5453;
    const o = ((h - Math.floor(h)) * 2 - 1) * jitter;
    ctx.lineTo(x1 + dx * u + nx * o, y1 + dy * u + ny * o);
  }
  ctx.lineTo(x2, y2);
}
