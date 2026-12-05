// ART E3 Boss-Auftritt (Art 05.12.), the parts on the map that are not the body (render.js drawBossBody):
// E3.2 dust ring at the gate when a boss enters, E3.3 steam puffs behind the boss and its footprints on the ground
// (E3.4 scorch: fxview.js spawnDeath). Plus the pure helpers for the HUD: routes with a boss this wave (gate signs)
// and edge pointers to bosses off screen. Draws only; the memory per boss lives here, never in the state.
import { CONFIG } from './config.js';
import { THEME, mixHex } from './theme.js';
import { softPuff, spawnRing } from './fxview.js';
import { edgePoint } from './gatesign.js';

const TAU = Math.PI * 2;
const B = () => CONFIG.anim.boss;

/** Routes with a boss in this wave (living or still to come): Map route → boss type (the first one). */
export function bossRoutes(state) {
  const out = new Map();
  for (const e of state.enemies) if (e.hp > 0 && CONFIG.enemies[e.type].boss && !out.has(e.route ?? 0)) out.set(e.route ?? 0, e.type);
  if (state.phase === 'wave') {
    for (const q of state.spawnQueue ?? []) if (CONFIG.enemies[q.type]?.boss && !out.has(q.route ?? 0)) out.set(q.route ?? 0, q.type);
  }
  return out;
}

/**
 * E3.2 edge pointers: one for every living boss outside `box` (screen px { l, r, t, b }). toScreen(x, y) maps tiles to
 * screen px. Returns [{ id, type, x, y, angle }] – the pointer sits `inset` px inside the box edge, angle points to the boss.
 */
export function bossPointers(state, box, toScreen) {
  const out = [];
  const inset = B().pointer.inset;
  const inner = { l: box.l + inset, r: box.r - inset, t: box.t + inset, b: box.b - inset };
  for (const e of state.enemies) {
    if (e.hp <= 0 || !CONFIG.enemies[e.type].boss) continue;
    const s = toScreen(e.x, e.y);
    if (s.x >= box.l && s.x <= box.r && s.y >= box.t && s.y <= box.b) continue;
    const p = edgePoint(s, inner);
    out.push({ id: e.id, type: e.type, x: p.x, y: p.y, angle: Math.atan2(s.y - p.y, s.x - p.x) });
  }
  return out;
}

/** ART E3.2: a boss pointer that would lie on a gate sign moves along the edge past it (the sign stays readable). */
export function clearOfSigns(ptrs, signs) {
  const R = CONFIG.gateSign.halfH; // pointer tap target 44 px = 2 × halfH
  for (const p of ptrs) {
    for (const sg of signs) {
      const dx = Math.abs(p.x - sg.x) - (sg.halfW + R);
      const dy = Math.abs(p.y - sg.y) - 2 * R;
      if (dx >= 0 || dy >= 0) continue;
      if (-dx < -dy) p.x += (p.x < sg.x ? dx : -dx); // less to move sideways
      else p.y += (p.y < sg.y ? dy : -dy);
    }
  }
  return ptrs;
}

// ---------- memory per boss (ids of the current state) ----------

let seenState = null;
const tracks = new Map(); // id -> { type, x, y, dir: [dx, dy], dist, prints: [{ x, y, nx, ny, t }], puffs: [{ x, y, t, side, bx, by }], lastPuff, side }

/** Clears the memory (new match, loaded save). */
export function resetBossView() {
  tracks.clear();
}

/**
 * Called once per frame before drawing (world px). New bosses near their entrance raise a dust ring; moving bosses
 * leave a pair of prints every `printStep` tiles and a puff every `steam[type].every` s. `path`: path colour of the biome. Returns the number of tracked bosses (tests).
 */
