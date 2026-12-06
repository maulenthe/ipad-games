// ART B5.4 „Die Karte ist eine Modellplatte“: the map lies as a board on a dark table, like the campaign map (H2).
// The table is drawn every frame (one fill, a few grain lines); edge, shadow, brackets and the chapter plate once
// per map and scale into a cache (buildBoardLayer). Values: THEME.board.
import { THEME, tint } from './theme.js';
import { CONFIG } from './config.js';
import { chapterOf } from './campaignview.js';

const TAU = Math.PI * 2;
export const BOARD_MARGIN = 1; // tiles of cache around the map (edge 0.22 + shadow 0.18 + blur)

/** Text of the chapter plate: „II · SALZKÜSTE“, '' outside the campaign or for a map without chapter. */
export function plateText(mapId, rules) {
  if (rules !== 'campaign') return '';
  const k = chapterOf(mapId);
  const chapter = CONFIG.campaign.chapters[k];
  const name = CONFIG.maps[mapId]?.name;
  return chapter && name ? `${chapter.numeral} · ${name}`.toUpperCase() : '';
}

/** The table under everything (screen space before the camera, then grain lines in world space). */
export function drawTable(ctx, cam, T, width, height, dpr, applyCamera) {
  const B = THEME.board;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = B.table;
  ctx.fillRect(0, 0, width, height);
  applyCamera(ctx, cam, dpr);
  const x0 = cam.x - cam.viewW / 2 / cam.zoom;
  const x1 = cam.x + cam.viewW / 2 / cam.zoom;
  const y0 = cam.y - cam.viewH / 2 / cam.zoom;
  const y1 = cam.y + cam.viewH / 2 / cam.zoom;
  const gap = B.grainGap * T;
  const step = T;
  const start = Math.floor(x0 / step) * step;
  ctx.strokeStyle = B.grain;
  ctx.lineWidth = 1 / cam.zoom;
  ctx.beginPath();
  for (let y = Math.floor(y0 / gap) * gap; y <= y1 + gap; y += gap) {
    const phase = (y / gap) * 1.7;
    for (let x = start; x <= x1 + step; x += step) {
      const yy = y + Math.sin((x / (B.grainLen * T)) * TAU + phase) * B.grainWave * T;
      if (x === start) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
  }
  ctx.stroke();
}

/**
 * Board edge, its shadow on the table, 4 brass corner brackets and the chapter plate as a canvas of
 * (map + 2 × BOARD_MARGIN tiles) × scale; draw it at (−BOARD_MARGIN·T, −BOARD_MARGIN·T).
 */
export function buildBoardLayer(map, T, scale, text) {
  const B = THEME.board;
  const E = B.edge;
  const m = BOARD_MARGIN * T;
  const W = map.cols * T;
  const H = map.rows * T;
  const c = document.createElement('canvas');
  c.width = Math.ceil((W + 2 * m) * scale);
  c.height = Math.ceil((H + 2 * m) * scale);
  const g = c.getContext('2d');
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
  g.fillRect(-e, -e, W + 2 * e, H + 2 * e);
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
  // chapter plate in the middle of the bottom edge (campaign only)
  if (text) {
    const P = B.plate;
    const pw = P.w * T;
    const ph = P.h * T;
    const x = W / 2 - pw / 2;
    const y = H + e / 2 - ph / 2 + ph * 0.3;
    g.fillStyle = P.shadow;
    g.fillRect(x + px * 2, y + px * 2, pw, ph);
    g.fillStyle = P.color;
    g.fillRect(x, y, pw, ph);
    g.fillStyle = tint(K.light, K.lightA);
    g.fillRect(x, y, pw, px);
    g.fillStyle = K.screwColor;
    for (const sx of [x + ph * 0.3, x + pw - ph * 0.3]) { g.beginPath(); g.arc(sx, y + ph / 2, (K.screw / 2) * T, 0, TAU); g.fill(); }
    g.fillStyle = P.text;
    g.font = `800 ${P.font * T}px ${THEME.font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = P.font * T;
    while (size > 6 && g.measureText(text).width > pw - ph * 1.2) { size -= 1; g.font = `800 ${size}px ${THEME.font}`; }
    g.fillText(text, W / 2, y + ph / 2 + size * 0.05);
  }
  return c;
}
