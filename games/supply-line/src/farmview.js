// ART AC „Kohlerevier bei Tag“ (Art 14.12.): chapter I by day is a model plate, not a table cloth. Outside the network
// lies farmland – fields with furrows and hedges (AC1) – and one spoil tip says „Kohlerevier“ (AC3). Everything sits in
// the terrain cache (0 cost per frame), every choice comes from the tile hash (the same map always looks the same, no
// save change). Values: THEME.biomes.day.fields and .tip. Pure placement in fieldPlots / tipSpots (tested).
import { TERRAIN } from './sim/map.js';
import { onLandmark } from './sim/landmark.js';
import { sceneryOf } from './sceneryview.js';
import { shoreEdges } from './biomeview.js';

const TAU = Math.PI * 2;
const RESOURCE = new Set([TERRAIN.forest, TERRAIN.ore, TERRAIN.coal, TERRAIN.oil, TERRAIN.copper]);

/** Stable pseudo-random number in [0, 1) per tile and key (same as terrainview.js tileHash). */
function tileHash(col, row, k) {
  let x = (Math.imul(col + 101, 374761393) + Math.imul(row + 37, 668265263) + Math.imul(k + 7, 362437)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

/** Chebyshev distance from tile (c, r) to the 2 × 2 HQ (Infinity without HQ). */
function hqDist(map, c, r) {
  if (!map.hq) return Infinity;
  const dx = Math.max(map.hq.col - c, 0, c - (map.hq.col + 1));
  const dy = Math.max(map.hq.row - r, 0, r - (map.hq.row + 1));
  return Math.max(dx, dy);
}

/** True if no tile within `gap` (Chebyshev) of the rectangle [c0, c0 + w) × [r0, r0 + h) matches `bad`. */
function clearAround(map, c0, r0, w, h, gap, bad) {
  for (let r = r0 - gap; r < r0 + h + gap; r++) {
    for (let c = c0 - gap; c < c0 + w + gap; c++) if (bad(map.terrainAt(c, r), c, r)) return false;
  }
  return true;
}

const pieceSet = (map) => new Set(sceneryOf(map).map((p) => `${p.col},${p.row}`));

/**
 * AC3 spoil tips: centre tiles of a free 3 × 3 ground area, ≥ `pathGap` tiles from path and bridge, more than `oreGap`
 * tiles from coal and ore, outside the HQ ring (`hqFree`), no scenery piece on it. Nearest to the HQ first (the first
 * picture), `apart` tiles apart, `limit[map.id] ?? max` per map.
 */
export function tipSpots(map, f) {
  if (!f) return [];
  const pieces = pieceSet(map);
  const cand = [];
  for (let r = 2; r < map.rows - 2; r++) {
    for (let c = 2; c < map.cols - 2; c++) {
      const d = hqDist(map, c, r);
      if (d <= f.hqFree) continue;
      if (!clearAround(map, c - 1, r - 1, 3, 3, 0, (t, cc, rr) => t !== TERRAIN.ground || pieces.has(`${cc},${rr}`) || onLandmark(map, cc, rr))) continue;
      if (!clearAround(map, c, r, 1, 1, f.pathGap, (t) => t === TERRAIN.path || t === TERRAIN.bridge)) continue;
      if (!clearAround(map, c, r, 1, 1, f.oreGap, (t) => t === TERRAIN.coal || t === TERRAIN.ore)) continue;
      cand.push({ col: c, row: r, d: Math.hypot(c - map.hq.col - 0.5, r - map.hq.row - 0.5), h: tileHash(c, r, 81) });
    }
  }
  cand.sort((a, b) => a.d - b.d || a.h - b.h);
  const max = f.limit?.[map.id] ?? f.max;
  const out = [];
  for (const k of cand) {
    if (out.length >= max) break;
    if (out.some((o) => Math.max(Math.abs(o.col - k.col), Math.abs(o.row - k.row)) < f.apart)) continue;
    out.push({ col: k.col, row: k.row });
  }
  return out;
}

/**
 * AC1 fields: rectangles of `size` tiles (sides from the tile hash) on ground only, ≥ `gap` tiles from path, bridge,
 * water and every resource field, ≥ `hqGap` tiles from the HQ, away from the spoil tips and scenery pieces. Fields never
 * touch (`rain` tiles between them), together at most `share` of the ground tiles, `limit[map.id] ?? max` per map.
 * Returns [{ col, row, w, h, tone, across, hedges }] – tone index, furrows across (vertical), hedge sides (0 top, 1 right,
 * 2 bottom, 3 left).
 */
const plotCache = new Map();

export function fieldPlots(map, f, tips = []) {
  if (!f) return [];
  const ck = `${map.id}|${tips.map((t) => `${t.col},${t.row}`).join(';')}`;
  if (plotCache.get(ck)?.f === f) return plotCache.get(ck).out;
  const out = choosePlots(map, f, tips);
  plotCache.set(ck, { f, out });
  return out;
}

function choosePlots(map, f, tips) {
  const pieces = pieceSet(map);
  let ground = 0;
  for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.ground) ground++;
  const nearTip = (c, r) => tips.some((t) => Math.abs(t.col - c) <= f.tipGap && Math.abs(t.row - r) <= f.tipGap);
  const bad = (t) => t === undefined || t === TERRAIN.path || t === TERRAIN.bridge || t === TERRAIN.water || RESOURCE.has(t);
  const fits = (c, r, w, h) => c + w < map.cols && r + h < map.rows
    && clearAround(map, c, r, w, h, 0, (t, cc, rr) => t !== TERRAIN.ground || pieces.has(`${cc},${rr}`) || onLandmark(map, cc, rr)
      || hqDist(map, cc, rr) < f.hqGap || nearTip(cc, rr))
    && clearAround(map, c, r, w, h, f.gap - 1, bad); // distance ≥ gap (Chebyshev): gap − 1 tiles between
  const cand = [];
  for (let r = 1; r < map.rows - 1; r++) {
    for (let c = 1; c < map.cols - 1; c++) {
      let W = f.size.w[0] + Math.floor(tileHash(c, r, 71) * (f.size.w[1] - f.size.w[0] + 1));
      let H = f.size.h[0] + Math.floor(tileHash(c, r, 72) * (f.size.h[1] - f.size.h[0] + 1));
      let [w0, h0] = [f.size.w[0], f.size.h[0]];
      if (tileHash(c, r, 73) < f.tall) { [W, H] = [H, W]; [w0, h0] = [h0, w0]; }
      // the largest field up to the hashed size that fits here (a small field rather than none)
      let best = null;
      for (let w = W; w >= w0; w--) {
        for (let h = H; h >= h0; h--) if ((!best || w * h > best.w * best.h) && fits(c, r, w, h)) best = { w, h };
      }
      if (best) cand.push({ col: c, row: r, ...best, d: Math.floor(hqDist(map, c + best.w / 2, r + best.h / 2) / f.near), k: tileHash(c, r, 74) });
    }
  }
  // near the HQ first (farmland around the town, in the first picture), large fields first within a ring
  cand.sort((a, b) => a.d - b.d || b.w * b.h - a.w * a.h || a.k - b.k);
  const max = f.limit?.[map.id] ?? f.max;
  const out = [];
  let area = 0;
  for (const p of cand) {
    if (out.length >= max) break;
    if (area + p.w * p.h > f.share * ground) continue;
    const g = f.rain;
    if (out.some((o) => p.col < o.col + o.w + g && o.col < p.col + p.w + g && p.row < o.row + o.h + g && o.row < p.row + p.h + g)) continue;
    const across = tileHash(p.col, p.row, 75) < 0.5;
    // hedges on 1–2 sides, never within `hedgeGap` tiles of the path (the enemy band stays free to see)
    const strip = (side) => side === 0 ? [p.col, p.row, p.w, 1] : side === 1 ? [p.col + p.w - 1, p.row, 1, p.h]
      : side === 2 ? [p.col, p.row + p.h - 1, p.w, 1] : [p.col, p.row, 1, p.h];
    const sides = [0, 1, 2, 3].filter((side) => clearAround(map, ...strip(side), f.hedgeGap, (t) => t === TERRAIN.path || t === TERRAIN.bridge));
    // ART AD3: a wide field gets an L (one row, one column, joined at a corner), a narrow one a single hedge
    const pick = (list, salt) => list[Math.floor(tileHash(p.col, p.row, salt) * list.length)];
    const rows = sides.filter((side) => side % 2 === 0);
    const cols = sides.filter((side) => side % 2 === 1);
    const hedges = !sides.length ? [] : p.w >= f.hedge.lMin && rows.length && cols.length ? [pick(rows, 76), pick(cols, 77)] : [pick(sides, 78)];
    out.push({ col: p.col, row: p.row, w: p.w, h: p.h, tone: out.length % f.tones.length, across, hedges });
    area += p.w * p.h;
  }
  return out;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** AC1: fill, furrows (not on clover), then the hedges with light dot and shadow. */
export function drawFields(g, map, T, f, shadow, tips, land = null) {
  for (const p of fieldPlots(map, f, tips)) {
    const x = p.col * T;
    const y = p.row * T;
    const w = p.w * T;
    const h = p.h * T;
    const tone = f.tones[p.tone];
    if (land) { land.crop(x, y, w, h, p.tone, p.across); drawHedges(g, p, x, y, w, h, T, f.hedge, shadow, land); continue; }
    g.fillStyle = tone.color;
    roundRect(g, x, y, w, h, f.radius * T);
    g.fill();
    if (tone.furrows) {
      const m = f.furrow.inset * T;
      const step = f.furrow.gap * T;
      g.strokeStyle = f.furrow.color;
      g.lineWidth = 1;
      g.beginPath();
      if (p.across) for (let fx = x + m; fx <= x + w - m; fx += step) { g.moveTo(fx, y + m); g.lineTo(fx, y + h - m); }
      else for (let fy = y + m; fy <= y + h - m; fy += step) { g.moveTo(x + m, fy); g.lineTo(x + w - m, fy); }
      g.stroke();
    }
    drawHedges(g, p, x, y, w, h, T, f.hedge, shadow);
  }
}

/** AD3: bushes along each hedge side (no gate at the corner of an L), a tree at the open end, shadow first. */
function drawHedges(g, p, x, y, w, h, T, H, shadow, land = null) {
  const L = p.hedges.length === 2;
  const bushes = [];
  const trees = [];
  const bands = [];
  for (const side of p.hedges) {
    const along = side === 0 || side === 2;
    const len = along ? w : h;
    // the corner end of an L: a row meets the column at its right end when the column is the right side (1), a column
    // meets the row at its top end when the row is the top side (0)
    const other = L ? p.hedges.find((o) => o !== side) : -1;
    const cornerAtEnd = L && (along ? other === 1 : other === 2);
    const a0 = L && !cornerAtEnd ? 0 : H.gate * T;
    const a1 = L && cornerAtEnd ? len : len - H.gate * T;
    const sx = side === 1 ? x + w : x;
    const sy = side === 2 ? y + h : y;
    const at = (t, j = 0) => (along ? [x + t, sy + j] : [sx + j, y + t]);
    let i = 0;
    for (let t = a0; t <= a1; i++) {
      const k = tileHash(p.col + i, p.row + side, 79);
      const j = (tileHash(p.col + i, p.row + side, 80) - 0.5) * H.jitter * T; // a hedge, not a string of pearls
      bushes.push([...at(t, j), (H.size[0] + k * (H.size[1] - H.size[0])) * T]);
      t += (H.gap[0] + tileHash(p.col + i, p.row + side, 81) * (H.gap[1] - H.gap[0])) * T;
    }
    const treeAtEnd = L ? !cornerAtEnd : tileHash(p.col, p.row + side, 84) < 0.5;
    trees.push(at(treeAtEnd ? a1 : a0));
    bands.push([...at(a0), ...at(a1)]);
  }
  if (land) { land.hedges(bands, trees); return; }
  const R = H.tree;
  const d = R.size * T;
  // the band under the bushes: one green body, the bushes are its crowns (shadow first, the body after all shadows)
  const band = (color, dx, dy) => {
    g.lineCap = 'round';
    g.lineWidth = H.band * T;
    g.strokeStyle = color;
    g.beginPath();
    for (const [x0, y0, x1, y1] of bands) { g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); }
    g.stroke();
    g.lineCap = 'butt';
  };
  band(shadow, H.shadow[0] * T, H.shadow[1] * T);
  g.fillStyle = shadow;
  for (const [bx, by, s] of bushes) { g.beginPath(); g.arc(bx + H.shadow[0] * T, by + H.shadow[1] * T, s / 2, 0, TAU); g.fill(); }
  for (const [tx, ty] of trees) { g.beginPath(); g.arc(tx + R.shadow[0] * T, ty + R.shadow[1] * T, d / 2, 0, TAU); g.fill(); }
  band(H.color, 0, 0);
  g.fillStyle = H.color;
  for (const [bx, by, s] of bushes) { g.beginPath(); g.arc(bx, by, s / 2, 0, TAU); g.fill(); }
  g.fillStyle = H.light;
  for (const [bx, by, s] of bushes) { g.beginPath(); g.arc(bx - s * 0.2, by - s * 0.2, (H.dot / 2) * T, 0, TAU); g.fill(); }
  for (const [tx, ty] of trees) {
    g.fillStyle = R.crown;
    g.beginPath(); g.arc(tx, ty, d / 2, 0, TAU); g.fill();
    g.fillStyle = R.light;
    g.beginPath(); g.arc(tx - d * 0.2, ty - d * 0.2, (R.dot / 2) * T, 0, TAU); g.fill();
  }
}

/** AC3: the spoil tip – a cone from above, light and shade flank, a ridge, a cast shadow, a rail track, grass tufts. */
export function drawTips(g, map, T, f, shadow, tips, hidden, land = null) {
  tips.forEach(({ col, row }, i) => {
    if (hidden?.has(i)) return;
    const cx = (col + 0.5) * T;
    const cy = (row + 0.5) * T;
    if (land) { land.tip(cx, cy); return; }
    const rx = (f.size / 2) * T;
    const ry = rx * f.oval;
    g.fillStyle = shadow; // the highest thing on the plate: its shadow falls furthest to the bottom right
    g.beginPath(); g.ellipse(cx + f.drop * T, cy + f.drop * T, rx, ry, 0, 0, TAU); g.fill();
    // tufts at the foot, under the cone's rim
    g.fillStyle = f.tuft.color;
    const n = f.tuft.count[0] + Math.floor(tileHash(col, row, 82) * (f.tuft.count[1] - f.tuft.count[0] + 1));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + tileHash(col, row, 83 + k) * 0.4;
      g.beginPath(); g.arc(cx + Math.cos(a) * rx * 1.02, cy + Math.sin(a) * ry * 1.02, (f.tuft.size / 2) * T, 0, TAU); g.fill();
    }
    // the flanks: a cone seen from above – the shade turns with the angle around the peak (light top left, shade
    // bottom right). The ridge is the soft break at the bottom right where both flanks meet (conic gradient; Safari
    // before 16.4 falls back to a soft linear edge through the peak).
    const px = cx + f.peak[0] * T;
    const py = cy + f.peak[1] * T;
    let grad;
    if (g.createConicGradient) {
      grad = g.createConicGradient(Math.PI / 4, px, py); // 0 = towards the bottom right
      grad.addColorStop(0, f.shade);
      grad.addColorStop(0.5, f.light);
      grad.addColorStop(1, f.shade);
    } else {
      const e = f.soft * T;
      grad = g.createLinearGradient(px - e, py - e, px + e, py + e);
      grad.addColorStop(0, f.light);
      grad.addColorStop(1, f.shade);
    }
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill();
    // AD3: the ridge – where both flanks meet, from the peak down to the rim at the bottom right
    g.strokeStyle = f.ridge.color;
    g.lineWidth = f.ridge.w;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, py); g.lineTo(cx + rx * Math.SQRT1_2, cy + ry * Math.SQRT1_2); g.stroke();
    // a rail track from the foot (west) up to the peak: dark bed, two brass lines
    const fx = cx - rx * 0.96;
    const fy = cy + ry * 0.2;
    const ang = Math.atan2(py - fy, px - fx);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    g.lineCap = 'round';
    g.strokeStyle = f.rail.bed;
    g.lineWidth = f.rail.bedW * T;
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(px, py); g.stroke();
    g.lineCap = 'butt';
    g.strokeStyle = f.rail.line;
    g.lineWidth = f.rail.lineW;
    const o = f.rail.bedW * T * 0.3;
    g.beginPath();
    g.moveTo(fx + nx * o, fy + ny * o); g.lineTo(px + nx * o, py + ny * o);
    g.moveTo(fx - nx * o, fy - ny * o); g.lineTo(px - nx * o, py - ny * o);
    g.stroke();
  });
}

