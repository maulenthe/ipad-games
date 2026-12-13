// ART B5 „Felder sind Gelände“: resource fields as terrain, drawn once into the terrain cache (layer 1, 0 cost per frame).
// B5.1 soft edges instead of squares, B5.2 the wood as a canopy, B5.3 scree, lumps and puddles. Values: THEME.fieldArt.
import { THEME } from './theme.js';
import { tileNoise } from './biomeview.js';

const TAU = Math.PI * 2;
const FIELDS = new Set(['forest', 'ore', 'coal', 'oil', 'copper']);

/** Forest look of a biome: 'leaf' (chapter I), 'pine' (chapter II), null (winter keeps the pines of B3.1). */
export function forestLook(biomeName) {
  if (biomeName === 'winter' || biomeName === 'winterDay') return null;
  if (biomeName === 'day') return THEME.fieldArt.day.forest; // Optik-Probe „helle Platte“
  if (biomeName === 'mountainDay' || biomeName === 'coastDay') return THEME.fieldArt[biomeName].forest; // ART Y: pines by day
  return biomeName === 'coast' || biomeName === 'mountain' ? THEME.fieldArt.forest.coast : THEME.fieldArt.forest.coal;
}

/** Surface colour of a field (B5.2 wood ground, B5.3 scree / coal / oil); fallback = the old flat colour. */
export function fieldSurface(kind, biomeName, fallback) {
  const F = THEME.fieldArt;
  if (kind === 'forest') return forestLook(biomeName)?.ground ?? fallback;
  return partsOf(kind, biomeName)?.ground ?? fallback;
}

/** B5.3 values of a field kind in a biome (the day plate has its own, CONFIG.dayPlate). */
export function partsOf(kind, biomeName) {
  const II = biomeName === 'mountainDay' || biomeName === 'coastDay';
  if (II && THEME.fieldArt[biomeName][kind]) return THEME.fieldArt[biomeName][kind]; // ART Y steps 2–3
  return ((biomeName === 'day' || biomeName === 'winterDay' || II) && THEME.fieldArt.day[kind]) || THEME.fieldArt[kind]; // W1: ore and coal as by day in I
}

/**
 * B5.1: the soft fill of all field tiles. kindAt(col, row) → field kind or null; colourOf(kind) → surface colour.
 * Per tile 3 circles (Ø 0.78–0.92, centre ±0.10) plus an inner rectangle that reaches to every neighbour of the same
 * kind (one closed surface for a wood), and first a seam (Ø + 0.16) in the surface colour @ 0.5. Pure geometry
 * comes from fieldBlobs (tested).
 */
export function drawFieldFills(g, map, T, kindAt, colourOf) {
  const E = THEME.fieldArt.edge;
  const groups = new Map();
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      const kind = kindAt(col, r);
      if (!kind || !FIELDS.has(kind)) continue;
      const colour = colourOf(kind);
      let list = groups.get(colour);
      if (!list) groups.set(colour, (list = []));
      list.push(fieldBlobs(col, r, (c, rr) => kindAt(c, rr) === kind));
    }
  }
  for (const [colour, list] of groups) {
    g.fillStyle = colour;
    g.globalAlpha = E.seamA;
    g.beginPath();
    for (const b of list) for (const [x, y, d] of b.circles) circle(g, x * T, y * T, (d / 2 + E.seam) * T);
    g.fill();
    g.globalAlpha = 1;
    g.beginPath();
    for (const b of list) {
      for (const [x, y, d] of b.circles) circle(g, x * T, y * T, (d / 2) * T);
      const [x0, y0, x1, y1] = b.rect;
      g.rect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    }
    g.fill();
  }
}

function circle(g, x, y, r) {
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, TAU);
}

/** Circles [x, y, dia] and the inner rectangle [x0, y0, x1, y1] of one field tile, in tiles (map space). */
export function fieldBlobs(col, row, same) {
  const E = THEME.fieldArt.edge;
  const circles = [];
  for (let i = 0; i < E.circles; i++) {
    const d = E.dia[0] + tileNoise(col, row, 60 + i) * (E.dia[1] - E.dia[0]);
    const x = col + 0.5 + (tileNoise(col, row, 63 + i) * 2 - 1) * E.jitter;
    const y = row + 0.5 + (tileNoise(col, row, 66 + i) * 2 - 1) * E.jitter;
    circles.push([x, y, d]);
  }
  const [a, b] = E.inner;
  const rect = [
    col + (same(col - 1, row) ? 0 : a), row + (same(col, row - 1) ? 0 : a),
    col + (same(col + 1, row) ? 1 : b), row + (same(col, row + 1) ? 1 : b),
  ];
  return { circles, rect };
}

/**
 * B5.2: tree spots of a forest tile in tiles: an edge tile (a neighbour is no wood) gets trees[0], an inner tile
 * trees[1]–trees[2]; inner crowns may reach `reach` into the next tile. → [{ x, y, s }] (s = Ø or pine size).
 */
