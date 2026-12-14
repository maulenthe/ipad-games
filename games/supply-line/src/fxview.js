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

export const KIND = { SPARK: 1, SHARD: 2, GEAR: 3, RING: 4, ZAP: 5, PUFF: 6, EYE: 7, RICO: 8, PLATE: 9, SNOW: 10 };
const POOL = 72;
const parts = Array.from({ length: POOL }, () => ({
  live: false, kind: 0, x: 0, y: 0, dx: 0, dy: 0, t0: 0, life: 0, size: 0, size2: 0, rot: 0, color: '', alpha: 0, width: 0,
}));
let alive = 0; // live parts without gears (the budget)
let gears = 0;

/** F5 budget (pure): may a new part of `kind` start with `n` parts (without gears) already in the picture? */
export function fxAllowed(n, kind) {
  return kind === KIND.GEAR || kind === KIND.EYE || n < X().maxParts; // the boss eye counts like a gear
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
    if (kind === KIND.GEAR || kind === KIND.EYE) gears++; else alive++;
    return p;
  }
  return null;
}

function kill(p) {
  p.live = false;
  if (p.kind === KIND.GEAR || p.kind === KIND.EYE) gears--; else alive--;
}

const scorch = Array.from({ length: 8 }, () => ({ live: false, x: 0, y: 0, t0: 0, size: 0, life: 0 })); // size in tiles, life in s
let scorchNext = 0;
// POLISH 5 (ART F2): acid puddles on the ground (world px), the oldest makes room; size in tiles, life in s
const pools = Array.from({ length: CONFIG.anim.fx.acidPool.max }, () => ({ live: false, x: 0, y: 0, t0: 0 }));

/** Clears every effect (new match, loaded save). */
export function resetFx() {
  for (const p of parts) p.live = false;
  for (const s of scorch) s.live = false;
  for (const p of pools) p.live = false;
  for (const f of falls) f.live = false;
  bounceSeen.clear();
  towerHits.clear();
  alive = 0;
  gears = 0;
}

// ---------- spawners (world px) ----------

// ART W3 (winter day): the biome's hit look ({ color, alpha, life, size, max }) or null – set by noteFx per frame.
let snowHit = null;

/** ART W3: a snow breath instead of sparks – soft white puff, Ø grows to `size` tiles, fades in `life` s, ≤ `max` live. */
export function spawnSnow(x, y, T, now, S) {
  let n = 0;
  for (const p of parts) if (p.live && p.kind === KIND.SNOW) n++;
  if (n >= S.max) return null;
  const p = spawn(KIND.SNOW, x, y, now);
  if (p) { p.size = S.size * 0.25 * T; p.size2 = S.size * 0.5 * T; p.life = S.life; p.alpha = S.alpha; p.color = S.color; }
  return p;
}

/** F3: 3 sparks fly away from the hit point (dir = angle of the incoming shot, or null = any). */
export function spawnSparks(x, y, dir, T, now, zoom, color = C().spark) {
  if (zoom < X().minZoom) return;
  if (snowHit) { spawnSnow(x, y, T, now, snowHit); return; } // ART W3: on snow a white breath, no gold
  const S = X().spark;
  for (let i = 0; i < S.n; i++) {
    const a = (dir ?? Math.random() * TAU) + (Math.random() - 0.5) * 1.6;
    const p = spawn(KIND.SPARK, x, y, now);
    if (!p) return;
    p.dx = Math.cos(a) * S.fly * T; p.dy = Math.sin(a) * S.fly * T;
    p.size = S.len * T; p.life = S.life; p.color = color; p.width = 1.5;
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
    const g = d.boss ? D.bossGears : type === 'airship' ? AIR().shipGears : 1;
    for (let i = 0; i < g; i++) spawnGear(x, y, T, now);
  }
  if (type === 'airship') {
    const R = AIR().shipRing;
    spawnRing(x, y, R[0] * T / 2, R[1] * T / 2, AIR().shipRingLife, C().gear, 0.5, 2, now);
  }
  if (d.boss) {
    spawnRing(x, y, D.bossRing[0] * T / 2, D.bossRing[1] * T / 2, D.bossRingLife, C().gear, 0.5, 3, now);
    const S = CONFIG.anim.boss.scorch; // ART E3.4: a big scorch mark where the boss fell (one of the 8 marks)
    spawnScorch(x, y, now, S.size, S.life);
    // POLISH 5 (ART F3): the eye stays lit while the boss falls apart and goes out last (a gear-class part: never cut)
    const p = spawn(KIND.EYE, x, y + (d.radius ?? 0) * T * 0.2, now);
    if (p) {
      p.size = (d.radius ?? 0) * T * 0.2; p.size2 = THEME.boss.eye.r * T; p.life = D.eyeHold + D.eyeFade;
      p.color = THEME.enemies[type]?.core ?? C().spark; p.alpha = THEME.boss.eye.alpha[1];
    }
  }
  return alive + gears - before;
}

