// Map geometry: region hexes, roads and slots. Pure functions, no DOM.
import { CONFIG } from '../config.js';

const SQRT3 = Math.sqrt(3);
const nz = (v) => v + 0; // turn -0 into 0 so saves roundtrip exactly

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

/** Builds regions, roads and slots from config. Result is plain data (serialisable). */
export function buildMap() {
  const m = CONFIG.map;
  const regions = m.regions.map((def) => {
    const c = regionCenter(def.q, def.r);
    return { id: def.id, q: def.q, r: def.r, x: c.x, y: c.y, owned: !!def.owned };
  });

  // One road per dark neighbour, from its far side to the castle.
  const paths = [];
  for (const reg of regions) {
    if (reg.owned) continue;
    const len = Math.hypot(reg.x, reg.y);
    const ux = nz(reg.x / len);
    const uy = nz(reg.y / len);
    paths.push({
      id: paths.length,
      regionId: reg.id,
      // start (spawn) -> end (castle centre); enemies walk along d = 0..length
      sx: nz(ux * m.spawnDistance), sy: nz(uy * m.spawnDistance),
      ux: nz(-ux), uy: nz(-uy),
      length: m.spawnDistance,
    });
  }

  const slots = [];
  for (const s of m.buildSlots) {
    const a = (s.angle * Math.PI) / 180;
    slots.push({ id: slots.length, kind: 'build', regionId: 'heart',
      x: nz(Math.round(Math.cos(a) * s.dist)), y: nz(Math.round(Math.sin(a) * s.dist)), building: null });
  }
  for (const p of paths) {
    const d = p.length - m.wallSlotDistance;
    const pos = pointOnPath(p, d);
    slots.push({ id: slots.length, kind: 'wall', regionId: 'heart', pathId: p.id, pathDist: d,
      x: nz(Math.round(pos.x)), y: nz(Math.round(pos.y)), building: null });
  }
  return { regions, paths, slots };
}

export function pointOnPath(path, d) {
  return { x: path.sx + path.ux * d, y: path.sy + path.uy * d };
}

/** Bounding box of all owned regions (for camera fitting). */
export function ownedBounds(regions) {
  const s = CONFIG.map.regionSize;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const r of regions) {
    if (!r.owned) continue;
    minX = Math.min(minX, r.x - s * SQRT3 / 2); maxX = Math.max(maxX, r.x + s * SQRT3 / 2);
    minY = Math.min(minY, r.y - s); maxY = Math.max(maxY, r.y + s);
  }
  return { minX, minY, maxX, maxY };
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
