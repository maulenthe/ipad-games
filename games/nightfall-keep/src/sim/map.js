// Map geometry: the roads of a map as polylines to the keep. Pure functions, no DOM.
import { CONFIG } from '../config.js';
import { findDetour, wallSegments } from './detour.js';

/** Roads of the map: one polyline per road, from outside to the keep, with the road defences on it.
 * Each defence knows the way around it (`detour`, null if there is none); `only` limits that search to some slots. */
export function buildPaths(terrain, slots, only = null) {
  const segments = wallSegments(slots);
  const gap = CONFIG.walls.gap;
  return terrain.roads.map((road, id) => {
    const pts = road.pts.map(([x, y]) => ({ x, y }));
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const length = cum[cum.length - 1];
    const walls = [];
    for (const slot of slots) {
      if (slot.kind === 'wall' && slot.pathId === id && slot.building) walls.push({ slot: slot.id, d: slot.d });
    }
    walls.sort((a, b) => a.d - b.d);
    // `opens`: first night enemies come over this road (a new way in the second act), 1 for most roads.
    const path = { id, name: road.name, opens: road.opens ?? 1, pts, cum, length, walls, entryD: length - CONFIG.map.entryDistance };
    for (const wall of walls) {
      if (only && !only.includes(wall.slot)) { wall.detour = null; continue; }
      const from = pointOnPath(path, wall.d - gap, { x: 0, y: 0, ux: 0, uy: 0 });
      const to = pointOnPath(path, wall.d + gap, { x: 0, y: 0, ux: 0, uy: 0 });
      wall.detour = findDetour(terrain, segments, { x: from.x, y: from.y }, { x: to.x, y: to.y });
    }
    return path;
  });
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

/** Nearest road point to (x, y) within `reach`: { x, y, ux, uy, pathId, d } or null. */
export function roadNear(paths, x, y, reach) {
  let nearest = null;
  for (const path of paths) {
    const { pts, cum } = path;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]; const seg = cum[i] - cum[i - 1];
      const ux = (pts[i].x - a.x) / seg; const uy = (pts[i].y - a.y) / seg;
      const along = Math.max(0, Math.min(seg, (x - a.x) * ux + (y - a.y) * uy));
      const px = a.x + along * ux; const py = a.y + along * uy;
      const distance = Math.hypot(x - px, y - py);
      if (distance >= reach) continue;
      reach = distance;
      nearest = { x: px, y: py, ux, uy, pathId: path.id, d: cum[i - 1] + along };
    }
  }
  return nearest;
}

/** The point where the day preview marks an incoming road. */
export function attackEntrance(path, out) {
  return pointOnPath(path, path.entryD - CONFIG.map.attackEntranceOffset, out);
}

/** NK-115: road distance where enemies step out of their camp, next to the attack marker (QA 13.12.: no 12–30 s walk off screen). */
export function spawnDistance(path) {
  return Math.max(0, path.entryD - CONFIG.map.attackEntranceOffset - CONFIG.map.campBack);
}

const COMPASS = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'];

/** Compass word for a point seen from the keep in the middle (screen y points south). */
export function compassOf(x, y) {
  return COMPASS[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
}

/** Camera bounds of the village ground. */
export function villageBounds(terrain) {
  const r = terrain.buildRadius * CONFIG.camera.villageShare;
  return { minX: -r, minY: -r, maxX: r, maxY: r, ...terrain.view };
}

/** The village plus the marked entrances of all active attack roads. */
export function nightViewBounds(state, terrain) {
  const bounds = villageBounds(terrain);
  // The whole ring stays in sight, with the height of its towers.
  const { towerTop, side } = CONFIG.camera.villagePad;
  for (const s of state.slots) {
    if (!s.building) continue;
    for (const { x, y } of s.wallLine ? [s.wallLine.start, s.wallLine.end] : [s]) {
      bounds.minX = Math.min(bounds.minX, x - side); bounds.maxX = Math.max(bounds.maxX, x + side);
      bounds.minY = Math.min(bounds.minY, y - towerTop); bounds.maxY = Math.max(bounds.maxY, y + side);
    }
  }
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
export function mapBounds() {
  const h = CONFIG.map.half;
  return { minX: -h, minY: -h, maxX: h, maxY: h };
}
