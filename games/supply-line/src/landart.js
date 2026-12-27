// The painted landscape (Gesellschafter 27.12.): textures and sprites from assets/land-*.webp, laid out by the game on
// every map to the tile. Everything here goes into the terrain or board bitmap once; what moves (crowns, hedges,
// glints) is returned as a list by end() and drawn by landlive.js. No picture yet (or no browser): landOf returns null
// and the flat drawing of terrainview.js stays.
import { LAND } from './land-theme.js';
import { TERRAIN } from './sim/map.js';
import { tileHash, pineCrowns } from './mountainview.js';
import { treeSpots } from './fieldart.js';
import { inSaltGarden } from './saltview.js';
import { tint } from './theme.js';

export const CELL = 192;
export const HEDGE = { y: 4 * CELL, w: 4 * CELL, h: 96 };
/** Numbers per crown in the live list: foot x, foot y, size, cell (−1 = hedge), phase, length, upright (hedges). */
export const CROWN = 7;
const TAU = Math.PI * 2;
const pictures = new Map(); // name -> image, or null while loading
let sprites = null; // { mips: [canvas 1, 1/2, 1/4], shadow } once the atlas is in

function picture(name) {
  if (!pictures.has(name)) {
    pictures.set(name, null);
    const img = new Image();
    img.onload = () => pictures.set(name, img);
    img.src = new URL(`../assets/${name}.webp`, import.meta.url).href;
  }
  return pictures.get(name);
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** The atlas in three sizes (sharp and calm at every zoom) and its soft outline as shadow. */
function buildSprites(img) {
  const mips = [];
  let src = img;
  for (let i = 0; i < 3; i++) {
    const c = canvasOf(img.width >> i, img.height >> i);
    const g = c.getContext('2d');
    if (!g) return null;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, c.width, c.height);
    mips.push(c);
    src = c;
  }
  const shadow = canvasOf(img.width >> 3, img.height >> 3); // small: scaled up it is soft
  const g = shadow.getContext('2d');
  if (!g) return null;
  g.drawImage(src, 0, 0, shadow.width, shadow.height);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = LAND.shadow.color;
  g.fillRect(0, 0, shadow.width, shadow.height);
  return { mips, shadow };
}

/** The mip whose cell has at least `px` pixels (0 = full size). */
export function mipFor(px) {
  return px > CELL / 2 ? 0 : px > CELL / 4 ? 1 : 2;
}

/** The painted window of a scenery piece, or null (then the drawn house keeps its own). */
export function windowSpot(p) {
  return LAND.windows[p.kind] ?? null;
}

const kits = new Map();

/** The painted kit of a map look, or null: no look, no browser, or its pictures still load. */
export function landOf(lookName) {
  const look = LAND.looks[lookName];
  if (!look || typeof Image === 'undefined') return null;
  if (kits.has(lookName)) return kits.get(lookName);
  let all = true;
  for (const n of [look.texture, 'land-road', 'land-crop', 'land-water', 'land-wood', 'land-corner', 'land-sprites']) if (!picture(n)) all = false;
  if (!all) return null;
  sprites ??= buildSprites(picture('land-sprites'));
  if (!sprites) return null;
  const kit = { look, sprites, begin: (g, map, T, scale) => painter(look, g, map, T, scale), frame, table: null };
  kit.wood = (g, T) => (kit.table ??= pattern(g, 'land-wood', 9 * T)); // the table under the board
  kits.set(lookName, kit);
  return kit;
}

/** A texture as fill style, `size` world px per repeat, optionally shifted and turned a quarter. */
function pattern(g, name, size, x = 0, y = 0, turn = false) {
  const img = picture(name);
  const p = g.createPattern(img, 'repeat');
  const k = size / img.width;
  p.setTransform(turn ? new DOMMatrix([0, k, k, 0, x, y]) : new DOMMatrix([k, 0, 0, k, x, y]));
  return p;
}

/** The wooden frame with its brass corners on the board layer (world px, map corner at 0, 0). */
function frame(g, W, H, e, T) {
  const F = LAND.frame;
  const wood = (turn) => pattern(g, 'land-wood', 5 * T, 0, 0, turn);
  g.fillStyle = wood(false);
  g.fillRect(-e, -e, W + 2 * e, H + 2 * e);
  g.fillStyle = wood(true);
  for (const x of [-e, W]) g.fillRect(x, 0, e, H);
  // light on the outer top and left edge, shade towards the map: the frame stands higher than the land
  const bar = (x, y, w, h, across) => {
    const s = across ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
    s.addColorStop(0, F.light);
    s.addColorStop(0.18, F.gleam);
    s.addColorStop(0.75, F.soft);
    s.addColorStop(1, F.shade);
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
  };
  bar(-e, -e, W + 2 * e, e, true);
  bar(-e, H, W + 2 * e, e, true);
  bar(-e, 0, e, H, false);
  bar(W, 0, e, H, false);
  const s = F.corner * T;
  const o = e * 1.12;
  for (const [cx, cy, sx, sy] of [[-o, -o, 1, 1], [W + o, -o, -1, 1], [-o, H + o, 1, -1], [W + o, H + o, -1, -1]]) {
    g.save();
    g.translate(cx, cy);
    g.scale(sx, sy);
    g.drawImage(picture('land-corner'), 0, 0, s, s);
    g.restore();
  }
}