/** Key of the tips under a building right now (the terrain cache hides them, like the scenery P3). */
export function tipCover(map, f, buildings, sizeOf) {
  if (!f) return '';
  let key = '';
  tipSpots(map, f).forEach((t, i) => {
    if (buildings.some((b) => {
      const s = sizeOf(b);
      return t.col + 1 >= b.col && t.col - 1 < b.col + s && t.row + 1 >= b.row && t.row - 1 < b.row + s;
    })) key += `${i},`;
  });
  return key;
}

// ART AE „Küste bei Tag“ (Art 14.12.): the coast of chapter II is pasture behind dry-stone walls (AE2) with marram grass
// on the shore (AE3). Same rules as AC: terrain cache, tileHash only, no save change. Values: THEME.biomes.coastDay.

/**
 * AE2: pasture plots – fieldPlots with the pasture values (≥ 3 × 3 ground, no resource, outside 3 tiles around the HQ).
 * A side next to a path, bridge, water or resource tile moves `inset.edge` tiles in (≥ 0.5 tiles from the path's edge),
 * every other side `inset.open`. Returns the plots with their drawn rectangle { x, y, w, h } in tiles.
 */
export function pastureRects(map, f) {
  if (!f) return [];
  const bad = (t) => t === undefined || t === TERRAIN.path || t === TERRAIN.bridge || t === TERRAIN.water || RESOURCE.has(t);
  const strip = (c0, r0, w, h) => !clearAround(map, c0, r0, w, h, 0, bad);
  return fieldPlots(map, f).map((p) => {
    const i = [strip(p.col, p.row - 1, p.w, 1), strip(p.col + p.w, p.row, 1, p.h), strip(p.col, p.row + p.h, p.w, 1), strip(p.col - 1, p.row, 1, p.h)]
      .map((near) => (near ? f.inset.edge : f.inset.open));
    return { ...p, x: p.col + i[3], y: p.row + i[0], w: p.w - i[1] - i[3], h: p.h - i[0] - i[2] };
  });
}

