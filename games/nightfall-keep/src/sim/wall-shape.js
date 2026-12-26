// v0.155 "Eine Burg aus einem Guss": the player draws, the wall falls into place. Ends close to each other become one corner,
// a wall never crosses another one, never stands in the water and stops at a house; its gate stands on dry ground.
// Pure and deterministic, no DOM.
import { CONFIG } from '../config.js';
import { distToSegment } from './detour.js';
import { stepAside } from './placement.js';
import { distToPolyline, forestGap, poolGap, rockGap, terrainOf } from './terrain.js';

const S = CONFIG.placement.wallShape;
const TOWERS = ['archer', 'mage'];
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const at = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export const isTower = (building) => TOWERS.includes(building?.type);

/** Where the segments ab and cd meet as { x, y, t } (t along ab), or null. */
export function crossing(a, b, c, d) {
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
  const det = rx * sy - ry * sx;
  if (Math.abs(det) < 1e-8) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / det, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / det;
  return t < 0 || t > 1 || u < 0 || u > 1 ? null : { x: a.x + t * rx, y: a.y + t * ry, t };
}

/** Every drawn wall once (ruins too: the ring keeps its shape): [{ start, end, parts, id }]. */
export function wallLines(slots) {
  const out = [];
  for (const s of slots) {
    if (s?.building && s.wallLine && s.wallLine.parts.find(id => slots[id]?.building) === s.id) out.push({ ...s.wallLine, id: s.id });
  }
  return out;
}

/** The corners and ends of all walls: [{ x, y, lines }] with `lines` = how many walls meet there (1 = an open end). */
export function wallNodes(slots) {
  const nodes = [];
  for (const { start, end } of wallLines(slots)) {
    for (const p of [start, end]) {
      const hit = nodes.find(n => dist(n, p) < S.same);
      if (hit) hit.lines++; else nodes.push({ x: p.x, y: p.y, lines: 1 });
    }
  }
  // A wall that ends on another one (T) meets it there.
  for (const n of nodes) {
    for (const { start, end } of wallLines(slots)) {
      if (dist(n, start) >= S.same && dist(n, end) >= S.same && distToSegment(start.x, start.y, end.x, end.y, n.x, n.y) < S.same) n.lines += 2;
    }
  }
  return nodes;
}

/** The point a wall end takes: the nearest corner, wall end or tower within `join`, else a wall it runs into. { x, y, joined }. */
export function joinPoint(state, p, reach = S.join) {
  let best = null, bestD = reach;
  for (const n of wallNodes(state.slots)) { const d = dist(n, p); if (d < bestD) { bestD = d; best = n; } }
  for (const s of state.slots) {
    if (!isTower(s.building)) continue;
    const d = dist(s, p);
    if (d < Math.min(bestD, S.toTower)) { bestD = d; best = s; }
  }
  if (best) return { x: best.x, y: best.y, joined: true };
  for (const { start, end } of wallLines(state.slots)) {
    const len2 = (end.x - start.x) ** 2 + (end.y - start.y) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((p.x - start.x) * (end.x - start.x) + (p.y - start.y) * (end.y - start.y)) / len2));
    const q = at(start, end, t); const d = dist(q, p);
    if (d < Math.min(bestD, S.onto)) { bestD = d; best = q; }
  }
  return best ? { x: best.x, y: best.y, joined: true } : { x: p.x, y: p.y, joined: false };
}

/** True where a wall would stand in water (river, sea, pool) or right on its edge. */
export function wetAt(terrain, x, y, bank = S.bank) {
  return distToPolyline(terrain.river.pts, x, y) < terrain.river.width / 2 + bank || poolGap(terrain.pools, x, y) < bank;
}

/** Moves a wall along the road it crosses until its gate stands on dry ground (the shorter way, never too close to the keep). */
export function offTheBridge(state, start, end) {
  const terrain = terrainOf(state);
  for (const { pts } of state.paths) {
    for (let i = 1; i < pts.length; i++) {
      const p = crossing(start, end, pts[i - 1], pts[i]);
      if (!p) continue;
      if (!wetAt(terrain, p.x, p.y, S.gateBank)) return { start, end };
      const len = dist(pts[i - 1], pts[i]);
      const ux = (pts[i].x - pts[i - 1].x) / len, uy = (pts[i].y - pts[i - 1].y) / len;
      for (let s = 4; s <= S.maxShift; s += 4) {
        for (const k of [-s, s]) { // away from the keep first
          const x = p.x + ux * k, y = p.y + uy * k;
          if (wetAt(terrain, x, y, S.gateBank) || Math.hypot(x, y) < CONFIG.map.castle.radius + CONFIG.placement.castleMargin + 10) continue;
          return { start: { x: start.x + ux * k, y: start.y + uy * k }, end: { x: end.x + ux * k, y: end.y + uy * k } };
        }
      }
      return { start, end };
    }
  }
  return { start, end };
}

/** The pieces of a drawn wall that can stand, in order: [{ start, end, free: [bool, bool] }]. It is cut where it meets another wall,
 * a tower (which becomes its corner), a house or water; `free` = this end touches nothing. */
