// NK-134 render-only animals: sheep graze on open ground beside each farm (one more with each farm level) and trot to
// the lee of the farmhouse at dusk, where they lie down for the night; hens peck beside each house garden and go in at dusk.
// Positions come from the day–night blend (0 day … 1 night), so a dusk that turns back mid-way turns the animals back too.
// Draws only, never changes state.
import { THEME } from './theme.js';
import { drawStamp, oval } from './drawing.js';
import { groundAt } from './sim/terrain.js';
import { col, hillFace, rnd, villageLanes } from './landscape.js';
import { free } from './village-props.js';

const A = THEME.life.animals;
const V = THEME.village;
const OPEN = new Set(['meadow', 'hill']);
let flockKey = '';
let flock = [];
let henKey = '';
let hens = [];

/** The pasture of farm `s`: the first spot of open ground beside its fields that no building, road or other farm takes. */
export function pasture(state, T, s, farms) {
  const away = Math.atan2(s.y, s.x);
  const grow = V.field.grow * (s.building.level - 1);
  for (const [da, dist] of A.pastures) {
    const d = dist > V.fenceRadius ? dist + grow : dist;
    const x = s.x + Math.cos(away + da) * d;
    const y = s.y + Math.sin(away + da) * d * V.field.squash;
    if (!free(state, T, x, y, A.spread, s)) continue;
    if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => OPEN.has(groundAt(T, x + u * A.spread, y + v * A.spread)))) continue;
    if (farms.some((f) => f !== s && onFields(f, x, y))) continue;
    return [x, y];
  }
  return null;
}

/** True when (x, y) lies on the fenced fields of farm f (the fan away from the keep), with room for a flock. */
function onFields(f, x, y) {
  const reach = V.fenceRadius + V.field.grow * (f.building.level - 1) + A.spread;
  if (Math.hypot(f.x - x, f.y - y) >= reach) return false;
  const off = Math.atan2(y - f.y, x - f.x) - Math.atan2(f.y, f.x);
  return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < A.fieldArc;
}

/** The sheep of the village: A.perFarm[level - 1] per standing farm with a pasture. Cached until the village changes. */
export function sheep(state, T) {
  const farms = state.slots.filter((s) => s.building?.type === 'farm' && !s.building.ruined);
  const key = state.campaign + '|' + farms.map((s) => s.id + ':' + s.building.level + ':' + s.x + ',' + s.y).join(';');
  if (key === flockKey) return flock;
  flockKey = key;
  flock = [];
  for (const s of farms) {
    const at = pasture(state, T, s, farms);
    if (!at) continue;
    const d = Math.hypot(at[0] - s.x, at[1] - s.y) || 1;
    // The fold: the side of the farmhouse that faces the pasture.
    const fx = s.x + (at[0] - s.x) / d * A.fold; const fy = s.y + (at[1] - s.y) / d * A.fold;
    const n = A.perFarm[s.building.level - 1] ?? A.perFarm[0];
    for (let k = 0; k < n; k++) {
      const r = (k + 0.5) / n;
      const a = rnd(s.id, 70 + k) * Math.PI * 2;
      const h = (k / n) * Math.PI * 2;
      flock.push({ id: flock.length, farm: s.id,
        px: at[0] + Math.cos(a) * A.spread * r, py: at[1] + Math.sin(a) * A.spread * r * 0.6,
        fx: fx + Math.cos(h) * A.huddle * (k ? 1 : 0), fy: fy + Math.sin(h) * A.huddle * 0.5 * (k ? 1 : 0),
        heading: rnd(s.id, 80 + k) * Math.PI, phase: rnd(s.id, 90 + k) * Math.PI * 2, delay: rnd(s.id, 100 + k) * A.lag });
    }
  }
  return flock;
}

let hillKey = NaN;
let hillT = null;
let hillFlock = [];
/**
 * NK-181: a small flock grazes at the top of each sheep trail on a hill that no building, road or keep yard takes
 * (not on the snow or rock hills of winter and alpine maps). At night it lies down where it grazed.
 * Cached until a building appears, moves or goes.
 */
export function hillSheep(state, T) {
  let key = T.hills.length;
  for (const s of state.slots) if (s.building) key += s.x * 31 + s.y * 17 + s.id * 7;
  if (key === hillKey && T === hillT) return hillFlock;
  hillKey = key; hillT = T;
  hillFlock = [];
  if (T.look === 'alpine' || T.look === 'winter') return hillFlock;
  T.hills.forEach((h, i) => {
    const { trail } = hillFace(h, i + 1);
    if (!trail.length) return;
    const [x, y] = trail.at(-1);
    if (!free(state, T, x, y, A.spread)) return;
    if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => groundAt(T, x + u * A.spread, y + v * A.spread) === 'hill')) return;
    for (let k = 0; k < A.perHill; k++) {
      const r = (k + 0.5) / A.perHill; const a = rnd(i, 170 + k) * Math.PI * 2;
      const px = x + Math.cos(a) * A.spread * r; const py = y + Math.sin(a) * A.spread * r * 0.6;
      hillFlock.push({ id: 1000 + hillFlock.length, hill: i, hx: x, hy: y, px, py, fx: px + (x - px) * 0.5, fy: py + (y - py) * 0.5,
        heading: rnd(i, 180 + k) * Math.PI, phase: rnd(i, 190 + k) * Math.PI * 2, delay: rnd(i, 200 + k) * A.lag });
    }
  });
  return hillFlock;
}

