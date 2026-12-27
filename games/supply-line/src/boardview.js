// ART B5.4 „Die Karte ist eine Modellplatte“: the map lies as a board on a dark table, like the campaign map (H2).
// The table is drawn every frame where the board leaves it visible (one fill, a few grain lines); edge, shadow, brackets and the chapter plate once
// per map and scale into a cache (buildBoardLayer). Values: THEME.board.
import { THEME, tint } from './theme.js';
import { CONFIG } from './config.js';
import { chapterOf } from './campaignview.js';

const TAU = Math.PI * 2;
export const BOARD_MARGIN = 1.25; // tiles of cache around the map (edge 0.22 + shadow 0.18 + blur)
const BOARD_OVERLAP = 0.1; // tiles the board strips reach under the opaque terrain (drawBoardRing)

/** Text of the chapter plate: „II · SALZKÜSTE“, '' outside the campaign or for a map without chapter. */
export function plateText(mapId, rules) {
  if (rules !== 'campaign') return '';
  const k = chapterOf(mapId);
  const chapter = CONFIG.campaign.chapters[k];
  const name = CONFIG.maps[mapId]?.name;
  return chapter && name ? `${chapter.numeral} · ${name}`.toUpperCase() : '';
}

/**
 * The table under everything (grain lines in world space). D3 Leistung: only where the board does not cover it –
 * with `map`, the solid board edge rect (minus one screen pixel) is cut out, and a view inside it draws no table.
 */
