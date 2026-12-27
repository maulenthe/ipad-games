// The map as a hand-drawn field map (look „Die Feldkarte“, Gesellschafter 28.12.): paper sheet, watercolour washes that run
// a little over their ink lines, signs from src/signs.js – laid out by the game on every map to the tile. Everything here
// goes into the terrain or board bitmap once; what moves (trees, glints) is returned by end() and drawn by landlive.js.
// Every wobble comes from tileHash, never from chance: the same map is the same drawing. No pictures yet: landOf is null
// and the flat drawing of terrainview.js stays.
import { LAND } from './land-theme.js';
import { TERRAIN } from './sim/map.js';
import { tileHash, pineCrowns } from './mountainview.js';
import { treeSpots } from './fieldart.js';
import { inSaltGarden } from './saltview.js';
import { drawSeaDepth } from './seaview.js';
import { edgeSpots } from './terrainview.js';
import { tint } from './theme.js';
import { picture, sign, drawSign, mipFor, setSignScale } from './signs.js';

/** Numbers per tree in the live list: foot x, foot y, size, sign (index into live.signs), phase. */
export const CROWN = 5;
const TAU = Math.PI * 2;
export const PICTURES = ['map-sheet', 'map-wash', 'map-blobs', 'map-land', 'map-signs'];

/** Smooth noise −1 … 1 along t (tiles), a row of its own per seed. */
export function wobble(seed, t) {
  const i = Math.floor(t);
  const f = t - i;
  const k = f * f * (3 - 2 * f);
  return (tileHash(i, seed, 401) * (1 - k) + tileHash(i + 1, seed, 401) * k) * 2 - 1;
}

/** The painted window of a scenery piece, or null (then the drawn house keeps its own). */
export function windowSpot(p) {
  return LAND.windows[p.kind] ?? null;
}

const kits = new Map();
const EDGE = 0.8; // paper beyond the map (THEME.board.edge.width)

/** The kit of a map look, or null: no look, no browser, or its pictures still load. */
export function landOf(lookName) {
  const look = LAND.looks[lookName];
  if (!look || typeof Image === 'undefined') return null;
  if (kits.has(lookName)) return kits.get(lookName);
  let all = true;
  for (const n of PICTURES) if (!picture(n)) all = false;
  if (!all) return null;
  const img = picture('map-sheet');
  const sheet = document.createElement('canvas');
  sheet.width = img.width;
  sheet.height = img.height;
  const g = sheet.getContext('2d');
  if (!g) return null;
  g.drawImage(img, 0, 0);
  if (look.white) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = look.white;
    g.fillStyle = LAND.white;
    g.fillRect(0, 0, sheet.width, sheet.height);
    g.globalAlpha = 1;
  }
  if (look.paper) {
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = look.paper;
    g.fillRect(0, 0, sheet.width, sheet.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0);
  }
  let table = null;
  const kit = { look, begin: (c, map, T, scale) => painter(look, sheet, c, map, T, scale), frame: (c, W, H, e, T) => frame(look, sheet, c, W, H, T),
    wood: (c, T) => (table ??= washPattern(c, 11 * T)) };
  kits.set(lookName, kit);
  return kit;
}

function washPattern(g, size) {
  const img = picture('map-wash');
  const p = g.createPattern(img, 'repeat');
  p.setTransform(new DOMMatrix([size / img.width, 0, 0, size / img.width, 0, 0]));
  return p;
}

/** The sheet as fill, spread over the map and its paper edge. */
function sheetPattern(g, sheet, W, H, T) {
  const e = (EDGE + 0.04) * T;
  const p = g.createPattern(sheet, 'no-repeat');
  p.setTransform(new DOMMatrix([(W + 2 * e) / sheet.width, 0, 0, (H + 2 * e) / sheet.height, -e, -e]));
  return p;
}