/** NK-184 (QA-Spaß 16.12.): true when a new building at (x, y) takes a hill flock's pasture – the same rule that keeps
 *  the flock off built ground (`free` in village-props.js), so the build preview can say so before the tap. */
export function herdLeaves(state, T, x, y) {
  return hillSheep(state, T).some((sh) => Math.hypot(sh.hx - x, sh.hy - y) < THEME.village.clearBuilding + A.spread);
}

const smooth = (k) => k * k * (3 - 2 * k);
const clamp01 = (k) => Math.max(0, Math.min(1, k));

/** How far a sheep has gone from its pasture to the fold (0..1) at day–night blend `night`. Each starts a little later. */
export function foldShare(sh, night) {
  return smooth(clamp01((night - sh.delay) / (1 - A.lag)));
}

/**
 * Where a sheep is now: it ambles to and fro on the pasture and grazes where it stops (`graze` 1 = head down);
 * between pasture and fold it trots; in the fold it lies (`lying`). `home` = the night is coming (face the fold).
 */
export function sheepPose(sh, now, night, home, out = {}) {
  const w = now * A.amble + sh.phase;
  const k = Math.sin(w);
  const gx = sh.px + Math.cos(sh.heading) * A.amp * k;
  const gy = sh.py + Math.sin(sh.heading) * A.amp * k * 0.6;
  const f = foldShare(sh, night);
  out.x = gx + (sh.fx - gx) * f;
  out.y = gy + (sh.fy - gy) * f;
  out.lying = f >= 1;
  out.moving = f > 0 && f < 1;
  if (out.moving) {
    out.face = (home ? sh.fx - gx : gx - sh.fx) < 0 ? -1 : 1;
    out.graze = 0;
  } else {
    const v = Math.cos(w) * Math.cos(sh.heading);
    out.face = v < 0 ? -1 : 1;
    out.graze = clamp01(1 - Math.abs(Math.cos(w)) * 2.5);
  }
  return out;
}

/** The hens of the village: A.hens beside the door of each standing house (left and right of where its lane arrives). */
export function henHouse(state, T) {
  const lanes = villageLanes(state);
  const key = state.campaign + '|' + lanes.length + '|' + state.slots.map((s) => (s.building?.type === 'house' && !s.building.ruined ? s.id + ',' + s.x + ',' + s.y : '')).join(';');
  if (key === henKey) return hens;
  henKey = key;
  hens = [];
  for (const l of lanes) {
    const s = state.slots[l.seed];
    if (s?.building?.type !== 'house' || s.building.ruined) continue;
    const ux = (l.bx - l.ax) / l.len; const uy = (l.by - l.ay) / l.len; // from the lane into the house
    for (let k = 0; k < A.hens; k++) {
      const side = k % 2 ? 1 : -1;
      const x = s.x - ux * A.henFront - uy * A.henSide * side; const y = s.y - uy * A.henFront + ux * A.henSide * side;
      if (!free(state, T, x, y, 3, s)) continue;
      hens.push({ id: hens.length, house: s.id, x, y, hx: s.x, hy: s.y, phase: rnd(s.id, 110 + k) * Math.PI * 2,
        delay: rnd(s.id, 120 + k) * A.lag });
    }
  }
  return hens;
}

/** A hen now: it scratches to and fro and pecks; at dusk it runs to the house and is gone (`alpha` 0). */
export function henPose(h, now, night, out = {}) {
  const w = now * A.peck + h.phase;
  const f = smooth(clamp01((night - h.delay) / (1 - A.lag)));
  const wx = h.x + Math.sin(w * 0.23) * A.henWander;
  out.x = wx + (h.hx - wx) * f;
  out.y = h.y + (h.hy - h.y) * f;
  out.face = f > 0 ? (h.hx < wx ? -1 : 1) : (Math.cos(w * 0.23) < 0 ? -1 : 1);
  out.peck = f > 0 ? 0 : clamp01((Math.sin(w) - 0.6) * 2.5);
  out.alpha = 1 - f;
  return out;
}

const pose = {};
const paint = {};
const KEYS = ['wool', 'woolShade', 'muzzle', 'field', 'cap'];