/** F3 mortar impact (world px): grey splinters and a scorch mark on the ground. */
export function spawnImpact(x, y, T, now, zoom) {
  const B = X().blast;
  if (zoom >= X().minZoom) spawnShards(x, y, B.splinters, C().splinter, B.splinter, B.fly, B.life, T, now);
  spawnScorch(x, y, now, B.scorch, B.scorchLife);
}

/**
 * POLISH 5 (ART F2): an acid jet from the sprayer at (x, y) world px with aim `a` and range `range` tiles leaves a
 * puddle ahead of it. A jet near a live puddle renews that puddle (a spraying tower keeps one puddle, not a trail).
 */
export function spawnAcidPool(x, y, a, range, T, now) {
  const P = X().acidPool;
  const px = x + Math.cos(a) * range * P.at * T;
  const py = y + Math.sin(a) * range * P.at * T;
  const near = P.merge * T;
  let slot = null;
  for (const p of pools) {
    if (p.live && now - p.t0 < P.life && Math.hypot(p.x - px, p.y - py) < near) { p.t0 = now; return p; }
    if (!slot && (!p.live || now - p.t0 >= P.life)) slot = p;
  }
  if (!slot) for (const p of pools) if (!slot || p.t0 < slot.t0) slot = p; // all live: the oldest makes room
  slot.live = true; slot.x = px; slot.y = py; slot.t0 = now;
  return slot;
}

/** Live acid puddles as [{ x, y }] (tests). */
export function acidPools() {
  return pools.filter((p) => p.live).map((p) => ({ x: p.x, y: p.y }));
}

/** Live scorch marks as [{ x, y, size }] (tests). */
export function scorchMarks() {
  return scorch.filter((s) => s.live).map((s) => ({ x: s.x, y: s.y, size: s.size }));
}

/** A scorch mark on the ground (world px), `size` tiles wide, for `life` s; the oldest of the 8 makes room. */
function spawnScorch(x, y, now, size, life) {
  const s = scorch[scorchNext];
  scorchNext = (scorchNext + 1) % scorch.length;
  s.live = true; s.x = x; s.y = y; s.t0 = now; s.size = size; s.life = life;
}

// ---------- ART B3.5 Luftkampf ----------

const AIR = () => X().air;
const falls = Array.from({ length: 24 }, () => ({ live: false, type: '', x: 0, y: 0, t0: 0, dur: 0, phase: 0 }));

/**
 * POLISH 5: tiles an enemy of this type is drawn above its place on the map (air enemies only, 0 for the ground).
 * Its ground shadow (airShadow, from the body) then lies about on its place, apart from the runners on the same lane.
 */
export function airLift(type) {
  return CONFIG.enemies[type]?.air ? AIR().lift : 0;
}

/** Ground shadow of an air enemy in world px from its body (radius r): [dx, dy], or null for ground enemies. */
export function airShadow(type, r, T) {
  if (!CONFIG.enemies[type]?.air) return null;
  if (type === 'airship') return [AIR().shipShadow[0] * T, AIR().shipShadow[1] * T];
  return [0, r * 1.4];
}

/** Dark burst puffs in the picture right now (the B3.5 limit of 6). */
function puffsAlive() {
  let n = 0;
  for (const p of parts) if (p.live && p.kind === KIND.PUFF) n++;
  return n;
}

