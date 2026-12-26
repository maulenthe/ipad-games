// Map projection, city lookup, and distances. Pure, no DOM.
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