/** Sheep and hens of the village, drawn under the buildings (they stand in the lee of the farmhouse at night). */
export function drawAnimals(ctx, state, T, now, t) {
  for (const k of KEYS) paint[k] = col(k, t);
  paint.shadow = col('hillShade', t, 0.4);
  const home = state.phase === 'night' || state.phase === 'lost';
  for (const list of [sheep(state, T), hillSheep(state, T)]) for (const sh of list) {
    sheepPose(sh, now, t, home, pose);
    drawStamp(ctx, sheepKey(pose, now, sh.id), pose.x, pose.y, t, paintSheep, sheepCode, A.box);
  }
  if (t >= 1) return;
  for (const h of henHouse(state, T)) {
    henPose(h, now, t, pose);
    if (pose.alpha <= 0) continue;
    ctx.globalAlpha = pose.alpha;
    ctx.save(); ctx.translate(pose.x, pose.y); ctx.scale(A.henScale, A.henScale);
    drawHen(ctx, pose);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// NK-191 (60 FPS): a sheep is one still picture per facing, leg step (`A.legs` steps) and head height (`A.heads` steps).
const sheepKeys = new Map();
let sheepCode = 0;

/** The picture key of a sheep pose; sets `sheepCode` (face, lying, leg step, head) for `paintSheep`. */
export function sheepKey(p, now, id) {
  const legs = p.lying || !p.moving ? (A.legs - 1) / 2 : Math.round((Math.sin(now * A.step + id) + 1) / 2 * (A.legs - 1));
  const head = Math.round(p.graze * (A.heads - 1));
  sheepCode = (((p.face > 0 ? 1 : 0) * 2 + (p.lying ? 1 : 0)) * A.legs + legs) * A.heads + head;
  let key = sheepKeys.get(sheepCode);
  if (!key) sheepKeys.set(sheepCode, key = 'sheep|' + sheepCode);
  return key;
}

const still = {};

/** The sheep picture around its feet (0, 0) for one `code` from `sheepKey`; n = 0 day, 1 night. */
function paintSheep(ctx, n, code) {
  const head = code % A.heads; const legs = Math.floor(code / A.heads) % A.legs; const rest = Math.floor(code / A.heads / A.legs);
  still.face = rest >= 2 ? 1 : -1; still.lying = rest % 2 === 1; still.graze = head / (A.heads - 1);
  const colors = {};
  for (const k of KEYS) colors[k] = col(k, n);
  colors.shadow = col('hillShade', n, 0.4);
  ctx.save(); ctx.scale(A.scale, A.scale);
  drawSheep(ctx, still, (legs / (A.legs - 1) * 2 - 1) * 1.1, colors);
  ctx.restore();
}

/** A woolly sheep from the side: four legs, a cloud of wool, a dark face that dips to graze. Lying: no legs, head on the wool. */
function drawSheep(ctx, p, step, paint) {
  const face = p.face;
  oval(ctx, 0.5, 0.8, 5.6, 1.8, paint.shadow);
  const by = p.lying ? -1.8 : -4;
  if (!p.lying) {
    ctx.fillStyle = paint.muzzle;
    for (const [lx, s] of [[-3, 1], [-1.4, -1], [1.6, 1], [3.2, -1]]) ctx.fillRect(lx - 0.5 + step * s, by + 1.6, 1, 2.6);
  }
  oval(ctx, 0, by + 1, 5.4, 2.4, paint.woolShade);
  oval(ctx, 0, by, 5.2, 3.2, paint.wool);
  oval(ctx, -2.6, by - 1.8, 2.4, 2.1, paint.wool);
  oval(ctx, 0.4, by - 2.5, 2.6, 2.2, paint.wool);
  oval(ctx, 3, by - 1.6, 2.2, 2, paint.wool);
  const hx = face * (p.lying ? 4.4 : 5.4);
  const hy = by - 1.4 + p.graze * 3.4 + (p.lying ? 1.2 : 0);
  oval(ctx, hx - face * 0.6, hy - 1.2, 1.6, 0.8, paint.muzzle, face * 0.5); // ear
  oval(ctx, hx, hy, 1.7, 1.4, paint.muzzle);
}

/** A white hen: tail up, red comb, the head dips when it pecks. */
function drawHen(ctx, p) {
  const face = p.face;
  oval(ctx, 0.3, 0.6, 2.8, 1, paint.shadow);
  ctx.strokeStyle = paint.field; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-0.6, -1); ctx.lineTo(-0.6, 0.4); ctx.moveTo(0.8, -1); ctx.lineTo(0.8, 0.4); ctx.stroke();
  oval(ctx, -face * 2.2, -3.6, 1.1, 1.7, paint.wool, -face * 0.5); // tail
  oval(ctx, 0, -2.4, 2.6, 1.9, paint.wool);
  const hx = face * (2 + p.peck * 0.6); const hy = -4.4 + p.peck * 3;
  oval(ctx, hx, hy, 1.2, 1.2, paint.wool);
  oval(ctx, hx - face * 0.1, hy - 1.1, 0.6, 0.5, paint.cap); // comb
  oval(ctx, hx + face * 1.2, hy + 0.2, 0.6, 0.35, paint.field); // beak
}