/**
 * B3.5 flak burst at (x, y) world px with blast radius r px, starting `delay` s later (the shell is still flying):
 * a ring of exactly the blast radius, a dark puff (≤ maxPuffs; none from `crowd` flyers on) and 4 gold sparks.
 * Returns the parts started (tests).
 */
export function spawnBurst(x, y, r, T, now, zoom, flyers, delay = 0) {
  const A = AIR();
  const t0 = now + delay;
  const before = alive + gears;
  spawnRing(x, y, r * 0.92, r, A.ringLife, C().flakRing, A.ringAlpha, A.ringW, t0);
  if (flyers >= A.crowd) return alive + gears - before;
  if (puffsAlive() < A.maxPuffs) {
    const p = spawn(KIND.PUFF, x, y, t0);
    if (p) { p.size = A.puff[0] * T; p.size2 = A.puff[1] * T; p.life = A.puffLife; p.alpha = A.puffAlpha; p.color = C().flakPuff; }
  }
  if (zoom >= X().minZoom) {
    for (let i = 0; i < A.sparks; i++) {
      const a = (i / A.sparks) * TAU + Math.random() * 0.8;
      const p = spawn(KIND.SPARK, x, y, t0);
      if (!p) break;
      p.dx = Math.cos(a) * X().spark.fly * T; p.dy = Math.sin(a) * X().spark.fly * T;
      p.size = X().spark.len * T; p.life = X().spark.life; p.color = C().spark; p.width = 1.5;
    }
  }
  return alive + gears - before;
}

/** B3.5: a shot flyer falls onto its shadow (air ship: turns 90° and sinks) – then dies there (F3). */
function spawnFall(type, x, y, now) {
  for (const f of falls) {
    if (f.live) continue;
    f.live = true; f.type = type; f.x = x; f.y = y; f.t0 = now;
    f.dur = type === 'airship' ? AIR().shipFall : AIR().fall;
    f.phase = Math.random() * 10;
    return f.dur;
  }
  return 0;
}

/** Falls in progress (tests). */
export function fallsAlive() {
  let n = 0;
  for (const f of falls) if (f.live) n++;
  return n;
}

/**
 * Draws the falling flyers (layer of the enemies). `shape(ctx, type, x, y, r, phase, flash, shadow)` is the enemy
 * drawer of render.js; the shadow stays on the ground while the body sinks onto it.
 */
