// Map projection, city lookup, distances and route arcs. Pure, no DOM.
import { CONFIG } from '../config.js';

const M = CONFIG.map;
const KM_PER_DEG_LON = M.kmPerDegLat * Math.cos((M.lat0 * Math.PI) / 180);

/** lon/lat -> world coordinates in km (x east, y south). */
export function project(lon, lat) {
  return { x: (lon - M.lon0) * KM_PER_DEG_LON, y: (M.lat0 - lat) * M.kmPerDegLat };
}

function boundsFor(extent) {
  const a = project(extent.lonMin, extent.latMax);
  const b = project(extent.lonMax, extent.latMin);
  return { minX: a.x, minY: a.y, maxX: b.x, maxY: b.y };
}

export const MAP_BOUNDS = boundsFor(M.extent);
export const ATLANTIC_BOUNDS = boundsFor(M.atlanticExtent);

export const CITIES = CONFIG.cities.list.map((c) => ({ ...c, ...project(c.lon, c.lat) }));
export const CITY = Object.fromEntries(CITIES.map((c) => [c.id, c]));

export function distanceKm(a, b) {
  const A = CITY[a];
  const B = CITY[b];
  return Math.hypot(A.x - B.x, A.y - B.y);
}

/** True if one city is in America and the other in Europe. */
export function crossesAtlantic(a, b) {
  return (CITY[a].lon < M.oceanLon) !== (CITY[b].lon < M.oceanLon);
}

/** Canonical key of an unordered city pair. */
export function pairKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

const ARC_BEND = 0.12; // control-point offset as share of the chord length

/** Quadratic Bézier control point of the arc between two cities (always bends the same way). */
export function arcControl(a, b, bend = ARC_BEND) {
  const [p, q] = a < b ? [CITY[a], CITY[b]] : [CITY[b], CITY[a]];
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  return { x: mx - dy * bend, y: my + dx * bend };
}

/** Point and heading on the arc from city `from` to city `to` at t ∈ [0, 1]. */
export function arcPoint(from, to, t, out = { x: 0, y: 0, angle: 0 }, bend = ARC_BEND) {
  const P = CITY[from];
  const Q = CITY[to];
  const C = arcControl(from, to, bend);
  const u = 1 - t;
  out.x = u * u * P.x + 2 * u * t * C.x + t * t * Q.x;
  out.y = u * u * P.y + 2 * u * t * C.y + t * t * Q.y;
  const tx = 2 * u * (C.x - P.x) + 2 * t * (Q.x - C.x);
  const ty = 2 * u * (C.y - P.y) + 2 * t * (Q.y - C.y);
  out.angle = Math.atan2(ty, tx);
  return out;
}