/** Draws one map's painted parts on g (world px, `scale` canvas px per world px). */
function painter(look, g, map, T, scale) {
  const W = map.cols * T;
  const H = map.rows * T;
  const crowns = []; // [foot x, foot y, size, cell, length, upright]
  const glints = [];
  const S = LAND.shadow;

  const cellAt = (img, cell, x, y, s) => {
    const c = img.width / 4;
    g.drawImage(img, (cell % 4) * c, Math.floor(cell / 4) * c, c, c, x - s / 2, y - s / 2, s, s);
  };
  const shadow = (cell, x, y, s) => {
    g.globalAlpha = S.alpha / 2;
    cellAt(sprites.shadow, cell, x + S.near * s, y + S.near * s, s);
    cellAt(sprites.shadow, cell, x + S.far * s, y + S.far * s, s);
    g.globalAlpha = 1;
  };
  const sprite = (cell, x, y, s) => { shadow(cell, x, y, s); cellAt(sprites.mips[mipFor(s * scale)], cell, x, y, s); };
  const crown = (cell, x, y, s) => { crowns.push([x, y + s * 0.42, s, cell, 0, 0]); };
  const tilesOf = (kind, fn) => {
    for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === kind) fn(c, r);
  };
  const soft = (x, y, R, colour) => {
    const s = g.createRadialGradient(x, y, 0, x, y, R);
    s.addColorStop(0, colour);
    s.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = s;
    g.fillRect(x - R, y - R, 2 * R, 2 * R);
  };

  return {
    look,
    ground: pattern(g, look.texture, look.textureTiles * T),
    road: pattern(g, 'land-road', 5 * T),
    /** Large soft patches of dry and lush grass, so the texture never reads as a repeat. */
    blotches() {
      for (let r = 0; r < map.rows; r++) {
        for (let c = 0; c < map.cols; c++) {
          const h = tileHash(c, r, 301);
          if (h >= look.blots) continue;
          soft((c + 0.5) * T, (r + 0.5) * T, (1.6 + tileHash(c, r, 302) * 2.6) * T, look.blot[Math.floor((h / look.blots) * look.blot.length)]);
        }
      }
    },
    /** Trodden earth around every resource field, soft into the meadow. */
    earth(kindAt) {
      for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) {
        const k = kindAt(c, r);
        if (k && k !== 'water' && k !== 'bridge') soft((c + 0.5) * T, (r + 0.5) * T, 1.15 * T, look.earth);
      }
    },
    field(kind, colour) { return !colour.includes('(') ? tint(colour, look.fieldA[kind] ?? 0.6) : colour; },
    crop(x, y, w, h, tone, across) {
      const C = LAND.crop;
      const size = C.tiles * T;
      g.save();
      g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = pattern(g, 'land-crop', size, x, y, !across);
      g.fillRect(x, y, w, h);
      if (!tone.furrows) { g.fillStyle = C.green; g.fillRect(x, y, w, h); }
      g.strokeStyle = C.edge; // the ploughed earth lies a little lower than the meadow
      g.lineWidth = 0.08 * T;
      g.strokeRect(x, y, w, h);
      g.restore();
    },
    /** bands: [x0, y0, x1, y1] of each hedge (world px), trees: [x, y] at their open ends. */
    hedges(bands, trees) {
      const wide = LAND.hedge.w * T;
      const sh = sprites.shadow;
      const k = sh.width / (4 * CELL);
      for (const [x0, y0, x1, y1] of bands) {
        const up = x0 === x1 || Math.abs(x1 - x0) < Math.abs(y1 - y0);
        const len = Math.abs(up ? y1 - y0 : x1 - x0) + wide * 0.6;
        const x = Math.min(x0, x1);
        const y = Math.min(y0, y1);
        const cx = up ? x : x + (len - wide * 0.6) / 2;
        const cy = up ? y + (len - wide * 0.6) / 2 : y;
        g.globalAlpha = S.alpha;
        g.save();
        g.translate(cx + 0.13 * T, cy + 0.15 * T);
        if (up) g.rotate(-Math.PI / 2);
        g.drawImage(sh, 0, HEDGE.y * k, HEDGE.w * k, HEDGE.h * k, -len / 2, -wide / 2, len, wide);
        g.restore();
        g.globalAlpha = 1;
        crowns.push([cx, cy, wide, -1, len, up ? 1 : 0]);
      }
      const s = LAND.hedge.tree * T;
      for (const [x, y] of trees) { shadow(look.hedgeTree, x, y - s * 0.15, s); crown(look.hedgeTree, x, y - s * 0.15, s); }
    },
    tip(x, y) {
      const s = LAND.tip;
      sprite(11, x, y, s.size * T);
      sprite(11, x - 0.08 * T, y - 0.22 * T, s.top * T);
    },
    /** Brush strokes on every water tile and the spots that glint. */
    water() {
      g.save();
      g.beginPath();
      tilesOf(TERRAIN.water, (c, r) => {
        g.rect(c * T, r * T, T, T);
        const h = tileHash(c, r, 311);
        const G = LAND.water;
        if (h < G.share) glints.push((c + 0.2 + tileHash(c, r, 312) * 0.6) * T, (r + 0.2 + tileHash(c, r, 313) * 0.6) * T, (G.len[0] + tileHash(c, r, 314) * (G.len[1] - G.len[0])) * T, (h / G.share) * TAU);
      });
      g.clip();
      if (look.sea) { // the coast: deeper water than the flat plate, the salt garden keeps its colours
        g.fillStyle = look.sea;
        tilesOf(TERRAIN.water, (c, r) => { if (!inSaltGarden(map, c + 0.5, r + 0.5)) g.fillRect(c * T, r * T, T, T); });
      }
      g.globalCompositeOperation = 'overlay';
      g.fillStyle = pattern(g, 'land-water', 9 * T);
      g.fillRect(0, 0, W, H);
      g.restore();
    },
    heap(kind, c, r) {
      const cell = LAND.heaps[kind];
      if (cell === undefined) return false;
      const s = LAND.heapSize * (0.9 + tileHash(c, r, 321) * 0.2) * T;
      sprite(cell, (c + 0.5 + (tileHash(c, r, 322) - 0.5) * 0.12) * T, (r + 0.5 + (tileHash(c, r, 323) - 0.5) * 0.12) * T, s);
      return true;
    },
    wood(col, r, wood, isWood) {
      treeSpots(col, r, { ...wood, trees: look.wood }, isWood).forEach((t, i) => {
        const j = (k) => (tileHash(col * 5 + i, r * 3, k) - 0.5) * 0.34; // no rows: a grown wood, not an orchard
        const cell = look.trees[Math.floor(tileHash(col * 3 + i, r, 331) * look.trees.length)];
        crown(cell, (t.x + j(333)) * T, (t.y - 0.08 + j(334)) * T, t.s * look.treeK * (0.75 + tileHash(col, r * 3 + i, 332) * 0.5) * T);
      });
    },
    canopy(wood, isWood, cleared) {
      tilesOf(TERRAIN.forest, (c, r) => { if (isWood(c, r) && !cleared?.has(r * map.cols + c)) this.wood(c, r, wood, isWood); });
    },
    /** The texture once more over what is painted flat (plateau, slopes, domes), so all land is one material. */
    grain() {
      if (!look.grainA) return;
      g.save();
      g.globalAlpha = look.grainA;
      g.globalCompositeOperation = 'soft-light';
      g.fillStyle = this.ground;
      g.beginPath();
      for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) !== TERRAIN.water) g.rect(c * T, r * T, T, T);
      g.fill();
      g.restore();
    },
    /** Draws a scenery piece as sprite; false when this kind keeps its drawing. ask = only answer. */
    piece(p, ask = false) {
      if (p.kind === 'latsche') {
        if (!ask) for (const [x, y, rad] of pineCrowns(p.col * T, p.row * T, T, p)) crown(look.trees[0], x, y, rad * 2.6);
        return true;
      }
      const P = LAND.pieces[p.kind];
      if (!P) return false;
      if (!ask) sprite(P[0], (p.col + 0.5) * T, (p.row + 0.5) * T, P[1] * T);
      return true;
    },
    /** Shadows of all crowns and of the frame; returns what landlive.js draws every frame. */
    end() {
      crowns.sort((a, b) => a[1] - b[1]);
      const list = new Float32Array(crowns.length * CROWN);
      crowns.forEach(([x, y, s, cell, len, up], i) => {
        list.set([x, y, s, cell, tileHash(Math.round(x), Math.round(y), 341) * TAU, len, up], i * CROWN);
      });
      const edge = 0.45 * T; // the frame stands on the land
      for (const [x1, y1, w, h] of [[0, edge, W, edge], [edge, 0, edge, H]]) {
        const s = g.createLinearGradient(0, 0, x1, y1);
        s.addColorStop(0, LAND.frame.cast[0]);
        s.addColorStop(1, LAND.frame.cast[1]);
        g.fillStyle = s;
        g.fillRect(0, 0, w, h);
      }
      return { crowns: list, glints: new Float32Array(glints), sprites };
    },
    /** Shadows under the wood: before the ways are painted, so none falls on a road's dark edge twice. */
    crownShadows() { for (const [x, y, s, cell] of crowns) if (cell >= 0) shadow(cell, x, y - s * 0.42, s); },
  };
}
