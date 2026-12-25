// Map projection, city lookup, distances and route arcs. Pure, no DOM.
import { CONFIG } from '../config.js';

const M = CONFIG.map;
const KM_PER_DEG_LON = M.kmPerDegLat * Math.cos((M.lat0 * Math.PI) / 180);

/** lon/lat -> world coordinates in km (x east, y south). */
export function project(lon, lat) {
  return { x: (lon - M.lon0) * KM_PER_DEG_LON, y: (M.lat0 - lat) * M.kmPerDegLat };
}

export const CITY = Object.fromEntries(Object.entries(CONFIG.cities)
  .map(([id, c]) => [id, { id, ...c, ...project(c.lon, c.lat) }]));

export function distanceKm(a, b) {
  return Math.hypot(CITY[a].x - CITY[b].x, CITY[a].y - CITY[b].y);
}

const ARC_BEND = 0.12; // control-point offset as share of the chord length

/** Point and heading on the arc from city `from` to city `to` at t ∈ [0, 1]. A pair always bends the same way. */
export function arcPoint(from, to, t, out = { x: 0, y: 0, angle: 0 }) {
  const P = CITY[from];
  const Q = CITY[to];
  const side = from < to ? ARC_BEND : -ARC_BEND;
  const cx = (P.x + Q.x) / 2 - (Q.y - P.y) * side;
  const cy = (P.y + Q.y) / 2 + (Q.x - P.x) * side;
  const u = 1 - t;
  out.x = u * u * P.x + 2 * u * t * cx + t * t * Q.x;
  out.y = u * u * P.y + 2 * u * t * cy + t * t * Q.y;
  out.angle = Math.atan2(u * (cy - P.y) + t * (Q.y - cy), u * (cx - P.x) + t * (Q.x - cx));
  return out;
}
