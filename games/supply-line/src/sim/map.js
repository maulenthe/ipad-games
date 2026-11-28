// Static map data derived from config (never stored in the save).
import { CONFIG } from '../config.js';

export const TERRAIN = { ground: 0, path: 1, forest: 2, ore: 3, coal: 4, oil: 5, copper: 6 };
export const TERRAIN_NAMES = ['ground', 'path', 'forest', 'ore', 'coal', 'oil', 'copper'];

const cache = new Map();

/** Returns the (cached) map model for a map id. */
export function getMap(id) {
  let m = cache.get(id);
  if (!m) { m = buildMap(CONFIG.maps[id]); cache.set(id, m); }
  return m;
}

function buildMap(def) {
  const { cols, rows } = def;
  const terrain = new Uint8Array(cols * rows);

  for (const [name, rects] of Object.entries(def.resources)) {
    const code = TERRAIN[name];
    for (const [c0, r0, w, h] of rects) {
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) terrain[r * cols + c] = code;
    }
  }

  // Path: polyline through tile centres. Mark all in-bounds tiles on it.
  const pts = def.path.map(([c, r]) => [c + 0.5, r + 0.5]);
  const segLen = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    segLen.push(len);
    total += len;
    const steps = Math.ceil(len);
    for (let s = 0; s <= steps; s++) {
      const c = Math.floor(ax + ((bx - ax) * s) / steps);
      const r = Math.floor(ay + ((by - ay) * s) / steps);
      if (c >= 0 && r >= 0 && c < cols && r < rows) terrain[r * cols + c] = TERRAIN.path;
    }
  }

  return {
    name: def.name,
    cols,
    rows,
    terrain,
    hq: def.hq,
    pathPts: pts,
    segLen,
    pathLen: total,
    terrainAt(col, row) {
      if (col < 0 || row < 0 || col >= cols || row >= rows) return -1;
      return terrain[row * cols + col];
    },
  };
}

/** Writes the position at distance d along the path into out = {x, y} (tile units). */
export function pointOnPath(map, d, out) {
  const pts = map.pathPts;
  let rest = d;
  for (let i = 0; i < map.segLen.length; i++) {
    const len = map.segLen[i];
    if (rest <= len || i === map.segLen.length - 1) {
      const t = len > 0 ? Math.min(1, rest / len) : 0;
      out.x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      out.y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      return out;
    }
    rest -= len;
  }
  out.x = pts[0][0];
  out.y = pts[0][1];
  return out;
}
