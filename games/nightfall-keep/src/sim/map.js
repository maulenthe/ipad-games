// Map geometry: region hexes, the road tree and slots. Pure functions, no DOM.
//
// Regions are large pointy-top hexes in axial coordinates. Every region (except the heart)
// has a parent one ring further in; roads follow region -> parent -> ... -> castle.
// Enemies come from "sources": unconquered regions whose parent belongs to the realm.
import { CONFIG } from '../config.js';

const SQRT3 = Math.sqrt(3);
const nz = (v) => v + 0; // turn -0 into 0 so saves roundtrip exactly
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

/** Centre of a pointy-top region hex in world units (castle at 0,0). */
export function regionCenter(q, r, size = CONFIG.map.regionSize) {
  return { x: nz(size * SQRT3 * (q + r / 2)), y: nz(size * 1.5 * r) };
}

/** Corner points of a pointy-top hex around (cx, cy). */
export function hexCorners(cx, cy, size = CONFIG.map.regionSize) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = ((60 * i - 30) * Math.PI) / 180;
    pts.push({ x: cx + size * Math.cos(a), y: cy + size * Math.sin(a) });
  }
  return pts;
}

const ringOf = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;

/** Axial coordinates of all hexes in ring k, starting in the east, counter-clockwise like DIRS. */
function ringCoords(k) {
  if (k === 0) return [[0, 0]];
  const out = [];
  let q = DIRS[4][0] * k; let r = DIRS[4][1] * k;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < k; j++) {
      out.push([q, r]);
      q += DIRS[i][0]; r += DIRS[i][1];
    }
  }
  // Rotate so that the list starts with the hex straight east (k, 0).
  const start = out.findIndex(([a, b]) => a === k && b === 0);
  return out.slice(start).concat(out.slice(0, start));
}

function unit(ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const l = Math.hypot(dx, dy) || 1;
  return { x: nz(dx / l), y: nz(dy / l) };
}

function linkParents(regions) {
  const byQR = new Map(regions.map((g) => [`${g.q},${g.r}`, g]));
  for (const g of regions) {
    if (g.ring === 0) continue;
    // Parent: first neighbour one ring further in (DIRS order -> deterministic).
    for (const [dq, dr] of DIRS) {
      const n = byQR.get(`${g.q + dq},${g.r + dr}`);
      if (n && n.ring === g.ring - 1) { g.parent = n.id; break; }
    }
  }
}

/** Builds regions and slots from config. Plain data (serialisable). */
export function buildMap(layout = {}, terrain = null) {
  const m = CONFIG.map;
  const regions = [];
  for (let k = 0; k <= m.rings; k++) {
    const coords = ringCoords(k);
    coords.forEach(([q, r], i) => {
      const base = m.ringRegions[k][i];
      const def = { ...base, ...layout[base.key] };
      const c = regionCenter(q, r);
      regions.push({ id: regions.length, key: def.key, name: def.name, feature: def.feature ?? null,
        q, r, ring: k, x: c.x, y: c.y, owned: k === 0, parent: -1 });
    });
  }
  if (terrain) {
    // Terrain maps: no slots at all, the player builds freely. Only the listed roads stay open.
    for (const g of regions) if (g.ring > 0 && !terrain.roads.includes(g.key)) g.closed = true;
    linkParents(regions);
    return { regions, slots: [] };
  }
  linkParents(regions);

  const slots = [];
  const heart = regions[0];
  const addSlot = (s) => { s.id = slots.length; s.building = null; s.free = false; slots.push(s); };
  // Heart build slots first, then the heart's road slots (ids stay stable across versions).
  for (const s of m.buildSlots) {
    const a = (s.angle * Math.PI) / 180;
    addSlot({ kind: 'build', regionId: heart.id, x: nz(Math.round(Math.cos(a) * s.dist)), y: nz(Math.round(Math.sin(a) * s.dist)) });
  }
  const addWall = (child) => {
    const parent = regions[child.parent];
    const u = unit(parent.x, parent.y, child.x, child.y);
    addSlot({ kind: 'wall', regionId: parent.id, edge: child.id,
      x: nz(Math.round(parent.x + u.x * m.wallSlotDistance)), y: nz(Math.round(parent.y + u.y * m.wallSlotDistance)),
      ux: nz(-u.x), uy: nz(-u.y) });
  };
  for (const g of regions) if (g.ring === 1) addWall(g);
  for (const g of regions) {
    if (g.ring === 0) continue;
    // Outer regions: build slots between the roads; the outermost free spot holds the resource field.
    const parent = regions[g.parent];
    const inward = Math.atan2(parent.y - g.y, parent.x - g.x);
    const cands = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 + 30) * Math.PI / 180;
      const diff = Math.abs(Math.atan2(Math.sin(a - inward), Math.cos(a - inward)));
      cands.push({ a, diff });
    }
    cands.sort((p, q) => q.diff - p.diff); // outermost first
    const free = cands.slice(0, 5);
    const place = (c, dist) => ({ x: nz(Math.round(g.x + Math.cos(c.a) * dist)), y: nz(Math.round(g.y + Math.sin(c.a) * dist)) });
    let used = 0;
    if (g.feature) { addSlot({ kind: 'feature', feature: g.feature, regionId: g.id, ...place(free[0], m.featureSlotDistance) }); used = 1; }
    for (let i = 0; i < m.outerBuildSlots; i++) {
      addSlot({ kind: 'build', regionId: g.id, ...place(free[used + i], m.outerSlotDistance) });
    }
  }
  for (const g of regions) if (g.ring >= 2) addWall(g);
  return { regions, slots };
}

