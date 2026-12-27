// Ways around walls: enemies on foot look for a path around a wall's ends on a hidden grid.
// Pure and deterministic; computed by day whenever walls change and stored on the road (state.paths).
import { CONFIG } from '../config.js';
import { isRoadBarrier } from './rules.js';
import { distToPolyline, inForest, inPools, inRocks } from './terrain.js';

const W = CONFIG.walls;

export function distToSegment(ax, ay, bx, by, x, y) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** Every standing wall as a segment: drawn wall lines in full, a single road defence across its road.
 * Every building in the village (ruins too) is a disc [x, y, x, y, radius]: houses side by side close a gap. */
export function wallSegments(slots) {
  const segments = [];
  for (const slot of slots) {
    if (slot?.building && slot.kind !== 'wall') segments.push([slot.x, slot.y, slot.x, slot.y, W.buildingBlock]);
    if (!slot || slot.kind !== 'wall' || !isRoadBarrier(slot.building)) continue;
    const line = slot.wallLine;
    if (line) {
      // Draw each line once: from its first standing part.
      if (line.parts.find(id => isRoadBarrier(slots[id]?.building)) === slot.id) {
        segments.push([line.start.x, line.start.y, line.end.x, line.end.y]);
      }
      continue;
    }
    const h = W.postHalf;
    segments.push([slot.x - slot.uy * h, slot.y + slot.ux * h, slot.x + slot.uy * h, slot.y - slot.ux * h]);
  }
  return segments;
}

/** True where nobody on foot can walk: walls, water off the bridges, bog pools, rocks, mountains, dense forest, buildings, the keep. */
export function blockedAt(terrain, segments, x, y) {
  for (const [ax, ay, bx, by, r] of segments) if (!r && distToSegment(ax, ay, bx, by, x, y) < W.thickness) return true;
  for (const road of terrain.roads) if (distToPolyline(road.pts, x, y) < W.roadHalf) return false;
  for (const [cx, cy, , , r] of segments) if (r && Math.hypot(x - cx, y - cy) < r) return true;
  if (distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2) return true;
  if (inForest(terrain.forests, x, y) || inRocks(terrain.rocks, x, y) || inPools(terrain.pools, x, y)) return true;
  for (const [cx, cy, r] of terrain.mountains ?? []) if (Math.hypot(x - cx, y - cy) < r) return true;
  return Math.hypot(x, y) < CONFIG.map.castle.radius;
}

/** Where a wall can end tight: points along the edge of forest, rock, water and mountain inside `radius` of the keep, one grid cell
 * apart (flat [x, y, x, y, …]). A hill is none: everybody walks over it. */
export function anchorEdge(terrain, radius) {
  const solid = (x, y) => {
    for (const road of terrain.roads) if (distToPolyline(road.pts, x, y) < W.roadHalf) return false;
    if (distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2) return true;
    if (inForest(terrain.forests, x, y) || inRocks(terrain.rocks, x, y) || inPools(terrain.pools, x, y)) return true;
    for (const [cx, cy, r] of terrain.mountains ?? []) if (Math.hypot(x - cx, y - cy) < r) return true;
    return false;
  };
  const out = [];
  const c = W.cell, n = Math.ceil(radius / c);
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const x = i * c, y = j * c;
      if (x * x + y * y > radius * radius || !solid(x, y)) continue;
      for (const [dx, dy] of [[c, 0], [-c, 0], [0, c], [0, -c]]) {
        if (solid(x + dx, y + dy)) continue;
        // The point on the edge itself, between this cell and its free neighbour.
        let lo = 0, hi = 1;
        for (let k = 0; k < 5; k++) { const mid = (lo + hi) / 2; if (solid(x + dx * mid, y + dy * mid)) lo = mid; else hi = mid; }
        out.push(x + dx * lo, y + dy * lo);
      }
    }
  }
  return out;
}