export function drawTable(ctx, cam, T, dpr, applyCamera, map = null, wood = null) { // wood: painted table (landart.js)
  const B = THEME.board;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  applyCamera(ctx, cam, dpr);
  const x0 = cam.x - cam.viewW / 2 / cam.zoom;
  const x1 = cam.x + cam.viewW / 2 / cam.zoom;
  const y0 = cam.y - cam.viewH / 2 / cam.zoom;
  const y1 = cam.y + cam.viewH / 2 / cam.zoom;
  const px = 1 / cam.zoom;
  const hole = map && boardHole(map, T, px);
  if (hole && x0 >= hole.x && y0 >= hole.y && x1 <= hole.x + hole.w && y1 <= hole.y + hole.h) return;
  ctx.save();
  if (hole) {
    ctx.beginPath();
    ctx.rect(x0 - px, y0 - px, x1 - x0 + 2 * px, y1 - y0 + 2 * px);
    ctx.rect(hole.x, hole.y, hole.w, hole.h);
    ctx.clip('evenodd');
  }
  ctx.fillStyle = B.table;
  ctx.fillRect(x0 - px, y0 - px, x1 - x0 + 2 * px, y1 - y0 + 2 * px);
  if (wood) {
    ctx.fillStyle = wood;
    ctx.globalAlpha = B.woodA;
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillRect(x0 - px, y0 - px, x1 - x0 + 2 * px, y1 - y0 + 2 * px);
    ctx.restore();
    return;
  }
  const gap = B.grainGap * T;
  const step = T;
  const start = Math.floor(x0 / step) * step;
  ctx.strokeStyle = B.grain;
  ctx.lineWidth = px;
  ctx.beginPath();
  for (let y = Math.floor(y0 / gap) * gap; y <= y1 + gap; y += gap) {
    if (hole && y > hole.y + gap && y < hole.y + hole.h - gap && x0 >= hole.x && x1 <= hole.x + hole.w) continue; // fully under the board
    const phase = (y / gap) * 1.7;
    for (let x = start; x <= x1 + step; x += step) {
      const yy = y + Math.sin((x / (B.grainLen * T)) * TAU + phase) * B.grainWave * T;
      if (x === start) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** The solid board edge rect in world space, `inset` smaller on each side (what the board layer paints opaque). */
function boardHole(map, T, inset) {
  const e = THEME.board.edge.width * T - inset;
  return { x: -e, y: -e, w: map.cols * T + 2 * e, h: map.rows * T + 2 * e };
}

/**
 * Board layer (buildBoardLayer) as 4 strips around the map: the opaque terrain covers the middle, so drawing it there
 * cost a full-screen blit per frame for nothing (D3 Leistung). The strips reach `T · BOARD_OVERLAP` under the map edge,
 * so no seam of the last frame stays visible.
 */
export function drawBoardRing(ctx, layer, map, T) {
  const m = BOARD_MARGIN * T;
  const W = map.cols * T;
  const H = map.rows * T;
  const o = BOARD_OVERLAP * T;
  const fx = layer.width / (W + 2 * m); // layer pixels per world unit
  const fy = layer.height / (H + 2 * m);
  const strip = (x, y, w, h) => ctx.drawImage(layer, (x + m) * fx, (y + m) * fy, w * fx, h * fy, x, y, w, h);
  strip(-m, -m, W + 2 * m, m + o); // top
  strip(-m, H - o, W + 2 * m, m + o); // bottom
  strip(-m, o, m + o, H - 2 * o); // left
  strip(W - o, o, m + o, H - 2 * o); // right
}

/**
 * Board edge, its shadow on the table and 4 brass corner brackets as a canvas of
 * (map + 2 × BOARD_MARGIN tiles) × scale; draw it at (−BOARD_MARGIN·T, −BOARD_MARGIN·T).
 */
export function buildBoardLayer(map, T, scale, land = null) {
  const B = THEME.board;
  const E = B.edge;
  const m = BOARD_MARGIN * T;
  const W = map.cols * T;
  const H = map.rows * T;
  const c = document.createElement('canvas');
  c.width = Math.ceil((W + 2 * m) * scale);
  c.height = Math.ceil((H + 2 * m) * scale);
  const g = c.getContext('2d');
  if (!g) return null; // Safari: no canvas memory left (canvasmem.js)
  g.scale(scale, scale);
  g.translate(m, m);
  const e = E.width * T;
  // shadow of the board on the table (offsets and blur are device pixels, not transformed)
  g.save();
  g.shadowColor = B.shadow.color;
  g.shadowBlur = B.shadow.blur * scale;
  g.shadowOffsetX = B.shadow.dx * T * scale;
  g.shadowOffsetY = B.shadow.dy * T * scale;
  g.fillStyle = E.color;
  g.fillRect(-e, -e, W + 2 * e, H + 2 * e);
  g.restore();
  g.fillStyle = E.color;
  if (!land) g.fillRect(-e, -e, W + 2 * e, H + 2 * e);
  if (land) { land.frame(g, W, H, e, T); return c; }
  // brass strip top and left, a dark line bottom and right (1 px)
  const px = 1 / scale;
  g.fillStyle = tint(E.brass, E.brassA);
  g.fillRect(-e, -e, W + 2 * e, px);
  g.fillRect(-e, -e, px, H + 2 * e);
  g.fillStyle = tint(E.dark, E.darkA);
  g.fillRect(-e, H + e - px, W + 2 * e, px);
  g.fillRect(W + e - px, -e, px, H + 2 * e);
  // corner brackets: an L of two legs on the outer corner, light on the outer edge, 2 screws
  const K = B.bracket;
  const len = K.len * T;
  const bw = K.width * T;
  for (const [cx, cy, sx, sy] of [[-e, -e, 1, 1], [W + e, -e, -1, 1], [-e, H + e, 1, -1], [W + e, H + e, -1, -1]]) {
    g.fillStyle = K.color;
    g.fillRect(Math.min(cx, cx + sx * len), Math.min(cy, cy + sy * bw), len, bw);
    g.fillRect(Math.min(cx, cx + sx * bw), Math.min(cy, cy + sy * len), bw, len);
    g.fillStyle = tint(K.light, K.lightA);
    g.fillRect(Math.min(cx, cx + sx * len), sy > 0 ? cy : cy - px, len, px);
    g.fillRect(sx > 0 ? cx : cx - px, Math.min(cy, cy + sy * len), px, len);
    g.fillStyle = K.screwColor;
    for (const [ox, oy] of [[len * 0.7, bw / 2], [bw / 2, len * 0.7]]) {
      g.beginPath(); g.arc(cx + sx * ox, cy + sy * oy, (K.screw / 2) * T, 0, TAU); g.fill();
    }
  }
  return c;
}

/**
 * Size factor of the chapter plate at camera zoom `zoom`: 1 while its text has at least `minPx` screen pixels, else
 * the plate grows so the text keeps `minPx` (POLISH 5, QA 06.12.: „I · KOHLENTAL“ was ≈ 6 px at zoom 0.42).
 */
export function plateGrow(T, zoom) {
  const P = THEME.board.plate;
  return Math.max(1, P.minPx / (P.font * T * zoom));
}

/**
 * Chapter plate in the middle of the bottom board edge (campaign only), in world space every frame, so it keeps a
 * readable size at every zoom (plateGrow). A few fills and one text: no cache needed.
 */
export function drawPlate(ctx, map, T, zoom, text) {
  if (!text) return;
  const B = THEME.board;
  const P = B.plate;
  const K = B.bracket;
  const k = plateGrow(T, zoom);
  const W = map.cols * T;
  const e = B.edge.width * T;
  const px = 1 / zoom;
  const ph = P.h * T * k;
  let size = P.font * T * k;
  ctx.font = `800 ${size}px ${THEME.font}`;
  const pw = Math.max(P.w * T * k, ctx.measureText(text).width + ph * 1.2);
  const x = W / 2 - pw / 2;
  const H = map.rows * T;
  const y = Math.max(H + e / 2 - ph / 2 + ph * 0.3, H - 1); // a grown plate hangs on the edge, never over the map
  ctx.fillStyle = P.shadow;
  ctx.fillRect(x + px * 2, y + px * 2, pw, ph);
  ctx.fillStyle = P.color;
  ctx.fillRect(x, y, pw, ph);
  ctx.fillStyle = tint(K.light, K.lightA);
  ctx.fillRect(x, y, pw, px);
  ctx.fillStyle = K.screwColor;
  for (const sx of [x + ph * 0.3, x + pw - ph * 0.3]) {
    ctx.beginPath(); ctx.arc(sx, y + ph / 2, (K.screw / 2) * T * k, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = P.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, y + ph / 2 + size * 0.05);
}