/** Roads for the current realm: one per source region, as a polyline to the castle. */
export function buildPaths(regions, slots) {
  const m = CONFIG.map;
  const paths = [];
  const frontier = regions.filter((region) => !region.owned && !region.closed && region.parent >= 0 && regions[region.parent].owned);
  // Once every region is held, attackers still arrive from outside the empire.
  const sources = frontier.length ? frontier : regions.filter((region) => region.ring === m.rings);
  for (const src of sources) {
    const chain = [src];
    while (chain[chain.length - 1].parent >= 0) chain.push(regions[chain[chain.length - 1].parent]);
    const out = unit(regions[src.parent].x, regions[src.parent].y, src.x, src.y);
    const pts = [{ x: nz(src.x + out.x * m.spawnBeyond), y: nz(src.y + out.y * m.spawnBeyond) }];
    for (const g of chain) pts.push({ x: g.x, y: g.y });
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    // Road slots on this road: the one at every border the road crosses.
    const walls = [];
    for (let i = 0; i < chain.length - 1; i++) {
      for (const wall of slots) {
        if (wall.kind !== 'wall' || wall.edge !== chain[i].id || (wall.free && !wall.building)) continue;
        const d = cum[i + 1] + Math.hypot(wall.x - chain[i].x, wall.y - chain[i].y);
        walls.push({ slot: wall.id, d });
      }
    }
    walls.sort((a, b) => a.d - b.d);
    paths.push({
      id: paths.length, sourceId: src.id, pts, cum, length: cum[cum.length - 1], walls,
      entryD: src.owned ? cum[1] / 2 : cum[1] + (cum[2] - cum[1]) / 2,
    });
  }
  return paths;
}

/** Position on a road polyline at distance d. Writes into `out` (no allocation in hot loops). */
export function pointOnPath(path, d, out = { x: 0, y: 0, ux: 0, uy: 0 }) {
  const { pts, cum } = path;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < d) i++;
  const a = pts[i - 1]; const b = pts[i];
  const seg = cum[i] - cum[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (d - cum[i - 1]) / seg));
  out.ux = (b.x - a.x) / seg;
  out.uy = (b.y - a.y) / seg;
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  return out;
}

/** Region whose hex contains (x, y), or null. */
export function regionAt(regions, x, y) {
  const s = CONFIG.map.regionSize;
  let best = null; let bestD = Infinity;
  for (const g of regions) {
    const d = (g.x - x) ** 2 + (g.y - y) ** 2;
    if (d < bestD) { bestD = d; best = g; }
  }
  return bestD <= s * s ? best : null;
}

/** The point where the day preview marks an incoming road. */
export function attackEntrance(path, out) {
  return pointOnPath(path, path.entryD - CONFIG.map.attackEntranceOffset, out);
}

/** Camera bounds of the owned regions and, optionally, the campaign objective. */
export function ownedBounds(regions, objectiveKey) {
  const s = CONFIG.map.regionSize;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const r of regions) {
    if (!r.owned && (!objectiveKey || r.key !== objectiveKey)) continue;
    minX = Math.min(minX, r.x - s * SQRT3 / 2); maxX = Math.max(maxX, r.x + s * SQRT3 / 2);
    minY = Math.min(minY, r.y - s); maxY = Math.max(maxY, r.y + s);
  }
  return { minX, minY, maxX, maxY };
}

/** Include the marked entrances of all active attack roads when framing the realm. */
export function nightViewBounds(state, objectiveKey) {
  const bounds = ownedBounds(state.regions, objectiveKey);
  for (const { pathId } of state.wave.attacks) {
    const { x, y } = attackEntrance(state.paths[pathId]);
    bounds.minX = Math.min(bounds.minX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.maxY = Math.max(bounds.maxY, y);
  }
  return bounds;
}

/** Bounding box of the whole map. */
export function mapBounds(regions) {
  const s = CONFIG.map.regionSize;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const r of regions) {
    minX = Math.min(minX, r.x - s); maxX = Math.max(maxX, r.x + s);
    minY = Math.min(minY, r.y - s); maxY = Math.max(maxY, r.y + s);
  }
  return { minX, minY, maxX, maxY };
}