function clearLine(terrain, segments, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (W.cell / 3));
  for (let i = 1; i < n; i++) {
    if (blockedAt(terrain, segments, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
  }
  return true;
}

// Minimal binary heap on [cost, index] pairs.
function push(heap, item) {
  heap.push(item);
  for (let i = heap.length - 1; i > 0;) {
    const p = (i - 1) >> 1;
    if (heap[p][0] <= heap[i][0]) break;
    [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
  }
}
function pop(heap) {
  const top = heap[0]; const last = heap.pop();
  if (heap.length) {
    heap[0] = last;
    for (let i = 0; ;) {
      const l = 2 * i + 1, r = l + 1; let m = i;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
      if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
      if (m === i) break;
      [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
    }
  }
  return top;
}

/**
 * The shortest way from `from` to `to` (both on the road, the wall between them), or null if no way
 * is at most `W.searchExtra` longer than the straight road. Returns { pts, cum, length, extra }.
 */
export function findDetour(terrain, segments, from, to) {
  if (blockedAt(terrain, segments, from.x, from.y) || blockedAt(terrain, segments, to.x, to.y)) return null;
  const direct = Math.hypot(to.x - from.x, to.y - from.y);
  const limit = direct + W.searchExtra;
  const cx = (from.x + to.x) / 2, cy = (from.y + to.y) / 2;
  const n = Math.ceil((limit / 2 + W.cell) / W.cell);
  const size = 2 * n + 1;
  const free = new Int8Array(size * size); // 0 unknown, 1 free, 2 blocked
  const isFree = (i) => {
    if (!free[i]) free[i] = blockedAt(terrain, segments, cx + (i % size - n) * W.cell, cy + (Math.floor(i / size) - n) * W.cell) ? 2 : 1;
    return free[i] === 1;
  };
  const cellOf = (p) => (Math.round((p.y - cy) / W.cell) + n) * size + Math.round((p.x - cx) / W.cell) + n;
  const posOf = (i) => ({ x: cx + (i % size - n) * W.cell, y: cy + (Math.floor(i / size) - n) * W.cell });
  const start = cellOf(from), goal = cellOf(to);
  const g = new Float64Array(size * size).fill(Infinity);
  const prev = new Int32Array(size * size).fill(-1);
  const h = (i) => { const p = posOf(i); return Math.hypot(p.x - to.x, p.y - to.y); };
  g[start] = 0;
  const open = [[h(start), start]];
  while (open.length) {
    const [f, i] = pop(open);
    if (i === goal) break;
    if (f > g[i] + h(i) + 1e-6) continue; // stale entry
    const x = i % size, y = Math.floor(i / size);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const j = ny * size + nx;
        if (j !== goal && !isFree(j)) continue;
        // No squeezing diagonally between two blocked cells (keeps thin walls tight).
        if (dx && dy && (!isFree(y * size + nx) || !isFree(ny * size + x))) continue;
        const cost = g[i] + (dx && dy ? Math.SQRT2 : 1) * W.cell;
        if (cost >= g[j] || cost + h(j) > limit) continue;
        g[j] = cost; prev[j] = i;
        push(open, [cost + h(j), j]);
      }
    }
  }
  if (prev[goal] < 0) return null;
  const cells = [];
  for (let i = prev[goal]; i !== start && i >= 0; i = prev[i]) cells.push(posOf(i));
  const raw = [from, ...cells.reverse(), to];
  // Pull the string tight: keep only the corners the walker really needs.
  const pts = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    if (i === raw.length - 1 || !clearLine(terrain, segments, pts[pts.length - 1], raw[i + 1])) pts.push(raw[i]);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const length = cum[cum.length - 1];
  if (length > limit) return null;
  return { pts, cum, length, extra: Math.round(length - direct) };
}

/** The far corner of a way around a wall: the point farthest from the wall, where the way slips past an open end. */
export function detourCorner(at, detour) {
  let far = detour.pts[0];
  let best = -1;
  for (const p of detour.pts) {
    const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
    if (d > best) { best = d; far = p; }
  }
  return far;
}

/** True when an enemy of this kind walks around the wall instead of breaking it. */
export function goesAround(wall, def) {
  return !def.flying && !!wall?.detour && wall.detour.extra <= (def.detour ?? 0);
}

/** Enemy types that would walk around this way: tonight's attackers on the road, else every kind on foot. */
export function walkersAround(state, pathId, detour) {
  if (!detour) return [];
  const attack = state.wave?.attacks?.find(a => a.pathId === pathId);
  const types = attack ? Object.keys(attack.counts) : Object.keys(CONFIG.enemies);
  return types.filter(type => goesAround({ detour }, CONFIG.enemies[type]));
}
