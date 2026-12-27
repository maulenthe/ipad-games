// ART AB (Art 13.12.) „Wasser hat Tiefe, keine Stufen.“ The coast sea in the terrain cache (0 cost per frame):
// AB1 depth as a soft gradient – the Euclidean distance to the nearest land tile, sampled on a small helper canvas
// (depthPx cells per tile) and drawn up with smoothing, so the corners of the depth are round; AB2 a few rare glints
// instead of a grid of wave arcs; AB3 the quay wall has height – a shadow and a water line on the water side, round
// in the corners of the basin; AB4 a few barges moored at the quay. Pure parts (shoreDistance, depthField, depthColour, glintSpots) are tested without a DOM.
import { THEME, tint } from './theme.js';
import { TERRAIN } from './sim/map.js';
import { onLandmark } from './sim/landmark.js';
import { tileNoise, shoreEdges } from './biomeview.js';
import { basinAt, inSaltGarden } from './saltview.js';

const fieldCache = new WeakMap();
const glintCache = new WeakMap();
const bargeCache = new WeakMap();

// Off-map counts as open sea; path, pier and bridge tiles do not count as land (as the old depth steps).
function isLand(map, c, r) {
  const t = map.terrainAt(c, r);
  return t !== -1 && t !== TERRAIN.water && t !== TERRAIN.path && t !== TERRAIN.bridge;
}

/** Euclidean distance in tiles from the point (x, y) to the nearest land tile (as a square), capped at `cap`. */
export function shoreDistance(map, x, y, cap = THEME.coastArt.depthStops.at(-1)) {
  let best = cap * cap;
  const k = Math.ceil(cap);
  const c0 = Math.floor(x);
  const r0 = Math.floor(y);
  for (let r = r0 - k; r <= r0 + k; r++) {
    const dy = y < r ? r - y : y > r + 1 ? y - r - 1 : 0;
    if (dy * dy >= best) continue;
    for (let c = c0 - k; c <= c0 + k; c++) {
      if (!isLand(map, c, r)) continue;
      const dx = x < c ? c - x : x > c + 1 ? x - c - 1 : 0;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) best = d2;
    }
  }
  return Math.sqrt(best);
}

/** AB1: { px, w, h, d } – the shore distance at the centre of every cell (px cells per tile), whole map. Cached. */
export function depthField(map) {
  let f = fieldCache.get(map);
  if (f) return f;
  const px = THEME.coastArt.depthPx;
  const w = map.cols * px;
  const h = map.rows * px;
  const d = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) d[j * w + i] = shoreDistance(map, (i + 0.5) / px, (j + 0.5) / px);
  }
  f = { px, w, h, d };
  fieldCache.set(map, f);
  return f;
}

const channels = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** The ladder colour at distance d: linear between the stops THEME.coastArt.depthStops, as [r, g, b] (0..255). */
export function depthColour(ladder, d, out = [0, 0, 0]) {
  const S = THEME.coastArt.depthStops;
  let i = 0;
  while (i < S.length - 2 && d > S[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (d - S[i]) / (S[i + 1] - S[i])));
  const a = channels(ladder[i]);
  const b = channels(ladder[i + 1]);
  for (let k = 0; k < 3; k++) out[k] = Math.round(a[k] + (b[k] - a[k]) * t);
  return out;
}

/** AB1: the sea as one smooth gradient, clipped to the water tiles. ladder: depthDay or depth (night). */
export function drawSeaDepth(g, map, T, ladder) {
  g.save();
  g.beginPath();
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.water) g.rect(c * T, r * T, T, T);
  }
  g.clip();
  const F = depthField(map);
  const aux = document.createElement('canvas');
  aux.width = F.w;
  aux.height = F.h;
  const a = aux.getContext('2d');
  if (a) {
    const img = a.createImageData(F.w, F.h);
    const c = [0, 0, 0];
    for (let i = 0; i < F.d.length; i++) {
      depthColour(ladder, F.d[i], c);
      img.data[i * 4] = c[0];
      img.data[i * 4 + 1] = c[1];
      img.data[i * 4 + 2] = c[2];
      img.data[i * 4 + 3] = 255;
    }
    a.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(aux, 0, 0, map.cols * T, map.rows * T);
    aux.width = aux.height = 0; // free the helper at once (canvasmem.js)
  } else { // Safari without canvas memory: the sea stays one even colour
    g.fillStyle = ladder[2];
    g.fillRect(0, 0, map.cols * T, map.rows * T);
  }
  g.restore();
}

/**
 * AB2: at most one glint per water tile – { x, y, a } (centre in tiles, tilt in radians). Near the shore more often
 * than in the open sea; never two in neighbour tiles at the same height (a row would read as a pattern). Cached.
 */