export function wallRuns(state, a, b) {
  ({ start: a, end: b } = offTheBridge(state, a, b));
  const from = joinPoint(state, a), to = joinPoint(state, b);
  if (from.joined && to.joined && dist(from, to) < S.same) Object.assign(dist(from, a) <= dist(to, b) ? to : from, dist(from, a) <= dist(to, b) ? b : a, { joined: false });
  const len = dist(from, to) || 1;
  const cuts = []; // { t0, t1, p0, p1 }: a run ends at p0 (t0), the next one starts at p1 (t1)
  const ends = S.same / len;
  for (const l of wallLines(state.slots)) {
    const p = crossing(from, to, l.start, l.end);
    if (p && p.t > ends && p.t < 1 - ends) cuts.push({ t0: p.t, t1: p.t, p0: p, p1: p });
  }
  const { buildingBlock } = CONFIG.walls;
  for (const s of state.slots) {
    if (!s.building || s.kind === 'wall') continue;
    const t = ((s.x - from.x) * (to.x - from.x) + (s.y - from.y) * (to.y - from.y)) / (len * len);
    const off = dist(at(from, to, t), s);
    if (off >= buildingBlock) continue;
    if (isTower(s.building)) {
      if (t > ends && t < 1 - ends && dist(s, from) > S.same && dist(s, to) > S.same) cuts.push({ t0: t, t1: t, p0: s, p1: s });
      continue;
    }
    if (stepAside(state, s, from, to)) continue; // it moves when the wall is built
    const half = Math.sqrt(buildingBlock ** 2 - off ** 2) / len;
    if (t + half <= 0 || t - half >= 1) continue;
    cuts.push({ t0: t - half, t1: t + half, p0: at(from, to, t - half), p1: at(from, to, t + half) });
  }
  const terrain = terrainOf(state);
  let wet = null;
  for (let d = 0; d <= len + 4; d += 4) {
    const t = Math.min(1, d / len); const p = at(from, to, t);
    const now = d <= len && wetAt(terrain, p.x, p.y);
    if (now && wet === null) wet = Math.max(0, t - 4 / len);
    if (!now && wet !== null) { const t1 = d > len ? 1 : t; cuts.push({ t0: wet, t1, p0: at(from, to, wet), p1: at(from, to, t1), wet: true }); wet = null; }
  }
  cuts.sort((p, q) => p.t0 - q.t0);
  const runs = [];
  let t = 0, p = from, free = !from.joined;
  const add = (t1, q, open) => { if (t1 - t > 1e-6 && dist(p, q) >= S.same) runs.push({ start: { x: p.x, y: p.y }, end: { x: q.x, y: q.y }, free: [free, open] }); };
  for (const c of cuts) {
    if (c.t0 > t) add(c.t0, c.p0, false);
    if (c.t1 >= t) { t = Math.max(t, c.t1); p = c.p1; free = false; }
  }
  if (t < 1) add(1, to, !to.joined);
  for (const run of runs) comeOut(terrain, run);
  return runs;
}

/** An open end deep in the forest or the rocks comes back to their edge (it still closes the way). */
function comeOut(terrain, run) {
  const len = dist(run.start, run.end);
  const deep = (p) => Math.min(forestGap(terrain.forests, p.x, p.y), rockGap(terrain.rocks, p.x, p.y)) < -S.into;
  for (const [key, other, k] of [['start', 'end', 0], ['end', 'start', 1]]) {
    if (!run.free[k]) continue;
    const from = run[key];
    if (!deep(from)) continue;
    for (let d = 4; d < len; d += 4) {
      const p = at(from, run[other], d / len);
      if (!deep(p)) { run[key] = p; run.free[k] = false; break; }
    }
  }
}

/** The run a single wall takes: the one over most roads, then the longest. */
export function bestRun(state, a, b) {
  const roads = (r) => state.paths.filter(({ pts }) => pts.some((q, i) => i && crossing(r.start, r.end, pts[i - 1], q))).length;
  return wallRuns(state, a, b).map(r => ({ r, n: roads(r), len: dist(r.start, r.end) }))
    .reduce((best, c) => (!best || c.n > best.n || (c.n === best.n && c.len > best.len) ? c : best), null)?.r ?? null;
}

/** True when a new wall would run along a standing one: most of it lies right beside it. */
export function doubles(state, start, end) {
  const n = 10;
  return wallLines(state.slots).some(l => {
    let near = 0;
    for (let i = 0; i <= n; i++) { const p = at(start, end, i / n); if (distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, p.x, p.y) < S.double) near++; }
    return near > n * 0.6;
  });
}

/** The houses that step aside for a wall from a to b: [{ slot, x, y }]. */
export function housesAside(state, a, b) {
  const out = [];
  for (const slot of state.slots) {
    if (!slot.building || slot.kind === 'wall' || isTower(slot.building)) continue;
    if (distToSegment(a.x, a.y, b.x, b.y, slot.x, slot.y) >= S.houseGap - 0.5) continue;
    const to = stepAside(state, slot, a, b);
    if (to) out.push({ slot, ...to });
  }
  return out;
}