/** AE2: the pasture – fill, grass tufts, an L of dry-stone wall with a gate at one free end and boulders. */
export function drawPastures(g, map, T, f, shadow, fillA = 1) {
  for (const p of pastureRects(map, f)) {
    const [x, y, w, h] = [p.x * T, p.y * T, p.w * T, p.h * T];
    g.fillStyle = f.tones[0].color;
    g.globalAlpha = fillA;
    roundRect(g, x, y, w, h, f.radius * T);
    g.fill();
    // tufts: 3 short strokes, one tuft per `tuft.every` tile², kept a little inside the rim
    const U = f.tuft;
    const n = Math.round((p.w * p.h) / U.every);
    g.strokeStyle = U.color;
    g.globalAlpha = U.alpha;
    g.lineWidth = U.w;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const bx = x + (0.12 + tileHash(p.col + i, p.row, 121) * 0.76) * w;
      const by = y + (0.15 + tileHash(p.col + i, p.row, 122) * 0.75) * h;
      for (const a of [-0.45, 0, 0.45]) { g.moveTo(bx, by); g.lineTo(bx + Math.sin(a) * U.len * T, by - Math.cos(a) * U.len * T); }
    }
    g.stroke();
    g.globalAlpha = 1;
    g.lineCap = 'butt';
    drawWalls(g, p, T, f, shadow);
  }
}