export function glintSpots(map) {
  let list = glintCache.get(map);
  if (list) return list;
  const G = THEME.coastArt.glint;
  list = [];
  let prev = null; // glint of the tile to the left, same row
  for (let r = 0; r < map.rows; r++) {
    prev = null;
    for (let c = 0; c < map.cols; c++) {
      const left = prev;
      prev = null;
      if (map.terrainAt(c, r) !== TERRAIN.water) continue;
      const lim = shoreDistance(map, c + 0.5, r + 0.5) < G.nearD ? G.near : G.far;
      const y = r + G.inset + (1 - 2 * G.inset) * tileNoise(c, r, 13);
      const x = c + G.inset + (1 - 2 * G.inset) * tileNoise(c, r, 12);
      // ART AH: in the salt garden only the two sea-water basins glint, rarely and clear of the dams
      const garden = inSaltGarden(map, x, y);
      if (garden && !(basinAt(map, x, y)?.n <= 2 && basinAt(map, x - G.len, y) && basinAt(map, x + G.len, y))) continue;
      if (tileNoise(c, r, 11) >= (garden ? THEME.saltGarden.glint : lim)) continue;
      if (left && Math.abs(left.y - y) < G.sameRow) continue;
      prev = { x, y, a: (tileNoise(c, r, 14) * 2 - 1) * (G.tilt * Math.PI) / 180 };
      list.push(prev);
    }
  }
  glintCache.set(map, list);
  return list;
}

/** AB2: the glints as flat light arcs, white by day, warm and fainter at night. */
export function drawGlints(g, map, T) {
  const G = THEME.coastArt.glint;
  const look = map.day ? G.day : G.night;
  const half = (G.len / 2) * T;
  g.strokeStyle = tint(look.color, look.alpha);
  g.lineWidth = G.w;
  g.lineCap = 'round';
  g.beginPath();
  for (const s of glintSpots(map)) {
    const cx = Math.cos(s.a);
    const sy = Math.sin(s.a);
    const x = s.x * T;
    const y = s.y * T;
    g.moveTo(x - cx * half, y - sy * half);
    g.quadraticCurveTo(x + sy * G.lift * T, y - cx * G.lift * T, x + cx * half, y + sy * half);
  }
  g.stroke();
  g.lineCap = 'butt';
}

/**
 * AB3: corners of a basin – water tiles with a quay wall on a horizontal and a vertical side: { px, py, nx, ny } (the
 * tile corner where both walls meet, the directions into the water).
 */
export function quayCorners(map) {
  const by = new Map();
  for (const e of shoreEdges(map).quay) {
    const k = e.row * map.cols + e.col;
    const o = by.get(k) ?? { col: e.col, row: e.row };
    if (e.nx) o.nx = e.nx; else o.ny = e.ny;
    by.set(k, o);
  }
  const out = [];
  for (const o of by.values()) {
    if (!o.nx || !o.ny) continue;
    out.push({ px: o.nx === 1 ? o.col : o.col + 1, py: o.ny === 1 ? o.row : o.row + 1, nx: o.nx, ny: o.ny });
  }
  return out;
}

/** AB3: shadow and water line in front of every quay wall (after the quay stone, drawBiomeStatic). */
export function drawQuayShade(g, map, T) {
  const C = THEME.coastArt;
  const Q = C.quayShade;
  const { quay } = shoreEdges(map);
  if (!quay.length) return;
  const corners = quayCorners(map);
  const at = (o, a, b) => [(o.px + o.nx * a) * T, (o.py + o.ny * b) * T]; // a corner's frame, in px
  // Shadow: one path, so overlapping strips in a corner do not darken twice; a small fillet rounds the corner.
  const a0 = C.quayW;
  const a1 = C.quayW + Q.w;
  const rho = Q.round;
  g.fillStyle = Q.shadow;
  g.beginPath();
  for (const e of quay) {
    const x = e.nx ? e.x0 + e.nx * (e.nx > 0 ? a0 : a1) : e.x0;
    const y = e.ny ? e.y0 + e.ny * (e.ny > 0 ? a0 : a1) : e.y0;
    g.rect(x * T, y * T, (e.nx ? Q.w : 1) * T, (e.ny ? Q.w : 1) * T);
  }
  for (const o of corners) {
    g.moveTo(...at(o, a1, a1));
    g.lineTo(...at(o, a1 + rho, a1));
    g.quadraticCurveTo(...at(o, a1, a1), ...at(o, a1, a1 + rho));
    g.closePath();
  }
  g.fill();
  // Water line: a thin light line a little in front of the stone, cut back in a corner and joined by a curve.
  const d = C.quayW + Q.lineAt;
  const cut = new Set(corners.map((o) => `${o.px},${o.py}`));
  g.strokeStyle = tint(Q.line, Q.lineA);
  g.lineWidth = Q.lineW;
  g.beginPath();
  for (const e of quay) {
    // the edge as a segment along its wall, moved d into the water; trimmed where a corner of the basin sits
    let [x0, y0, x1, y1] = [e.x0 + e.nx * d, e.y0 + e.ny * d, e.x1 + e.nx * d, e.y1 + e.ny * d];
    const trim = d + rho;
    if (cut.has(`${e.x0},${e.y0}`)) { x0 += e.ny ? trim : 0; y0 += e.nx ? trim : 0; }
    if (cut.has(`${e.x1},${e.y1}`)) { x1 -= e.ny ? trim : 0; y1 -= e.nx ? trim : 0; }
    g.moveTo(x0 * T, y0 * T);
    g.lineTo(x1 * T, y1 * T);
  }
  for (const o of corners) {
    g.moveTo(...at(o, d + rho, d));
    g.quadraticCurveTo(...at(o, d, d), ...at(o, d, d + rho));
  }
  g.stroke();
}

