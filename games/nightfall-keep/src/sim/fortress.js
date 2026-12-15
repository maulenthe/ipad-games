// NK 3.0 point 4 "Die Mauer macht die Festung": walls, buildings and rough ground (forest, rocks, water,
// cliffs) close a ring around the keep. A closed ring arms its road walls: the guards shoot from every gate.
// Pure and deterministic, no DOM. Uses the hidden grid of the ways around walls (CONFIG.walls.cell).
import { CONFIG } from '../config.js';
import { blockedAt, wallSegments } from './detour.js';
import { buildRadius, terrainOf } from './terrain.js';
import { isRoadBarrier } from './rules.js';

const W = CONFIG.walls;
const F = CONFIG.walls.fortress;
const memo = new WeakMap();

function keyOf(state) {
  let key = `${state.campaign}:${buildRadius(state)}`;
  for (const s of state.slots) if (s.building) key += `,${s.id}${s.building.ruined ? 'r' : ''}${s.building.type[0]}`;
  return key;
}

/**
 * Is the keep enclosed? Floods the hidden grid from the keep; reaching `buildRadius + F.margin` means a way out.
 * Returns { closed, gap, walls }: `gap` is the point on the shortest way out next to the nearest wall end (null if closed
 * or no wall stands), `walls` the slot ids of the standing road walls (the gates of the ring).
 */
export function fortress(state) {
  const key = keyOf(state);
  const hit = memo.get(state);
  if (hit?.key === key) return hit.value;
  const value = flood(state);
  memo.set(state, { key, value });
  return value;
}

/** The shortest way out of an open ring as points from the keep outwards ([] if closed or no wall stands). For the ring plan. */
export function wayOut(state) {
  return flood(state, 'way').way ?? [];
}

/** NK-157: of a closed ring, how many buildings stand inside ({ inside, total }; ruins count). A building is inside
 * when the flood from the keep touches it. */
export function sheltered(state) {
  const houses = state.slots.filter(s => s.building && s.kind !== 'wall');
  const { seen, n, size } = flood(state, 'inside');
  if (!seen) return { inside: null, total: houses.length };
  const c = W.cell, reach = W.buildingBlock + c, k = Math.ceil(reach / c);
  const touched = (s) => {
    const gx = Math.round(s.x / c), gy = Math.round(s.y / c);
    for (let dy = -k; dy <= k; dy++) {
      for (let dx = -k; dx <= k; dx++) {
        const x = gx + dx, y = gy + dy;
        if (Math.abs(x) > n || Math.abs(y) > n || Math.hypot(x * c - s.x, y * c - s.y) > reach) continue;
        if (seen[(y + n) * size + x + n] !== -2) return true;
      }
    }
    return false;
  };
  return { inside: houses.filter(touched).length, total: houses.length };
}

function flood(state, want = null) {
  const terrain = terrainOf(state);
  const segments = wallSegments(state.slots);
  const lines = segments.filter(s => !s[4]);
  const walls = state.slots.filter(s => s.kind === 'wall' && s.pathId != null && isRoadBarrier(s.building)).map(s => s.id);
  if (!lines.length) return { closed: false, gap: null, walls };
  const c = W.cell;
  const reach = buildRadius(state) + F.margin;
  const n = Math.ceil(reach / c) + 1;
  const size = 2 * n + 1;
  const seen = new Int32Array(size * size).fill(-2); // -2 unseen, -1 start, else parent cell
  const queue = [];
  // Start just outside the keep, all around it.
  const r0 = CONFIG.map.castle.radius + c;
  for (let a = 0; a < 32; a++) {
    const gx = Math.round(Math.cos(a / 32 * Math.PI * 2) * r0 / c), gy = Math.round(Math.sin(a / 32 * Math.PI * 2) * r0 / c);
    const i = (gy + n) * size + gx + n;
    if (seen[i] !== -2 || blockedAt(terrain, segments, gx * c, gy * c)) continue;
    seen[i] = -1; queue.push(i);
  }
  const free = (gx, gy) => !blockedAt(terrain, segments, gx * c, gy * c);
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const gx = i % size - n, gy = Math.floor(i / size) - n;
    if (Math.hypot(gx, gy) * c > reach) {
      if (want === 'way') return { way: walkBack(seen, i, size, n) };
      if (want === 'inside') return {};
      return { closed: false, gap: gapOn(seen, i, size, n, lines), walls };
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const j = i + dy * size + dx;
        if (seen[j] !== -2 || !free(gx + dx, gy + dy)) continue;
        // No squeezing diagonally between two blocked cells (same rule as the ways around walls).
        if (dx && dy && (!free(gx + dx, gy) || !free(gx, gy + dy))) continue;
        seen[j] = i; queue.push(j);
      }
    }
  }
  if (want === 'inside') return { seen, n, size };
  return { closed: true, gap: null, walls };
}

/** Where the way out first crosses the circle of the wall ends (their median distance from the keep): there the ring is open. */
function gapOn(seen, last, size, n, lines) {
  const c = W.cell;
  const radii = lines.flatMap(([ax, ay, bx, by]) => [Math.hypot(ax, ay), Math.hypot(bx, by)]).sort((a, b) => a - b);
  const ring = radii[radii.length >> 1];
  let first = null, best = null, bestD = Infinity;
  // The way is walked backwards (outside → keep): the last crossing found is the first one from the keep.
  for (let i = last; i >= 0; i = seen[i]) {
    const x = (i % size - n) * c, y = (Math.floor(i / size) - n) * c;
    const d = Math.abs(Math.hypot(x, y) - ring);
    if (d < c) first = { x, y };
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return first ?? best;
}

function walkBack(seen, last, size, n) {
  const way = [];
  for (let i = last; i >= 0; i = seen[i]) way.push({ x: (i % size - n) * W.cell, y: (Math.floor(i / size) - n) * W.cell });
  return way.reverse();
}

/** The guards' bow on a road wall of a closed ring (by the wall's stage), or null. */
export function guardBow(slot) {
  const b = slot.building;
  if (!b || b.ruined || slot.kind !== 'wall' || slot.pathId == null || !isRoadBarrier(b)) return null;
  const level = Math.min(F.damage.length, b.level ?? 1);
  return { range: F.range, interval: F.interval, damage: F.damage[level - 1], projectileSpeed: F.projectileSpeed };
}

/** Day preview: what closing the ring brings, per standing gate (damage per second). */
export function fortressFire(state) {
  const { walls } = fortress(state);
  return walls.reduce((sum, id) => sum + guardBow(state.slots[id]).damage / F.interval, 0);
}