/** Corner ends of the walls: an L meets at one corner; a single wall runs along its whole side. */
function wallRuns(p) {
  const [x0, y0, x1, y1] = [p.x, p.y, p.x + p.w, p.y + p.h];
  const sideLine = (side) => side === 0 ? [[x0, y0], [x1, y0]] : side === 1 ? [[x1, y0], [x1, y1]]
    : side === 2 ? [[x0, y1], [x1, y1]] : [[x0, y0], [x0, y1]];
  if (p.hedges.length < 2) {
    const [a, b] = sideLine(p.hedges[0]);
    return tileHash(p.col, p.row, 123) < 0.5 ? [[a, b]] : [[b, a]];
  }
  const row = p.hedges.find((s) => s % 2 === 0);
  const col = p.hedges.find((s) => s % 2 === 1);
  const corner = [col === 1 ? x1 : x0, row === 0 ? y0 : y1];
  const far = (side) => sideLine(side).find(([px, py]) => px !== corner[0] || py !== corner[1]);
  return [[corner, far(row)], [corner, far(col)]]; // each run starts at the corner
}

function drawWalls(g, p, T, f, shadow) {
  if (!p.hedges.length) return;
  const M = f.wall;
  const runs = wallRuns(p);
  const gateRun = 0; // the first run ends in a gate (the wall stops short of its far end)
  const segs = runs.map(([a, b], i) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len;
    const uy = (b[1] - a[1]) / len;
    const end = i === gateRun ? len - f.gate.len : len;
    return { a, ux, uy, len, end };
  });
  const thick = M.stone[1] * 2;
  // shadow first (Q2), then stones: a 1 px dark lower edge under each light stone, two staggered courses
  g.strokeStyle = shadow;
  g.lineWidth = thick;
  g.lineCap = 'round';
  g.beginPath();
  for (const s of segs) {
    g.moveTo((s.a[0] + M.shadow[0]) * T, (s.a[1] + M.shadow[1]) * T);
    g.lineTo((s.a[0] + s.ux * s.end + M.shadow[0]) * T, (s.a[1] + s.uy * s.end + M.shadow[1]) * T);
  }
  g.stroke();
  g.lineCap = 'butt';
  const stones = [];
  for (const s of segs) {
    const [sw, sh] = s.ux ? M.stone : [M.stone[1], M.stone[0]];
    for (const [k, off] of [[0, -M.stone[1] / 2], [1, M.stone[1] / 2]]) {
      for (let t = k * M.step / 2; t <= s.end - M.stone[0] / 2; t += M.step) {
        const cx = s.a[0] + s.ux * t - s.uy * off;
        const cy = s.a[1] + s.uy * t + s.ux * off;
        stones.push([(cx - sw / 2) * T, (cy - sh / 2) * T, sw * T, sh * T]);
      }
    }
  }
  for (const [color, dy] of [[M.base, 1], [M.light, 0]]) {
    g.fillStyle = color;
    for (const [sx, sy, sw, sh] of stones) { roundRect(g, sx, sy + dy, sw, sh, Math.min(sw, sh) * 0.35); g.fill(); }
  }
  // the gate: two posts across the gap, two rails between them
  const G = f.gate;
  const s = segs[gateRun];
  const p0 = [s.a[0] + s.ux * s.end, s.a[1] + s.uy * s.end];
  const p1 = [s.a[0] + s.ux * s.len, s.a[1] + s.uy * s.len];
  g.strokeStyle = G.rail;
  g.lineWidth = G.railW;
  g.beginPath();
  for (const o of [-G.railGap, G.railGap]) {
    g.moveTo((p0[0] - s.uy * o) * T, (p0[1] + s.ux * o) * T);
    g.lineTo((p1[0] - s.uy * o) * T, (p1[1] + s.ux * o) * T);
  }
  g.stroke();
  g.fillStyle = G.post;
  for (const [px, py] of [p0, p1]) { g.beginPath(); g.arc(px * T, py * T, (G.postD / 2) * T, 0, TAU); g.fill(); }
  // boulders: at the start of the walls (the corner of an L) and at the far end of every wall without the gate
  const B = f.boulder;
  const spots = [segs[0].a, ...segs.filter((_, i) => i !== gateRun).map((q) => [q.a[0] + q.ux * q.len, q.a[1] + q.uy * q.len])];
  for (const [bx, by] of spots) {
    const r = (B.d / 2) * T;
    g.fillStyle = shadow;
    g.beginPath(); g.arc((bx + M.shadow[0]) * T, (by + M.shadow[1]) * T, r, 0, TAU); g.fill();
    g.fillStyle = B.color;
    g.beginPath(); g.arc(bx * T, by * T, r, 0, TAU); g.fill();
    g.strokeStyle = B.light;
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(bx * T, by * T, r - 1, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
  }
}