/**
 * AB4: barges at the quay – one per `per` quay edges, at most `max`: { x, y, tx, ty, nx, ny } (centre in tiles, the
 * direction of the bow along the wall, the direction into the water). Only where no path or bridge lies within one
 * tile and not on the landmark; never in a corner of the basin; `space` tiles apart. Cached.
 */
export function bargeSpots(map) {
  let list = bargeCache.get(map);
  if (list) return list;
  const B = THEME.coastArt.barge;
  const { quay } = shoreEdges(map);
  const corner = new Set(quayCorners(map).map((o) => `${o.px},${o.py}`));
  const busy = (c, r) => { const t = map.terrainAt(c, r); return t === TERRAIN.path || t === TERRAIN.bridge; };
  const free = (e) => {
    if (corner.has(`${e.x0},${e.y0}`) || corner.has(`${e.x1},${e.y1}`) || onLandmark(map, e.col, e.row)) return false;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (busy(e.col + dc, e.row + dr)) return false;
    return true;
  };
  const want = Math.min(B.max, Math.floor(quay.length / B.per));
  const order = quay.filter(free).sort((a, b) => tileNoise(a.col, a.row, 17) - tileNoise(b.col, b.row, 17));
  list = [];
  for (const e of order) {
    if (list.length >= want) break;
    const off = THEME.coastArt.quayW + B.gap + B.wide / 2;
    const x = (e.x0 + e.x1) / 2 + e.nx * off;
    const y = (e.y0 + e.y1) / 2 + e.ny * off;
    if (list.some((o) => Math.hypot(o.x - x, o.y - y) < B.space)) continue;
    // ART AH: barges stay in the harbour canal, never on a dam or in a salt pan
    if (map.saltGarden && (e.ny ? y + B.wide / 2 : y + B.len / 2) > map.saltGarden.dam - THEME.saltGarden.mainW / 2) continue;
    const flip = tileNoise(e.col, e.row, 18) < 0.5 ? 1 : -1; // which way the bow points
    list.push({ x, y, tx: e.ny ? flip : 0, ty: e.nx ? flip : 0, nx: e.nx, ny: e.ny });
  }
  bargeCache.set(map, list);
  return list;
}

/** AB4: a barge from above – shadow, hull with a round bow, deck, two beams. No light, no motion. */
export function drawBarges(g, map, T) {
  const B = THEME.coastArt.barge;
  const L = B.len * T;
  const h = B.wide * T;
  const hull = (inset) => {
    const r = h / 2 - inset;
    g.beginPath();
    g.moveTo(-L / 2 + inset, -r);
    g.lineTo(L / 2 - h / 2, -r);
    g.arc(L / 2 - h / 2, 0, r, -Math.PI / 2, Math.PI / 2);
    g.lineTo(-L / 2 + inset, r);
    g.closePath();
  };
  for (const b of bargeSpots(map)) {
    for (const shade of [true, false]) {
      g.save();
      g.translate((b.x + (shade ? B.drop : 0)) * T, (b.y + (shade ? B.drop : 0)) * T);
      g.rotate(Math.atan2(b.ty, b.tx));
      hull(0);
      if (shade) {
        g.fillStyle = B.shadow;
        g.fill();
        g.restore();
        continue;
      }
      g.fillStyle = B.hull;
      g.fill();
      g.strokeStyle = B.outline;
      g.lineWidth = B.outlineW;
      g.stroke();
      hull(B.inset * T);
      g.fillStyle = B.deck;
      g.fill();
      g.strokeStyle = B.beam;
      g.lineWidth = B.beamW;
      g.beginPath();
      for (const k of B.beams) { g.moveTo(k * L, -h / 2 + B.inset * T); g.lineTo(k * L, h / 2 - B.inset * T); }
      g.stroke();
      g.restore();
    }
  }
}