export function noteBosses(state, T, now, path) {
  const C = B();
  if (state !== seenState) { seenState = state; resetBossView(); for (const e of state.enemies) if (CONFIG.enemies[e.type].boss) tracks.set(e.id, fresh(e, T, now)); }
  for (const e of state.enemies) {
    if (e.hp <= 0 || !CONFIG.enemies[e.type].boss) continue;
    let k = tracks.get(e.id);
    if (!k) {
      k = fresh(e, T, now);
      tracks.set(e.id, k);
      if ((e.pos ?? 0) < C.dust.maxPos) {
        spawnRing(e.x * T, e.y * T, C.dust.ring[0] * T, C.dust.ring[1] * T, C.dust.life, mixHex(path, THEME.boss.dust, C.dust.lighten), C.dust.alpha, C.dust.width, now);
      }
      continue;
    }
    const x = e.x * T;
    const y = e.y * T;
    const dx = x - k.x;
    const dy = y - k.y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-6) continue; // paused or standing: no prints, no puffs
    if (d > T * 2) { k.x = x; k.y = y; continue; } // jumped (load, teleport): no long line of prints
    k.dir = [dx / d, dy / d];
    k.dist += d;
    k.x = x; k.y = y;
    if (k.dist >= C.printStep * T) {
      k.dist = 0;
      k.prints.push({ x, y, nx: -k.dir[1], ny: k.dir[0], t: now });
      if (k.prints.length > C.printMax) k.prints.shift();
    }
    const S = C.steam[e.type];
    if (S && now - k.lastPuff >= S.every) {
      k.lastPuff = now;
      k.side = S.sides ? -k.side : 0;
      k.puffs.push({ x, y, t: now, side: k.side, bx: -k.dir[0], by: -k.dir[1] });
      while (k.puffs.length > C.steamMax) k.puffs.shift();
    }
  }
  // forget bosses that are gone and whose prints have faded
  for (const [id, k] of tracks) {
    const alive = state.enemies.some((e) => e.id === id && e.hp > 0);
    if (!alive && (!k.prints.length || now - k.prints[k.prints.length - 1].t > C.printLife)) tracks.delete(id);
  }
  return tracks.size;
}

function fresh(e, T, now) {
  return { type: e.type, x: e.x * T, y: e.y * T, dir: [1, 0], dist: 0, prints: [], puffs: [], lastPuff: now, side: 1 };
}

/** Prints of all bosses (for tests and the layer under the enemies). */
export function printCount() {
  let n = 0;
  for (const k of tracks.values()) n += k.prints.length;
  return n;
}

// ---------- drawing (world px, camera set) ----------

/** Layer 2½ (under the enemies): footprints that fade in `printLife` s (none under minZoom). */
export function drawBossGround(ctx, T, now, zoom) {
  const C = B();
  if (zoom < C.minZoom) return;
  const a0 = ctx.globalAlpha;
  ctx.fillStyle = THEME.boss.print;
  {
    for (const k of tracks.values()) {
      const half = (CONFIG.enemies[k.type].radius * T) * 0.5;
      for (const p of k.prints) {
        const f = (now - p.t) / C.printLife;
        if (f < 0 || f >= 1) continue;
        ctx.globalAlpha = C.printAlpha * (1 - f);
        const rot = Math.atan2(p.ny, p.nx) + Math.PI / 2;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(p.x + p.nx * half * s, p.y + p.ny * half * s, (C.print[0] * T) / 2, (C.print[1] * T) / 2, rot, 0, TAU);
          ctx.fill();
        }
      }
    }
  }
  ctx.globalAlpha = a0;
}

/** Over the enemies: steam puffs behind the boss (colossus white, leviathan dark smoke left and right), at most steamMax each. */
export function drawBossSteam(ctx, T, now, zoom) {
  const C = B();
  if (zoom < C.minZoom) return;
  for (const k of tracks.values()) {
    const S = C.steam[k.type];
    if (!S) continue;
    const r = CONFIG.enemies[k.type].radius * T;
    for (const p of k.puffs) {
      const f = (now - p.t) / S.life;
      if (f < 0 || f >= 1) continue;
      const side = p.side * r * 0.55;
      const x = p.x + p.bx * r * 0.9 - p.by * side;
      const y = p.y + p.by * r * 0.9 + p.bx * side - f * T * 0.3; // rises a little
      softPuff(ctx, x, y, S.size * T * (0.7 + 0.6 * f), S.alpha * (1 - f), THEME.boss.steam[k.type]);
    }
  }
}
