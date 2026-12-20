// Smooth motion between sim steps (Gesellschafter 20.12.). The sim runs in fixed steps; the picture shows every walker
// between its last two sim positions. View state only: the game state is read, never changed.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';

const M = THEME.motion;
const enemies = new Map(); // id → { e, view, px, py, sx, sy, ox, oy, walk, seen }
const troops = new Map(); // id → { px, py }
const views = [];
const shown = []; // the records behind `views`, same order
let frame = 0;

function recOf(e) {
  let r = enemies.get(e.id);
  // A loaded game may reuse an id for another figure.
  if (!r || r.e !== e) {
    r = { e, view: Object.create(e), px: e.x, py: e.y, sx: e.x, sy: e.y, ox: 0, oy: 0, tx: 0, ty: 0, walk: 0, seen: frame };
    enemies.set(e.id, r);
  }
  return r;
}

/** Call right before every sim step: where everyone stands now is where the picture comes from. */
export function rememberPositions(state) {
  for (const e of state.enemies) { const r = recOf(e); r.px = e.x; r.py = e.y; }
  for (const t of state.troops) {
    const r = troops.get(t.id);
    if (r) { r.px = t.x; r.py = t.y; } else troops.set(t.id, { px: t.x, py: t.y });
  }
  if (troops.size > state.troops.length + 16) {
    for (const id of troops.keys()) if (!state.troops.some(t => t.id === id)) troops.delete(id);
  }
}

/** Where a troop stands `alpha` (0..1) of the way from its last sim position to this one. Fills and returns `out`. */
export function troopBetween(t, alpha, out) {
  const r = troops.get(t.id);
  const far = !r || (t.x - r.px) ** 2 + (t.y - r.py) ** 2 > M.snap ** 2;
  out.x = far ? t.x : r.px + (t.x - r.px) * alpha;
  out.y = far ? t.y : r.py + (t.y - r.py) * alpha;
  return out;
}

/** The enemies as the picture shows them this frame: each view reads everything from its enemy, but stands between the
 * last two sim positions (`alpha` 0..1) and carries `walk`, the distance it has walked on screen (drives the step).
 * Figures that share a spot step a little apart, softly. The same array is filled again every frame. */
export function shownEnemies(state, alpha, dt = 0) {
  frame++;
  views.length = 0; shown.length = 0;
  for (const e of state.enemies) {
    const r = recOf(e);
    const dx = e.x - r.px; const dy = e.y - r.py;
    const far = dx * dx + dy * dy > M.snap ** 2; // a jump (way around ends, loaded game): no slide across the map
    r.x = far ? e.x : r.px + dx * alpha;
    r.y = far ? e.y : r.py + dy * alpha;
    r.tx = 0; r.ty = 0;
    r.seen = frame;
    views.push(r.view); shown.push(r);
  }
  // Soft step aside: every pair closer than `gap` is pushed apart by half the overlap (flyers pass over everyone).
  const n = views.length;
  if (n <= M.crowd) {
    for (let i = 0; i < n; i++) {
      const a = shown[i];
      if (CONFIG.enemies[a.e.type].flying) continue;
      for (let j = i + 1; j < n; j++) {
        const b = shown[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        if (dx > M.gap || dx < -M.gap || dy > M.gap || dy < -M.gap || CONFIG.enemies[b.e.type].flying) continue;
        const d = Math.hypot(dx, dy);
        if (d >= M.gap) continue;
        // On exactly the same spot the ids decide the side, so the pair never flips.
        const ux = d > 0.5 ? dx / d : (a.e.id + b.e.id) % 2 ? 0.8 : -0.8; const uy = d > 0.5 ? dy / d : 0.6;
        const push = (M.gap - d) / 2;
        a.tx -= ux * push; a.ty -= uy * push; b.tx += ux * push; b.ty += uy * push;
      }
    }
  }
  const k = Math.min(1, dt * M.aside);
  for (let i = 0; i < n; i++) {
    const r = shown[i];
    const len = Math.hypot(r.tx, r.ty);
    const cap = len > M.gap ? M.gap / len : 1;
    r.ox += (r.tx * cap - r.ox) * k; r.oy += (r.ty * cap - r.oy) * k;
    const x = r.x + r.ox; const y = r.y + r.oy;
    const moved = Math.hypot(x - r.sx, y - r.sy);
    if (moved < M.snap) r.walk += moved;
    r.sx = x; r.sy = y;
    r.view.x = x; r.view.y = y; r.view.walk = r.walk;
  }
  if (enemies.size > n + 32) for (const [id, r] of enemies) if (r.seen !== frame) enemies.delete(id);
  return views;
}

/** The step of a walker: how far it is lifted and tilted after `walk` px on screen. Fills and returns `out` { lift, tilt }. */
export function stepPose(walk, body, out) {
  const phase = walk / (body * M.stride) * Math.PI;
  out.lift = Math.abs(Math.sin(phase)) * body * M.lift;
  out.tilt = Math.sin(phase) * M.tilt;
  return out;
}