export function treeSpots(col, row, look, isWood) {
  const F = THEME.fieldArt.forest;
  const edge = !isWood(col - 1, row) || !isWood(col + 1, row) || !isWood(col, row - 1) || !isWood(col, row + 1);
  const [nEdge, lo, hi] = look.trees;
  const n = edge ? nEdge : lo + Math.floor(tileNoise(col, row, 70) * (hi - lo + 1));
  const spots = SPOTS[Math.min(4, Math.max(2, n))];
  const jit = edge ? 0.04 : F.reach;
  return spots.map(([ox, oy], i) => {
    const s = look.kind === 'leaf'
      ? look.dia[0] + tileNoise(col, row, 71 + i) * (look.dia[1] - look.dia[0])
      : look.size * (0.9 + tileNoise(col, row, 71 + i) * 0.25);
    return {
      x: col + ox + (tileNoise(col, row, 75 + i) * 2 - 1) * jit * 0.6,
      y: row + oy + (tileNoise(col, row, 79 + i) * 2 - 1) * jit * 0.6,
      s,
    };
  });
}

const SPOTS = {
  2: [[0.36, 0.38], [0.64, 0.64]],
  3: [[0.3, 0.32], [0.7, 0.38], [0.48, 0.72]],
  4: [[0.28, 0.28], [0.72, 0.3], [0.3, 0.72], [0.7, 0.7]],
};

/**
 * B5.2: all crowns of the map as one canopy – every shadow first, then the crowns from top to bottom (the lower crown
 * covers the upper one). isWood(col, row) = a forest tile that is drawn.
 */
export function drawCanopy(g, map, T, look, isWood, shadowColour, cleared = null) {
  const F = THEME.fieldArt.forest;
  const trees = [];
  for (let r = 0; r < map.rows; r++) {
    for (let col = 0; col < map.cols; col++) {
      if (cleared?.has(r * map.cols + col)) continue; // B5.2: no crowns under a sawmill or on a worked-out field
      if (isWood(col, r)) for (const t of treeSpots(col, r, look, isWood)) trees.push(t);
    }
  }
  trees.sort((a, b) => a.y - b.y);
  const [sx, sy] = F.shadow;
  g.fillStyle = shadowColour;
  g.beginPath();
  for (const t of trees) crownPath(g, (t.x + sx) * T, (t.y + sy) * T, t.s * T, look.kind);
  g.fill();
  const lo = F.lightOff * T;
  for (const t of trees) {
    const x = t.x * T;
    const y = t.y * T;
    const s = t.s * T;
    g.fillStyle = look.crown;
    g.beginPath(); crownPath(g, x, y, s, look.kind); g.fill();
    g.fillStyle = look.light;
    g.beginPath();
    if (look.kind === 'leaf') circle(g, x + lo, y + lo, (s / 2) * F.lightK);
    else { g.moveTo(x, y - s * 0.6); g.lineTo(x, y + s * 0.4); g.lineTo(x - s * 0.5, y + s * 0.4); g.closePath(); }
    g.fill();
  }
}

function crownPath(g, x, y, s, kind) {
  if (kind === 'leaf') { circle(g, x, y, s / 2); return; }
  g.moveTo(x, y - s * 0.6); g.lineTo(x + s * 0.5, y + s * 0.4); g.lineTo(x - s * 0.5, y + s * 0.4); g.closePath();
}

/**
 * B5.3: ore and copper as scree, coal as glossy lumps, oil as two puddles – at most 5 parts per tile, all darker than
 * L* 45 except the small fleck and gloss. Part list from groundParts (tested); winter adds a snow rim on the stones.
 */