export function drawFalls(ctx, T, now, shape) {
  const A = AIR();
  for (const f of falls) {
    if (!f.live) continue;
    const k = (now - f.t0) / f.dur;
    if (k >= 1 || k < 0) { f.live = false; continue; }
    const e = k * k; // falls faster and faster
    const r = CONFIG.enemies[f.type].radius * T;
    const [sx, sy] = airShadow(f.type, r, T);
    const ship = f.type === 'airship';
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = THEME.shade;
    ctx.beginPath();
    if (ship) ctx.ellipse(f.x + sx, f.y + sy, 0.6 * T, 0.25 * T, 0, 0, TAU);
    else ctx.ellipse(f.x + sx, f.y + sy, r * 0.8, r * 0.25, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.translate(f.x + sx * e, f.y + sy * e);
    if (ship) ctx.rotate((Math.PI / 2) * e);
    shape(ctx, f.type, 0, 0, r * (1 - (1 - A.shrink) * e), f.phase, 0, false);
    ctx.restore();
  }
}

// ---------- new sim effects → particles ----------

const seen = new WeakSet();
let seenState = null;

function armoured(type) {
  const d = CONFIG.enemies[type];
  return !!d && ((d.armor ?? 0) > 0 || !!d.boss);
}

// ---------- ART T „Panzer spricht“: Abprall, Kratzer, Durchschlag ----------

const G = () => X().grade;
const bounceSeen = new Map(); // enemy id -> view time of its last bounce picture (T3: one per `gap` s)
const towerHits = new Map(); // tower id -> { at: Float64Array, bounce: Uint8Array, i, vis, t } (T2, last 32 hits)
const HITS = 32;

/** T3: kills the oldest live part of `kind` if `max` of them are in the picture already. */
function makeRoom(kind, max) {
  let n = 0;
  let oldest = null;
  for (const p of parts) {
    if (!p.live || p.kind !== kind) continue;
    n++;
    if (!oldest || p.t0 < oldest.t0) oldest = p;
  }
  if (n >= max && oldest) kill(oldest);
}

/**
 * ART T1 picture of a graded hit on an enemy at (cx, cy) world px with radius r px; dir = angle from the enemy
 * towards the source. The picture sits on the rim towards the source; a Durchschlag leaves at the back.
 * Returns the parts started (tests).
 */
export function spawnGradeHit(grade, acid, cx, cy, r, dir, T, now, zoom, day) {
  const g = G();
  const x = cx + Math.cos(dir) * r;
  const y = cy + Math.sin(dir) * r;
  const before = alive + gears;
  const near = zoom >= g.minZoom;
  if (grade === 1) { // Abprall: ping ring always, a ricochet streak off the impact direction when near
    const color = day ? C().ricoDay : C().rico;
    const P = g.ping;
    spawnRing(x, y, P.r[0] * T, P.r[1] * T, P.life, color, P.alpha, P.width, now);
    if (near) {
      makeRoom(KIND.RICO, g.maxRico);
      const R = g.rico;
      const a = dir + (Math.random() < 0.5 ? -R.angle : R.angle);
      const p = spawn(KIND.RICO, x, y, now);
      if (p) {
        p.dx = Math.cos(a) * R.fly * T; p.dy = Math.sin(a) * R.fly * T;
        p.size = R.len * T; p.life = R.life; p.color = color; p.alpha = R.alpha; p.width = R.width;
      }
    }
  } else if (grade === 3) { // Durchschlag: orange sparks out of the back, one armour plate falls
    if (near) {
      const S = g.pierce;
      for (let i = 0; i < S.n; i++) {
        const a = dir + Math.PI + (Math.random() - 0.5) * S.spread;
        const p = spawn(KIND.SPARK, cx - Math.cos(dir) * r, cy - Math.sin(dir) * r, now); // out of the back
        if (!p) break;
        p.dx = Math.cos(a) * S.fly * T; p.dy = Math.sin(a) * S.fly * T;
        p.size = S.len * T; p.life = S.life; p.color = C().impact; p.width = 1.5;
      }
      makeRoom(KIND.PLATE, g.maxPlates);
      const L = g.plate;
      const p = spawn(KIND.PLATE, x, y, now);
      if (p) { p.dy = L.fall * T; p.size = L.size * T; p.life = L.life; p.color = C().splinter; p.rot = Math.random() * TAU; }
    }
  } else { // Kratzer: as before (F3), by day in the darker orange
    spawnSparks(x, y, dir, T, now, zoom, day ? C().sparkDay : C().spark);
  }
  if (acid && near) { // Säure kippt den Grad: two acid bubbles at the hit point
    const B = g.bubble;
    for (let i = 0; i < B.n; i++) {
      const off = (i - (B.n - 1) / 2) * B.r[1] * 2 * T;
      spawnRing(x + off, y - Math.abs(off), B.r[0] * T, B.r[1] * T, B.life, C().acid, B.alpha, B.width, now);
    }
  }
  return alive + gears - before;
}

/** T2: notes a graded hit of tower `id` (view time `now`). */
export function noteTowerHit(id, bounce, now) {
  let h = towerHits.get(id);
  if (!h) { h = { at: new Float64Array(HITS).fill(-1e9), bounce: new Uint8Array(HITS), i: 0, vis: 0, t: now }; towerHits.set(id, h); }
  h.at[h.i] = now;
  h.bounce[h.i] = bounce ? 1 : 0;
  h.i = (h.i + 1) % HITS;
}

/** T2 (pure on the tracker): true if ≥ markShare of ≥ markMin hits in the last markWindow s bounced. */
export function bouncing(id, now) {
  const h = towerHits.get(id);
  if (!h) return false;
  const g = G();
  let n = 0;
  let b = 0;
  for (let i = 0; i < HITS; i++) if (now - h.at[i] <= g.markWindow) { n++; b += h.bounce[i]; }
  return n >= g.markMin && b >= n * g.markShare;
}

/**
 * ART T2: the bounce mark at the top right of every tower whose hits mostly bounce (combat phase only; fades in and
 * out in markFade s). Pair with the panel word „Bolzen prallen ab“.
 */
export function drawBounceMarks(ctx, state, T, now, day) {
  if (!towerHits.size) return;
  const g = G();
  const wave = state.phase === 'wave';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = day ? C().ricoDay : C().rico;
  ctx.lineWidth = g.markWidth;
  for (const [id, h] of towerHits) {
    const dt = Math.max(0, now - h.t);
    h.t = now;
    const on = wave && bouncing(id, now);
    h.vis = Math.min(1, Math.max(0, h.vis + (on ? 1 : -1) * dt / g.markFade));
    if (h.vis <= 0) {
      if (now - h.at[(h.i + HITS - 1) % HITS] > g.markWindow) towerHits.delete(id); // quiet tower: forget it
      continue;
    }
    const b = state.buildings.find((x) => x.id === id);
    if (!b) { towerHits.delete(id); continue; }
    const size = CONFIG.buildings[b.type]?.size ?? 1;
    const cx = (b.col + size / 2 + size * g.markAt) * T;
    const cy = (b.row + size / 2 - size * g.markAt) * T;
    const s = g.mark * T;
    ctx.globalAlpha = g.markAlpha * h.vis;
    ctx.beginPath(); // two short strokes in an angle: the ricochet shape
    ctx.moveTo(cx - s * 0.45, cy - s * 0.4);
    ctx.lineTo(cx - s * 0.05, cy + s * 0.4);
    ctx.lineTo(cx + s * 0.55, cy - s * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function enemyById(state, id) {
  for (const e of state.enemies) if (e.id === id) return e;
  return null;
}

/**
 * Starts particles for every new entry of state.fx (death, hits on armour, mortar impacts).
 * A new state (load, new match) marks its old entries as seen and clears the pool. Returns parts started.
 */
export function noteFx(state, T, now, zoom, fast, speed = fast ? 3 : 1, day = false, hit = null) {
  snowHit = hit;
  const fresh = state !== seenState;
  if (fresh) { seenState = state; resetFx(); }
  const before = alive + gears;
  for (const f of state.fx) {
    if (seen.has(f)) continue;
    seen.add(f);
    if (fresh) continue;
    if (f.kind === 'death') {
      const sh = airShadow(f.type, (CONFIG.enemies[f.type]?.radius ?? 0) * T, T);
      if (!sh) { spawnDeath(f.type, f.x * T, f.y * T, T, now, zoom, fast); continue; }
      const up = airLift(f.type) * T; // the fall starts at the drawn body (POLISH 5)
      const wait = spawnFall(f.type, f.x * T, f.y * T - up, now); // B3.5: the death shows where it lands
      spawnDeath(f.type, f.x * T + sh[0], f.y * T - up + sh[1], T, now + wait, zoom, fast);
    } else if (f.kind === 'flak') {
      let flyers = 0;
      for (const e of state.enemies) if (e.hp > 0 && CONFIG.enemies[e.type]?.air) flyers++;
      const delay = (f.max * AIR().flight) / Math.max(1, speed); // the burst waits for its shell
      spawnBurst(f.x2 * T, (f.y2 - AIR().lift) * T, f.r * T, T, now, zoom, flyers, delay); // flak hits only air (lifted)
    }
    else if (f.kind === 'blast') spawnImpact(f.x * T, f.y * T, T, now, zoom);
    else if (f.kind === 'flame' && f.acid) spawnAcidPool(f.x * T, f.y * T, f.a, f.r, T, now);
    else if (f.kind === 'shot' || f.kind === 'hit') {
      const e = enemyById(state, f.id);
      if (!e || !armoured(e.type)) continue;
      const ex = e.x * T;
      const ey = (e.y - airLift(e.type)) * T;
      if (!f.grade) { // no armour grade (a boss without armour, a hit on a shield): sparks as before
        spawnSparks(ex, ey, f.kind === 'shot' ? Math.atan2(f.y - f.y2, f.x - f.x2) : null, T, now, zoom);
        continue;
      }
      // ART T1: the picture sits on the enemy rim towards the source (the tower, or the blast centre of a splash)
      const dir = f.kind === 'shot' ? Math.atan2(f.y - f.y2, f.x - f.x2)
        : f.x != null ? Math.atan2(f.y - e.y, f.x - e.x) : Math.random() * TAU;
      if (f.src != null) noteTowerHit(f.src, f.grade === 1, now);
      if (f.grade === 1) { // T3: one bounce picture per enemy every `gap` s (Bolzenhagel fires very often)
        if (now - (bounceSeen.get(e.id) ?? -1e9) < G().gap) continue;
        if (bounceSeen.size > 256) bounceSeen.clear();
        bounceSeen.set(e.id, now);
      }
      spawnGradeHit(f.grade, f.acid, ex, ey, (CONFIG.enemies[e.type].radius ?? 0.3) * T, dir, T, now, zoom, day);
    }
  }
  snowHit = null;
  return alive + gears - before;
}

// ---------- drawing ----------

/** Scorch marks on the path (layer under the enemies). */
export function drawScorch(ctx, T, now) {
  const B = X().blast;
  ctx.fillStyle = C().scorch;
  for (const s of scorch) {
    if (!s.live) continue;
    const f = (now - s.t0) / s.life;
    if (f >= 1 || f < 0) { s.live = false; continue; }
    ctx.globalAlpha = B.scorchAlpha * (1 - f * f);
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.size * T / 2, s.size * T * 0.4, 0, 0, TAU); ctx.fill();
  }
  // POLISH 5 (ART F2): acid puddles – a flat green ellipse with a brighter rim, fading out at the end of its life
  const P = X().acidPool;
  const rx = (P.size * T) / 2;
  ctx.fillStyle = C().acid;
  ctx.strokeStyle = C().acid;
  ctx.lineWidth = Math.max(1, T * 0.03);
  for (const p of pools) {
    if (!p.live) continue;
    const f = (now - p.t0) / P.life;
    if (f >= 1 || f < 0) { p.live = false; continue; }
    const k = 1 - f * f;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, rx * 0.6, 0, 0, TAU);
    ctx.globalAlpha = P.alpha * k; ctx.fill();
    ctx.globalAlpha = P.rimAlpha * k; ctx.stroke();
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
    if (f >= 1) { kill(p); continue; }
    if (f < 0) continue; // delayed start (a flak burst waits for its shell, a shot flyer for its fall)
    const e = 1 - (1 - f) * (1 - f); // ease out
    if (p.kind === KIND.SPARK || p.kind === KIND.RICO) {
      const x = p.x + p.dx * e;
      const y = p.y + p.dy * e;
      const k = p.size / Math.hypot(p.dx, p.dy || 1e-6);
      ctx.globalAlpha = p.alpha * (1 - f);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.width;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.dx * k, y - p.dy * k); ctx.stroke();
    } else if (p.kind === KIND.PLATE) { // ART T1: an armour plate falls onto the path and turns 90°
      const s = p.size;
      const a = p.rot + f * X().grade.plate.turn;
      const y = p.y + p.dy * f * f;
      ctx.globalAlpha = 1 - f;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) ctx.lineTo(p.x + Math.cos(a + (i / 3) * TAU) * s, y + Math.sin(a + (i / 3) * TAU) * s);
      ctx.closePath(); ctx.fill();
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
    } else if (p.kind === KIND.PUFF || p.kind === KIND.SNOW) {
      // ART B3.5 dark burst puff / ART W3 snow breath: dark burst puff, Ø grows, fades, soft edge (F1)
      softPuff(ctx, p.x, p.y, p.size + (p.size2 - p.size) * e, p.alpha * (1 - f), p.color);
    } else if (p.kind === KIND.EYE) {
      // POLISH 5 (ART F3): the boss eye glows on, then goes out last – glow and core fade in the last eyeFade s
      const D = X().death;
      const k = Math.min(1, Math.max(0, (D.eyeHold + D.eyeFade - f * p.life) / D.eyeFade));
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * k;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size2 * (0.6 + 0.4 * k), 0, TAU); ctx.fill();
      ctx.globalAlpha = k;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * k), 0, TAU); ctx.fill();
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