/** The free paper edge with the drawn map frame: a thin line, a scale band with every other tile filled, a thin line. */
function frame(look, sheet, g, W, H, T) {
  const B = LAND.border;
  const e = EDGE * T;
  g.fillStyle = sheetPattern(g, sheet, W, H, T);
  g.fillRect(-e, -e, W + 2 * e, H + 2 * e);
  g.strokeStyle = look.ink;
  g.fillStyle = look.ink;
  const a = B.gap * T;
  const b = a + B.band * T;
  g.lineWidth = 1.6;
  g.strokeRect(-1, -1, W + 2, H + 2);
  g.lineWidth = 1;
  g.strokeRect(-a, -a, W + 2 * a, H + 2 * a);
  g.strokeRect(-b, -b, W + 2 * b, H + 2 * b);
  g.globalAlpha = 0.8;
  for (let x = 0; x < W; x += 2 * T) { g.fillRect(x, -b, T, b - a); g.fillRect(x, H + a, T, b - a); }
  for (let y = 0; y < H; y += 2 * T) { g.fillRect(-b, y, b - a, T); g.fillRect(W + a, y, b - a, T); }
  g.globalAlpha = 1;
}

/** Draws one map on g (world px, `scale` canvas px per world px). */
function painter(look, sheet, g, map, T, scale) {
  const W = map.cols * T;
  const H = map.rows * T;
  const trees = []; // [foot x, foot y, size, sign index]
  const signs = []; // signs of the trees
  const glints = [];
  const used = []; // rects in tiles the compass rose keeps clear of
  const washTex = washPattern(g, LAND.washTiles * T);
  const ground = sheetPattern(g, sheet, W, H, T);
  setSignScale(scale);

  const tilesOf = (kind, fn) => {
    for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === kind) fn(c, r);
  };
  const put = (name, colour, x, y, s) => drawSign(g, name, colour, x, y, s);
  const tree = (name, x, y, s, colour = look.tree) => {
    const sg = sign(name, colour);
    let i = signs.indexOf(sg);
    if (i < 0) i = signs.push(sg) - 1;
    trees.push([x, y, s, i]);
  };
  /** One of the four drawn paint patches in a colour, `s` px wide, multiplied onto the paper. */
  const blob = (x, y, s, colour, a, h) => {
    const img = blobIn(colour);
    const c = img.width / 2;
    const i = Math.floor(h * 4) % 4;
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = a;
    g.translate(x, y);
    g.rotate((Math.floor(h * 97) % 4) * (Math.PI / 2));
    g.drawImage(img, (i % 2) * c, (i >> 1) * c, c, c, -s / 2, -s / 2, s, s);
    g.restore();
  };
  /** A wash in a drawn shape: flat colour, grain of the pigment, a darker line where it dried at its edge. */
  const wash = (path, colour, a = 0.85) => {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = a;
    g.fillStyle = colour;
    g.fill(path);
    g.clip(path);
    g.globalAlpha = a * 0.7;
    g.strokeStyle = colour;
    g.lineWidth = 0.12 * T;
    g.stroke(path);
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.8;
    g.fillStyle = washTex;
    g.fill(path);
    g.restore();
  };
  /** Rectangle with hand-drawn sides (world px). */
  const handRect = (x, y, w, h, seed, amp = 0.05) => {
    const p = new Path2D();
    const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    corners.forEach(([ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % 4];
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(2, Math.round(len / (0.5 * T)));
      for (let k = 0; k < n; k++) {
        const o = wobble(seed + i * 7, k * 0.9) * amp * T;
        const px = ax + ((bx - ax) * k) / n + ((ay - by) / len) * o;
        const py = ay + ((by - ay) * k) / n + ((bx - ax) / len) * o;
        if (!i && !k) p.moveTo(px, py); else p.lineTo(px, py);
      }
    });
    p.closePath();
    return p;
  };
  /** An ink line from a to b with a calm hand. */
  const inkLine = (p, x0, y0, x1, y1, seed, amp = 0.02) => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(1, Math.round(len / (0.6 * T)));
    p.moveTo(x0, y0);
    for (let k = 1; k <= n; k++) {
      const o = wobble(seed, k * 0.8) * amp * T;
      p.lineTo(x0 + ((x1 - x0) * k) / n - ((y1 - y0) / len) * o, y0 + ((y1 - y0) * k) / n + ((x1 - x0) / len) * o);
    }
  };
  /** The enemy way: every line of the map with round bends, `off` tiles beside its middle, with a slight tremble. */
  const wayPath = (off = 0) => {
    const V = LAND.way;
    const p = new Path2D();
    map.lines.forEach((pts, li) => {
      const at = []; // dense points of the line with cut corners
      pts.forEach(([x, y], i) => {
        const prev = pts[i - 1];
        const next = pts[i + 1];
        if (!prev || !next) { at.push([x, y]); return; }
        const la = Math.hypot(x - prev[0], y - prev[1]);
        const lb = Math.hypot(next[0] - x, next[1] - y);
        const ka = Math.min(V.bend, la / 2) / la;
        const kb = Math.min(V.bend, lb / 2) / lb;
        const a = [x + (prev[0] - x) * ka, y + (prev[1] - y) * ka];
        const b = [x + (next[0] - x) * kb, y + (next[1] - y) * kb];
        for (let k = 0; k <= 5; k++) {
          const t = k / 5;
          at.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * x + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * y + t * t * b[1]]);
        }
      });
      let run = 0;
      let first = true;
      for (let i = 0; i < at.length; i++) {
        const a = at[i];
        const b = at[i + 1] ?? a;
        const q = at[i - 1] ?? a;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n = Math.max(1, Math.round(len / V.step));
        const dl = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1;
        const nx = -(b[1] - q[1]) / dl;
        const ny = (b[0] - q[0]) / dl;
        for (let k = 0; k < n; k++) {
          const t = k / n;
          const o = off + wobble(li * 13 + (off > 0 ? 3 : off < 0 ? 5 : 0), run + len * t) * V.wobble;
          const px = (a[0] + (b[0] - a[0]) * t + nx * o) * T;
          const py = (a[1] + (b[1] - a[1]) * t + ny * o) * T;
          if (first) p.moveTo(px, py); else p.lineTo(px, py);
          first = false;
        }
        run += len;
      }
    });
    return p;
  };

  return {
    look,
    ground,
    /** Loose washes of meadow and dry grass on the bare paper. */
    blotches() {
      for (let r = 0; r < map.rows; r++) {
        for (let c = 0; c < map.cols; c++) {
          const h = tileHash(c, r, 301);
          if (h >= look.blots) continue;
          const k = h / look.blots;
          blob((c + 0.5) * T, (r + 0.5) * T, (4 + tileHash(c, r, 302) * 5) * T, look.blot[Math.floor(k * look.blot.length)], look.blotA, tileHash(c, r, 303));
        }
      }
    },
    /** The patch of colour under every resource field. */
    earth(kindAt) {
      for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) {
        const colour = look.patch[kindAt(c, r)];
        if (colour) blob((c + 0.5) * T, (r + 0.5) * T, 1.7 * T, colour, look.patchA, tileHash(c, r, 304));
      }
    },
    field(kind, colour) { return look.patch[kind] ? tint(look.patch[kind], look.fieldA) : colour; },
    crop(x, y, w, h, i, across) {
      const F = LAND.furrow;
      used.push([x / T, y / T, w / T, h / T]);
      const seed = Math.round(x / T) * 31 + Math.round(y / T);
      wash(handRect(x + 0.07 * T, y + 0.06 * T, w, h, seed), look.crops[i % look.crops.length]);
      const p = new Path2D();
      const span = across ? w : h;
      for (let d = 0.2 * T, k = 0; d < span - 0.1 * T; d += F.gap * T, k++) {
        const a = (0.06 + tileHash(k, seed, 305) * 0.22) * T;
        const b = (across ? h : w) - (0.06 + tileHash(k, seed, 306) * 0.22) * T;
        if (across) inkLine(p, x + d, y + a, x + d, y + b, seed + k); else inkLine(p, x + a, y + d, x + b, y + d, seed + k);
      }
      g.strokeStyle = look.ink;
      g.lineWidth = F.w;
      g.lineCap = 'round';
      g.globalAlpha = F.a;
      g.stroke(p);
      g.globalAlpha = 1;
      g.lineCap = 'butt';
    },
    /** bands: [x0, y0, x1, y1] of each hedge (world px) as a row of small scallops, trees: [x, y] at their open ends. */
    hedges(bands, ends) {
      const R = 0.075 * T;
      bands.forEach(([x0, y0, x1, y1], bi) => {
        const len = Math.hypot(x1 - x0, y1 - y0);
        const n = Math.max(1, Math.round(len / (R * 1.7)));
        g.fillStyle = look.hedge;
        g.strokeStyle = look.ink;
        g.lineWidth = 1;
        for (let k = 0; k <= n; k++) {
          const r = R * (0.85 + tileHash(k, bi, 307) * 0.4);
          g.beginPath();
          g.arc(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, r, 0, TAU);
          g.fill(); g.stroke();
        }
      });
      const s = LAND.hedgeTree * T;
      for (const [x, y] of ends) tree('tree', x, y + s * 0.3, s);
    },
    tip(x, y) {
      used.push([x / T - 1, y / T - 1, 2, 2]);
      put('heap', look.piece.heap, x, y, LAND.tip * T);
    },
    /** Blue wash over all water, darkest where it dried at the shore, short strokes for the waves. */
    water() {
      const area = new Path2D();
      const strokes = new Path2D();
      let any = false;
      tilesOf(TERRAIN.water, (c, r) => {
        any = true;
        const garden = inSaltGarden(map, c + 0.5, r + 0.5);
        if (!garden) area.rect(c * T, r * T, T, T);
        const h = tileHash(c, r, 311);
        const G = LAND.water;
        if (garden) return;
        if (h < G.share) glints.push((c + 0.2 + tileHash(c, r, 312) * 0.6) * T, (r + 0.2 + tileHash(c, r, 313) * 0.6) * T, (G.len[0] + tileHash(c, r, 314) * (G.len[1] - G.len[0])) * T, (h / G.share) * TAU);
        if (tileHash(c, r, 315) < 0.42) {
          const x = (c + 0.15 + tileHash(c, r, 316) * 0.4) * T;
          const y = (r + 0.15 + tileHash(c, r, 317) * 0.7) * T;
          inkLine(strokes, x, y, x + (0.16 + tileHash(c, r, 318) * 0.22) * T, y, c + r, 0.03);
        }
      });
      if (!any) return;
      g.save();
      g.clip(area);
      g.fillStyle = ground;
      g.fillRect(0, 0, W, H);
      g.restore();
      g.save();
      g.globalCompositeOperation = 'multiply';
      drawSeaDepth(g, map, T, look.sea, area);
      g.clip(area);
      g.globalCompositeOperation = 'soft-light';
      g.fillStyle = washTex;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = look.ink;
      g.globalAlpha = 0.5;
      g.lineWidth = 1;
      g.stroke(strokes);
      g.restore();
    },
    heap(kind, c, r) {
      if (kind === 'forest' || !look.patch[kind]) return false;
      const s = LAND.heapSize * (0.88 + tileHash(c, r, 321) * 0.2) * T;
      put(kind, look.heap[kind] ?? '', (c + 0.5 + (tileHash(c, r, 322) - 0.5) * 0.14) * T, (r + 0.5 + (tileHash(c, r, 323) - 0.5) * 0.14) * T, s);
      return true;
    },
    wood(col, r, wood, isWood) {
      treeSpots(col, r, { ...wood, trees: look.wood }, isWood).forEach((t, i) => {
        const j = (k) => (tileHash(col * 5 + i, r * 3, k) - 0.5) * 0.22;
        const name = look.trees[Math.floor(tileHash(col * 3 + i, r, 331) * look.trees.length)];
        const s = t.s * look.treeK * (0.85 + tileHash(col, r * 3 + i, 332) * 0.3) * T;
        tree(name, (t.x + j(333)) * T, (t.y + j(334)) * T + s * 0.36, s);
      });
    },
    canopy(wood, isWood, cleared) {
      tilesOf(TERRAIN.forest, (c, r) => { if (isWood(c, r) && !cleared?.has(r * map.cols + c)) this.wood(c, r, wood, isWood); });
    },
    /** Draws a scenery piece as sign; false when this kind keeps its drawing. ask = only answer. */
    piece(p, ask = false) {
      if (p.kind === 'latsche') {
        if (!ask) for (const [x, y, rad] of pineCrowns(p.col * T, p.row * T, T, p)) tree('pine', x, y + rad, rad * 3.2);
        return true;
      }
      const P = LAND.pieces[p.kind];
      if (!P) return false;
      if (!ask) { used.push([p.col, p.row, 1, 1]); put(P[0], look.piece[P[0]] ?? look.piece.wall, (p.col + 0.5) * T, (p.row + 0.5) * T, P[1] * T); }
      return true;
    },
    /** A landmark as one big sign in the middle of its block (tiles). */
    landmark(name, m) {
      const w = m.w ?? 1;
      const h = m.h ?? 1;
      const s = LAND.marks[name] * Math.max(w, h) * T;
      used.push([m.col, m.row, w, h]);
      put(name, look.mark[name], (m.col + w / 2) * T, (m.row + h / 2) * T, s);
    },
    /** The enemy way, the strongest sign on the sheet: a spilled wash, two trembling ink lines, sepia between them, ruts. */
    way() {
      const V = LAND.way;
      const mid = wayPath();
      const draw = (path, w, style, a = 1, mode = 'source-over') => {
        g.globalCompositeOperation = mode;
        g.globalAlpha = a;
        g.strokeStyle = style;
        g.lineWidth = w * T;
        g.stroke(path);
      };
      g.save();
      g.lineJoin = 'round';
      g.lineCap = 'butt';
      g.save(); g.translate(0.05 * T, 0.06 * T); draw(mid, V.w + 0.26, look.spill, 0.28, 'multiply'); g.restore();
      draw(mid, V.w + 2 * V.ink, look.ink);
      draw(mid, V.w, look.roadPaper);
      draw(mid, V.w, look.road, 0.9, 'multiply');
      draw(mid, V.w, washTex, 0.9, 'soft-light');
      draw(mid, V.w * 0.45, look.road, 0.35, 'multiply');
      g.setLineDash([0.5 * T, 0.35 * T, 1.1 * T, 0.6 * T, 0.2 * T, 0.9 * T]);
      draw(wayPath(V.rut), 0.024, look.ink, 0.45);
      g.lineDashOffset = 1.3 * T;
      draw(wayPath(-V.rut), 0.024, look.ink, 0.45);
      g.setLineDash([]);
      // short strokes beside the way, like posts on an old road map
      const posts = new Path2D();
      for (const p of edgeSpots(map, V.w / 2 + 0.1, [1.1, 2.1], 1.2, 0.1)) {
        posts.moveTo(p.x * T, p.y * T);
        posts.lineTo((p.x + p.nx * 0.09) * T, (p.y + p.ny * 0.09) * T);
      }
      draw(posts, 0.035, look.ink, 0.75);
      g.restore();
    },
    /** Compass rose on the largest free spot; paper grain over everything; returns what landlive.js draws. */
    end() {
      const spot = roseSpot(map, used, trees, T);
      const R = LAND.rose;
      if (spot) {
        g.globalCompositeOperation = 'multiply';
        g.globalAlpha = R.alpha;
        put('rose', '', spot[0] * T, spot[1] * T, R.size * T);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
      g.save();
      g.globalCompositeOperation = 'soft-light';
      g.globalAlpha = LAND.grain;
      g.fillStyle = washTex;
      g.fillRect(0, 0, W, H);
      g.restore();
      trees.sort((a, b) => a[1] - b[1]);
      const list = new Float32Array(trees.length * CROWN);
      trees.forEach(([x, y, s, i], k) => list.set([x, y, s, i, tileHash(Math.round(x), Math.round(y), 341) * TAU], k * CROWN));
      return { trees: list, signs, glints: new Float32Array(glints) };
    },
  };
}