export function drawGroundParts(g, kind, col, row, T, winter, biomeName = null) {
  const P = partsOf(kind, biomeName);
  if (!P) return;
  for (const p of groundParts(kind, col, row)) {
    const x = p.x * T;
    const y = p.y * T;
    const r = (p.d / 2) * T;
    if (kind === 'oil') {
      const [w, h] = P.size;
      g.fillStyle = P.pool;
      g.beginPath(); g.ellipse(x, y, (w / 2) * T, (h / 2) * T, p.rot, 0, TAU); g.fill();
      g.save();
      g.globalAlpha = P.glossA;
      g.strokeStyle = P.gloss;
      g.lineWidth = 1;
      g.beginPath(); g.ellipse(x, y, (w / 2) * T * 0.7, (h / 2) * T * 0.55, p.rot, Math.PI * 1.15, Math.PI * 1.6); g.stroke();
      g.restore();
      continue;
    }
    g.fillStyle = kind === 'coal' ? P.lump : P.stone;
    g.beginPath();
    p.pts.forEach(([a, k], i) => {
      const px = x + Math.cos(a) * r * k;
      const py = y + Math.sin(a) * r * k;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    });
    g.closePath();
    g.fill();
    if (kind === 'coal') {
      g.save();
      g.globalAlpha = P.glossA;
      g.fillStyle = P.gloss;
      g.beginPath(); circle(g, x - r * 0.35, y - r * 0.35, P.glossPx / 2 + 0.25); g.fill();
      g.restore();
    } else {
      g.strokeStyle = P.rim; // edge light top left, 1 px
      g.lineWidth = 1;
      g.beginPath(); g.arc(x, y, r * 0.85, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
      if (p.fleck) {
        g.fillStyle = P.fleck;
        g.beginPath(); circle(g, x + r * 0.15, y - r * 0.05, (P.fleckDia / 2) * T); g.fill();
      }
    }
    if (winter) {
      g.save();
      g.globalAlpha = THEME.winterArt.oreRim;
      g.strokeStyle = THEME.winterArt.snow;
      g.lineWidth = 1;
      g.beginPath(); g.arc(x, y, r, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.restore();
    }
  }
}

/** Parts of one field tile: [{ x, y, d, rot, pts [[angle, k]], fleck }] in tiles (map space). */
export function groundParts(kind, col, row) {
  const P = THEME.fieldArt[kind];
  if (!P) return [];
  const n = kind === 'oil' ? P.n : P.n[0] + Math.floor(tileNoise(col, row, 90) * (P.n[1] - P.n[0] + 1));
  const spots = kind === 'oil' ? [[0.34, 0.36], [0.64, 0.68]] : PART_SPOTS.slice(0, n);
  return spots.map(([ox, oy], i) => {
    const d = P.dia ? P.dia[0] + tileNoise(col, row, 91 + i) * (P.dia[1] - P.dia[0]) : 0;
    const corners = kind === 'coal' ? 6 : 5;
    const pts = [];
    for (let k = 0; k < corners; k++) {
      pts.push([(k / corners) * TAU + tileNoise(col, row, 100 + i * 7 + k) * 0.5, 0.75 + tileNoise(col, row, 140 + i * 7 + k) * 0.35]);
    }
    return {
      x: col + ox + (tileNoise(col, row, 96 + i) - 0.5) * 0.1,
      y: row + oy + (tileNoise(col, row, 180 + i) - 0.5) * 0.1,
      d, rot: (tileNoise(col, row, 186 + i) - 0.5) * 0.6, pts,
      fleck: !!P.flecks && i < P.flecks,
    };
  });
}

const PART_SPOTS = [[0.3, 0.3], [0.68, 0.28], [0.5, 0.52], [0.28, 0.72], [0.7, 0.72]];

/**
 * ART B5.2 (POLISH 5): tiles of the wood without trees. `cut` = forest tiles under a sawmill (its free corners get
 * one stump each), `bare` = tiles of a worked-out forest field (reserve 0, map 8 and Endlos: stumps only). Both are
 * Sets of tile indices (row · cols + col). fieldTiles(i) → Set of the tiles of field i; fieldKind(i) → its kind.
 */
export function clearingOf(buildings, cols, isForest, reserves, fieldTiles, fieldKind) {
  const cut = new Set();
  const bare = new Set();
  for (const b of buildings) {
    if (b.type === 'sawmill' && isForest(b.col, b.row)) cut.add(b.row * cols + b.col);
  }
  if (reserves) {
    reserves.forEach((left, i) => {
      if (left == null || left > 0 || fieldKind(i) !== 'forest') return;
      for (const j of fieldTiles(i)) bare.add(j);
    });
  }
  return { cut, bare };
}

/** Number that changes when the clearings change (sawmill built or sold, a forest field empties or regrows). */
export function clearingKey(buildings, reserves) {
  let key = 0;
  for (const b of buildings) if (b.type === 'sawmill') key = (key * 31 + b.row * 997 + b.col + 1) % 2147483647;
  if (reserves) for (let i = 0; i < reserves.length; i++) if (reserves[i] != null && reserves[i] <= 0) key = (key * 17 + i + 7) % 2147483647;
  return key;
}

/** Stump spots of a tile in tiles: the 4 free corners under a sawmill (cut), else the tree spots (bare). */
export function stumpSpots(col, row, cutTile, look, isWood) {
  const S = THEME.fieldArt.stump;
  if (cutTile) return S.corners.map(([ox, oy]) => ({ x: col + ox, y: row + oy }));
  if (!look) return [[0.32, 0.4], [0.68, 0.66]].map(([ox, oy]) => ({ x: col + ox, y: row + oy }));
  return treeSpots(col, row, look, isWood).map((t) => ({ x: t.x, y: t.y + (look.kind === 'leaf' ? 0 : t.s * 0.2) }));
}

/** B5.2: stumps (Ø 0.10, THEME.fieldArt.stump) with a small shadow and a light cut face, one path per colour. */
export function drawStumps(g, spots, T) {
  const S = THEME.fieldArt.stump;
  const r = (S.dia / 2) * T;
  for (const [colour, dx, dy, k] of [[S.shadow, S.shadowOff, S.shadowOff, 1], [S.color, 0, 0, 1], [S.face, -r * 0.2 / T, -r * 0.2 / T, 0.5]]) {
    g.fillStyle = colour;
    g.beginPath();
    for (const p of spots) circle(g, (p.x + dx) * T, (p.y + dy) * T, r * k);
    g.fill();
  }
}