/**
 * AE3: marram grass on the land side of the beach – along every beach edge whose land tile is plain ground (not path,
 * pier, quay or a scenery piece), one tuft every `step` tiles, `depth` tiles inland. Returns [{ x, y }] in tiles.
 */
export function marramSpots(map, f) {
  if (!f) return [];
  const pieces = pieceSet(map);
  const out = [];
  for (const e of shoreEdges(map).beach) {
    const lc = e.col - e.nx;
    const lr = e.row - e.ny;
    if (map.terrainAt(lc, lr) !== TERRAIN.ground || pieces.has(`${lc},${lr}`) || onLandmark(map, lc, lr)) continue;
    const n = Math.round(1 / f.step);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const d = f.depth[0] + tileHash(lc * 2 + i, lr, 131 + e.nx + 2 * e.ny) * (f.depth[1] - f.depth[0]);
      out.push({ x: e.x0 + (e.x1 - e.x0) * t - e.nx * d, y: e.y0 + (e.y1 - e.y0) * t - e.ny * d });
    }
  }
  return out;
}

export function drawMarram(g, map, T, f) {
  const spots = marramSpots(map, f);
  if (!spots.length) return;
  g.strokeStyle = f.color;
  g.lineWidth = f.w;
  g.lineCap = 'round';
  g.beginPath();
  for (const { x, y } of spots) {
    for (const [dx, lean] of [[-0.04, 0.02], [0, 0.06], [0.04, 0.1]]) { // leaning to the right: wind from the sea
      g.moveTo((x + dx) * T, y * T);
      g.lineTo((x + dx + lean) * T, (y - f.h) * T);
    }
  }
  g.stroke();
  g.lineCap = 'butt';
}