const blobTints = new Map();
function blobIn(colour) {
  let c = blobTints.get(colour);
  if (c) return c;
  const img = picture('map-blobs');
  c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  blobTints.set(colour, c);
  return c;
}

/** Middle of the free spot for the compass rose (tiles), or null: plain ground, no field, piece or tree near it. */
export function roseSpot(map, used, trees, T) {
  const R = LAND.rose.size / 2;
  let best = null;
  for (let r = Math.ceil(R); r <= map.rows - R; r++) {
    for (let c = Math.ceil(R); c <= map.cols - R; c++) {
      let ok = true;
      for (let y = r - Math.ceil(R); y < r + R && ok; y++) for (let x = c - Math.ceil(R); x < c + R && ok; x++) if (map.terrainAt(x, y) !== TERRAIN.ground) ok = false;
      if (!ok || used.some(([x, y, w, h]) => x < c + R && x + w > c - R && y < r + R && y + h > r - R)) continue;
      if (trees.some((t) => Math.abs(t[0] / T - c) < R && Math.abs(t[1] / T - r) < R)) continue;
      const d = map.hq ? Math.hypot(c - map.hq.col, r - map.hq.row) : 0;
      if (d < 6) continue; // the first build ground stays clear
      if (!best || r + d * 0.2 < best[2]) best = [c, r, r + d * 0.2]; // high on the sheet, not far from the middle
    }
  }
  return best && [best[0], best[1]];
}

export { mipFor };
