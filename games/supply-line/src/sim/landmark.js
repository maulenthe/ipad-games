// Biome landmark (ART.md "Art Bible 2.0" B2): one per map, at the map edge, never on the path or a build field.
// Coast: a lighthouse on a water tile (nobody builds in water). Mountain: a peak of CONFIG.landmark.peak² ground
// tiles in a corner – these tiles are not a build field (checkPlacement). Winter (ART B3.4): the snowed-in train,
// 3 × 2 tiles in a corner, the same rule. Chapter I (coal) has none.
// A map may name its spot (`landmark: [col, row]`); otherwise it is found from the map, always the same way.
import { CONFIG } from '../config.js';
import { TERRAIN } from './map.js';

const cache = new WeakMap();

/** Distance in tiles (Chebyshev) from (col, row) to the nearest tile matching `hit`, up to `max`. */
function clearance(map, col, row, max, hit) {
  for (let d = 0; d <= max; d++) {
    for (let r = row - d; r <= row + d; r++) {
      for (let c = col - d; c <= col + d; c++) {
        if (Math.max(Math.abs(c - col), Math.abs(r - row)) !== d) continue;
        if (hit(map.terrainAt(c, r), c, r)) return d;
      }
    }
  }
  return max + 1;
}

function hqs(map) {
  const list = [map.hq];
  const def = CONFIG.maps[map.id];
  if (def?.outpost) list.push(def.outpost);
  return list.filter(Boolean);
}

function findLighthouse(map) {
  const L = CONFIG.landmark;
  const wetOrOut = (c, r) => { const t = map.terrainAt(c, r); return t === -1 || t === TERRAIN.water; };
  let best = null;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (map.terrainAt(c, r) !== TERRAIN.water) continue;
      let open = true;
      for (let dr = -1; dr <= 1 && open; dr++) for (let dc = -1; dc <= 1; dc++) if (!wetOrOut(c + dc, r + dr)) { open = false; break; }
      if (!open) continue;
      if (clearance(map, c, r, L.pathGap, (t) => t === TERRAIN.path || t === TERRAIN.bridge) <= L.pathGap) continue;
      // Nearest to a top corner (one tile inside, so the tower is seen whole; the bottom edge lies under the
      // build bar), then the first in reading order.
      const corner = Math.min(Math.hypot(c - 1, r - 1), Math.hypot(map.cols - 2 - c, r - 1));
      if (!best || corner < best.corner) best = { corner, col: c, row: r };
    }
  }
  return best && { kind: 'lighthouse', col: best.col, row: best.row, w: 1, h: 1 };
}

/** A free w × h block of ground in a corner (top corners first), away from path, fields and HQ. */
function findPeak(map, w = CONFIG.landmark.peak, h = w, kind = 'peak') {
  const L = CONFIG.landmark;
  const n = Math.max(w, h);
  const away = hqs(map);
  // QA-Spaß 04.12.: a peak flush in the corner lay half under the top bar – in each corner try up to `inset` tiles
  // away from both edges first (rows before columns), then closer.
  const corners = [];
  for (const [right, bottom] of [[true, false], [false, false], [true, true], [false, true]]) {
    for (let ri = L.inset; ri >= 0; ri--) {
      for (let ci = L.inset; ci >= 0; ci--) {
        const col = right ? map.cols - w - ci : ci;
        const row = bottom ? map.rows - h - ri : ri;
        corners.push({ col, row, far: Math.min(...away.map((h) => Math.hypot(h.col - col, h.row - row))) });
      }
    }
  }
  // Top corners first: the bottom edge lies under the build bar.
  for (const k of corners) {
    if (k.far < L.hqGap) continue;
    let ok = true;
    for (let r = k.row; r < k.row + h && ok; r++) {
      for (let c = k.col; c < k.col + w; c++) {
        if (map.terrainAt(c, r) !== TERRAIN.ground || clearance(map, c, r, L.pathGap, (t) => t !== TERRAIN.ground && t !== -1) <= L.pathGap) { ok = false; break; }
      }
    }
    if (ok) return { kind, col: k.col, row: k.row, w, h };
  }
  return null;
}

/** { kind: 'lighthouse'|'peak'|'loco', col, row, w, h } or null. Cached per map. */
export function landmarkOf(map) {
  if (cache.has(map)) return cache.get(map);
  const def = CONFIG.maps[map.id];
  let mark = null;
  if (map.biome === 'coast') mark = findLighthouse(map);
  else if (map.biome === 'mountain') mark = findPeak(map);
  else if (map.biome === 'winter') mark = findPeak(map, CONFIG.landmark.loco[0], CONFIG.landmark.loco[1], 'loco'); // ART B3.4
  if (mark && Array.isArray(def?.landmark)) { mark.col = def.landmark[0]; mark.row = def.landmark[1]; }
  cache.set(map, mark);
  return mark;
}

/** True when (col, row) lies under the peak or the snowed-in train (not a build field). The lighthouse stands in water. */
export function onLandmark(map, col, row) {
  const m = landmarkOf(map);
  return !!m && (m.kind === 'peak' || m.kind === 'loco') && col >= m.col && row >= m.row && col < m.col + m.w && row < m.row + m.h;
}
