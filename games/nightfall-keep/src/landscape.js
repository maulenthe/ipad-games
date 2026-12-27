// NK 3.0 render-only landscape: grown terrain (static layer) and the living village (per frame).
// Draws only, never changes state. Everything is derived from config and the slots.
import { THEME, mix, alpha } from './theme.js';
import { clearStamps, oval } from './drawing.js';
import { groundAt, distToPolyline, iceRoad, roadCrossings, forestReach, forestGap, hillAim, hillGap, hillReach, oreReach, poolGap, poolReach, rockGap, rockReach } from './sim/terrain.js';
import { linkedPairs } from './sim/synergies.js';
import { paintCoast } from './coast.js';
import { paintBoardwalks, paintMoor, paintPeat } from './moor.js';
import { paintFrostCover, paintIce, paintIceCrossing, paintSnowRoads, snowHill } from './frost.js';
import { drawFallingLeaves, paintLeafCover } from './autumn.js';
import { paintFord, paintWillows } from './ford.js';
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;
let L = THEME.landscape;
const looks = {};
/** Switches the landscape colours to the map's own face (autumn, moor, winter). */
function useLook(T) {
  const look = T.look;
  const next = !look ? THEME.landscape : (looks[look] ??= { ...THEME.landscape, ...THEME.looks[look] });
  if (next !== L) clearStamps(); // NK-190: still pictures were painted in the colours of the old look
  L = next;
}
export const col = (key, t, a = 1) => mix(L[key][0], L[key][1], t, a);
/** The [day, night] colour pair of `key` in the current look. */
export const pal = (key) => L[key];
/** Stable pseudo-random number in [0, 1) for decoration (never game logic). */
export const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

/** Smooth curve through points [[x, y], ...] (quadratic through the midpoints). */
export function smoothPath(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]; const [nx, ny] = pts[i + 1];
    c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const last = pts[pts.length - 1];
  c.lineTo(last[0], last[1]);
}

const poly = (c, pts) => { c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); };

/** NK-139: a mountain with a face – a main peak and a shoulder peak on a jagged ridge, sunny flank top left,
 *  a zigzag ridge line into the shadow flank, rock bands, a snow cap with a ragged foot and pines at the base. */
function mountain(c, [x, y, r], t, i) {
  const M = THEME.mountainForm;
  oval(c, x + r * 0.15, y + r * 0.55, r * 1.05, r * 0.32, col('mountainShade', t, 0.35));
  const j = (k, s = 1) => (rnd(i, k) - 0.5) * r * M.jag * s;
  const peak = [x - r * 0.1 + rnd(i, 1) * r * 0.2, y - r * 0.85];
  const notch = [x + r * 0.22 + j(2), y - r * 0.38 + j(3)];
  const second = [x + r * (0.42 + rnd(i, 4) * 0.12), y - r * (0.55 + rnd(i, 5) * 0.12)];
  const left = [[x - r, y + r * 0.5], [x - r * 0.78, y + r * 0.12 + j(6)], [x - r * 0.58, y - r * 0.12 + j(7)],
    [x - r * 0.46, y - r * 0.2 + j(8, 0.5)], [x - r * 0.3, y - r * 0.5 + j(9)], [peak[0] - r * 0.08, peak[1] + r * 0.12]];
  const right = [[x + r * 0.7, y - r * 0.12 + j(10)], [x + r * 0.84, y + r * 0.18 + j(11)], [x + r, y + r * 0.5]];
  const outline = [...left, peak, notch, second, ...right];
  c.fillStyle = col('mountain', t); poly(c, outline); c.fill();
  // The ridge zigzags from the peak down to the foot; everything right of it lies in shadow.
  const ridge = [peak, [peak[0] + r * 0.1, peak[1] + r * 0.3 + j(12, 0.5)], [peak[0] + r * 0.02, peak[1] + r * 0.62],
    [peak[0] + r * 0.16, peak[1] + r * 0.98 + j(13, 0.5)], [x + r * 0.14, y + r * 0.5]];
  c.fillStyle = col('mountainShade', t);
  poly(c, [...ridge, [x + r, y + r * 0.5], ...right.slice().reverse(), second, notch]); c.fill();
  // The shoulder peak catches the light on its own left side.
  c.fillStyle = col('mountain', t, M.shoulderLight);
  poly(c, [second, notch, [notch[0] + r * 0.06, notch[1] + r * 0.3], [second[0] + r * 0.02, second[1] + r * 0.55]]); c.fill();
  // Rock bands: short strokes along the sunny slope, darker ones in the shadow.
  c.lineCap = 'round'; c.lineWidth = Math.max(1.5, r * 0.012);
  for (let k = 0; k < M.bands; k++) {
    const f = 0.35 + k * 0.16; const sx = peak[0] - r * (0.12 + f * 0.5); const sy = peak[1] + r * (0.3 + f * 0.8);
    c.strokeStyle = col('mountainShade', t, 0.45);
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + r * 0.2, sy - r * 0.05 + j(20 + k, 0.3)); c.stroke();
    c.strokeStyle = col('mountainShade', t, 0.9);
    c.beginPath(); c.moveTo(sx + r * 0.5, sy + r * 0.02); c.lineTo(sx + r * 0.68, sy - r * 0.06); c.stroke();
  }
  // Snow cap with a ragged foot; the part in the shadow is greyer.
  const cap = (top, depth, a, b, seed) => {
    const foot = [];
    for (let k = 0; k <= M.capTeeth; k++) {
      const f = k / M.capTeeth; const dip = k % 2 ? depth : depth * 0.62;
      foot.push([top[0] + (a + (b - a) * f) * r, top[1] + (dip + (rnd(i, seed + k) - 0.5) * 0.08) * r]);
    }
    return [top, ...foot.reverse()];
  };
  const main = cap(peak, M.capDepth, -0.3, 0.26, 30);
  c.fillStyle = col('snow', t); poly(c, main); c.fill();
  c.save(); poly(c, [...ridge, [x + r * 2, y + r], [x + r * 2, y - r * 2]]); c.clip();
  c.fillStyle = col('mountainShade', t, M.snowShade); poly(c, main); c.fill();
  c.restore();
  c.fillStyle = col('snow', t, 0.85); poly(c, cap(second, M.capDepth * 0.55, -0.12, 0.12, 50)); c.fill();
  // A few pines at the foot (not on the snow, not on the shadow side only).
  for (let k = 0; k < M.footPines; k++) {
    if (rnd(i, 60 + k) < 0.3) continue;
    const f = (k + 0.5) / M.footPines; const s = r * (0.07 + rnd(i, 70 + k) * 0.04);
    tree(c, x - r * 0.9 + f * r * 1.8, y + r * (0.5 + rnd(i, 80 + k) * 0.08), s, t, true);
  }
}

/** A soft, lumpy closed outline around (x, y) at radius r (stays within ±8 % of r, like the hill rule). */
export function blob(c, x, y, r, seed, fresh = true) {
  const n = 14;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const w = 1 + (rnd(seed, i) - 0.5) * 0.12 + Math.sin(a * 2 + seed) * 0.02;
    pts.push([x + Math.cos(a) * r * w, y + Math.sin(a) * r * w * 0.9]);
  }
  if (fresh) c.beginPath();
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i]; const [qx, qy] = pts[(i + 1) % n];
    c.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2);
  }
  c.closePath();
}

/** NK-182/NK-185: the outline of a grown shape s = [x, y, r] along `reach(s, a)`, scaled by k about its centre, widened
 *  by pad, moved by (dx, dy). `fresh` = false adds the outline to the current path (for even-odd cut-outs). */
function lobeOutline(c, s, reach, k, dx, dy, pad, fresh) {
  const n = 36;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU; const d = reach(s, a) * k + pad;
    pts.push([s[0] + dx + Math.cos(a) * d, s[1] + dy + Math.sin(a) * d]);
  }
  if (fresh) c.beginPath();
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i]; const [qx, qy] = pts[(i + 1) % n];
    c.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2);
  }
  c.closePath();
}
/** NK-182: forest f = [x, y, r] with its bays and tongues (`forestReach`). */
export const forestOutline = (c, f, k = 1, dx = 0, dy = 0, pad = 0) => lobeOutline(c, f, forestReach, k, dx, dy, pad, true);
/** NK-187: rock field k = [x, y, r] with its tongues (`rockReach`). */
export const rockOutline = (c, k, s = 1, dx = 0, dy = 0, pad = 0) => lobeOutline(c, k, rockReach, s, dx, dy, pad, true);
/** NK-188: bog pool p = [x, y, r] with its coves (`poolReach`) and gold vein o with its seam (`oreReach`). */
export const poolOutline = (c, p, k = 1, dx = 0, dy = 0, pad = 0) => lobeOutline(c, p, poolReach, k, dx, dy, pad, true);
export const oreOutline = (c, o, k = 1, dx = 0, dy = 0, pad = 0) => lobeOutline(c, o, oreReach, k, dx, dy, pad, true);
/** NK-185: hill h = [x, y, r] as a ridge (`hillReach`) – the build rule and the picture share this edge. */
export const hillOutline = (c, h, k = 1, dx = 0, dy = 0, pad = 0, fresh = true) => lobeOutline(c, h, hillReach, k, dx, dy, pad, fresh);

/** Fills the part of hill h (scaled by ks about its centre, moved by dx, dy) that a copy shifted by k × r (towards the
 *  top left for k < 0) leaves uncovered. */
export function crescent(c, h, ks, dx, dy, k, color) {
  const r = h[2] * ks; const x = h[0] + dx; const y = h[1] + dy;
  c.save();
  hillOutline(c, h, ks, dx, dy);
  c.clip();
  c.beginPath();
  c.rect(x - r * 2, y - r * 2, r * 4, r * 4);
  hillOutline(c, h, ks, dx + r * k, dy + r * k * 1.3, 0, false);
  c.fillStyle = color;
  c.fill('evenodd');
  c.restore();
}

/** NK-181: the face of a hill in world px – contour strokes on the shade side (each [ax, ay, mx, my, bx, by]),
 *  light strokes on the lit flank, stones [x, y, size] on the shade foot and a sheep trail [[x, y], …] from the foot up.
 *  Rings follow the terraces (smaller, shifted to the light); everything is stable per hill (seed i). */
export function hillFace(h, i) {
  const [x, y, r] = h;
  const F = THEME.hillFace;
  const at = (k, a) => { const d = hillReach(h, a) * k; return [x - r * (1 - k) * 0.18 + Math.cos(a) * d, y - r * (1 - k) * 0.28 + Math.sin(a) * d]; };
  const stroke = (k, a, len) => [...at(k, a), ...at(k, a + len / 2), ...at(k, a + len)];
  const hatch = []; const lit = []; const stones = [];
  F.rings.forEach((k, ring) => {
    for (let a = F.shadeFrom + rnd(i, ring) * F.gap, n = 0; a < F.shadeTo; a += F.dash + F.gap, n++) {
      if (rnd(i * 7 + ring, n) < 0.22) continue;
      hatch.push(stroke(k, a, F.dash * (0.7 + rnd(i + ring, n) * 0.4)));
    }
  });
  for (let n = 0; n < F.lit; n++) {
    const a = -2.9 + rnd(i, 40 + n) * 1.7;
    lit.push(stroke(0.62 + rnd(i, 50 + n) * 0.18, a, F.dash * 0.6));
  }
  const many = F.stones[0] + Math.floor(rnd(i, 60) * (F.stones[1] - F.stones[0] + 1));
  for (let n = 0; n < many; n++) {
    const [sx, sy] = at(1, 0.2 + rnd(i, 61 + n) * 1.7);
    const k = F.stoneAt[0] + rnd(i, 70 + n) * (F.stoneAt[1] - F.stoneAt[0]);
    stones.push([x + (sx - x) * k, y + (sy - y) * k, F.stoneSize[0] + rnd(i, 80 + n) * (F.stoneSize[1] - F.stoneSize[0])]);
  }
  const trail = [];
  if (r >= F.trailFrom) {
    const foot = Math.PI / 2 + (rnd(i, 90) - 0.5) * 0.9;
    const foot0 = hillReach(h, foot) * F.trail; const [fx, fy] = [x + Math.cos(foot) * foot0, y + Math.sin(foot) * foot0];
    const [tx, ty] = at(F.top, foot);
    const side = rnd(i, 91) < 0.5 ? -1 : 1;
    for (let n = 0; n <= 8; n++) {
      const f = n / 8; const off = Math.sin(f * TAU) * F.wiggle * r * (1 - f * 0.5) * side;
      trail.push([fx + (tx - fx) * f + off, fy + (ty - fy) * f]);
    }
  }
  return { hatch, lit, stones, trail };
}

/** NK-181: contour strokes, light grass strokes, a trodden trail and stones on a picture-book hill. */
function paintHillFace(c, face, t) {
  const F = THEME.hillFace;
  c.lineCap = 'round';
  const strokes = (list, color, width) => {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    for (const [ax, ay, mx, my, bx, by] of list) { c.moveTo(ax, ay); c.quadraticCurveTo(2 * mx - (ax + bx) / 2, 2 * my - (ay + by) / 2, bx, by); }
    c.stroke();
  };
  if (face.trail.length) {
    c.lineJoin = 'round';
    smoothPath(c, face.trail);
    c.strokeStyle = col('dirt', t, F.trailAlpha); c.lineWidth = F.trailWidth; c.stroke();
    c.strokeStyle = col('dirtLight', t, F.trailAlpha * 0.8); c.lineWidth = F.trailWidth * 0.4; c.stroke();
  }
  // Multiply darkens and screen lightens whatever lies below, so the strokes read on the shade flank and in every look.
  c.globalCompositeOperation = 'multiply';
  strokes(face.hatch, col('hillShade', t, F.alpha), F.width);
  c.globalCompositeOperation = 'screen';
  strokes(face.lit, col('hillLight', t, F.litAlpha), F.litWidth);
  c.globalCompositeOperation = 'source-over';
  for (const [x, y, s] of face.stones) boulder(c, x, y, s, t);
}

/** QA 16.12.: the crest of a ridge [[x, y], …] – from the back along the long axis to the tip of the spur (towards the road),
 *  shifted to the light like the terraces, with a gentle bend. Without a road the longest ray points the way. */
export function hillCrest(h, i) {
  const C = THEME.hillCrest;
  let a = hillAim(h);
  if (a === null) { a = 0; for (let k = 1; k < 36; k++) if (hillReach(h, k / 36 * TAU) > hillReach(h, a)) a = k / 36 * TAU; }
  const back = hillReach(h, a + Math.PI) * C.back; const tip = hillReach(h, a) * C.tip;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const bend = (rnd(i, 300) - 0.5) * 2 * C.bend * h[2];
  const pts = [];
  for (let n = 0; n <= C.steps; n++) {
    const f = n / C.steps; const d = -back + (back + tip) * f; const off = Math.sin(f * Math.PI) * bend;
    pts.push([h[0] + ux * d - uy * off + C.shift[0] * h[2], h[1] + uy * d + ux * off + C.shift[1] * h[2]]);
  }
  return pts;
}

/** A soft light band on the crest and a thin shade line just below it – the hill reads as a ridge with a direction. */
function paintCrest(c, pts, t) {
  const C = THEME.hillCrest;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.globalCompositeOperation = 'multiply';
  c.save(); c.translate(C.shade[0], C.shade[1]);
  smoothPath(c, pts); c.strokeStyle = col('hillShade', t, C.shadeAlpha); c.lineWidth = C.line; c.stroke();
  c.restore();
  c.globalCompositeOperation = 'screen';
  smoothPath(c, pts); c.strokeStyle = col('hillLight', t, C.bandAlpha); c.lineWidth = C.band; c.stroke();
  smoothPath(c, pts); c.strokeStyle = col('hillLight', t, C.lineAlpha); c.lineWidth = C.line; c.stroke();
  c.globalCompositeOperation = 'source-over';
}

/** A picture-book hill: lumpy rim, light from the top left, terraces like contour lines, flowers on top. */
function hill(c, h, t, i) {
  const [x, y, r] = h;
  c.fillStyle = col('hillShade', t, 0.4);
  hillOutline(c, h, 1.02, r * 0.07, r * 0.13);
  c.fill();
  const body = c.createLinearGradient(x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.9);
  body.addColorStop(0, col('hillLight', t));
  body.addColorStop(0.5, col('meadowLight', t));
  body.addColorStop(1, col('meadowDark', t));
  c.fillStyle = body;
  hillOutline(c, h);
  c.fill();
  // Soft steps up: each is smaller, lighter and shifted towards the light.
  for (const k of [0.7, 0.4]) {
    c.fillStyle = col('hillLight', t, 0.3);
    hillOutline(c, h, k, -r * (1 - k) * 0.18, -r * (1 - k) * 0.28);
    c.fill();
  }
  // Relief: a shaded flank away from the light (bottom right) and a sunlit rim towards it (top left).
  const H = THEME.hillRelief;
  crescent(c, h, 1, 0, 0, -H.shift, col('hillShade', t, H.shade));
  crescent(c, h, 1, 0, 0, H.rim, col('hillLight', t, H.light));
  paintHillFace(c, hillFace(h, i), t);
  paintCrest(c, hillCrest(h, i), t);
  // Only flowers on the top (NK-170): the grass clumps sit at the hill's foot (meadowSpots).
  for (let k = 0; k < 10; k += 2) {
    const a = rnd(i * 31 + k, 1) * TAU; const d = hillReach(h, a) * (0.25 + rnd(i * 31 + k, 2) * 0.6);
    const fx = x + Math.cos(a) * d; const fy = y + Math.sin(a) * d;
    for (let f = 0; f < 3; f++) oval(c, fx + (f - 1) * 5, fy + (f % 2) * 3, 2.3, 1.8, col(k % 4 ? 'flower' : 'blossom', t, 0.9));
  }
}

/** NK-139: a rocky knoll you can build on (no more cut-stone pyramid). A rounded rock body, light from the top left,
 *  two stepped ledges with a dark cliff band below each, cracks, loose boulders on the rim, grass and alpine flowers
 *  in the gaps, soft snow fields on the highest. The outline stays on the hill circle (the build rule). */
function crag(c, h, t, i, snowy) {
  const [x, y, r] = h;
  const K = THEME.cragForm;
  c.fillStyle = col('cragShade', t, 0.45);
  hillOutline(c, h, 1.03, r * 0.1, r * 0.16);
  c.fill();
  const body = c.createLinearGradient(x - r * 0.8, y - r * 0.9, x + r * 0.6, y + r * 0.9);
  body.addColorStop(0, col('cragLight', t)); body.addColorStop(0.45, col('crag', t)); body.addColorStop(1, col('cragShade', t));
  c.fillStyle = body; hillOutline(c, h); c.fill();
  crescent(c, h, 1, 0, 0, -K.shade, col('cragShade', t, K.shadeAlpha));
  // Ledges: each a smaller plateau towards the light, standing on a dark cliff band with short vertical streaks.
  let top = null;
  for (const k of K.ledges) {
    const ox = -r * (1 - k) * 0.18; const oy = -r * (1 - k) * 0.28; const lx = x + ox; const ly = y + oy; const lr = r * k;
    c.fillStyle = col('cragShade', t, 0.8); hillOutline(c, h, k, ox + lr * 0.03, oy + lr * K.cliff); c.fill();
    c.strokeStyle = col('cragShade', t); c.lineWidth = 1.4; c.beginPath();
    for (let q = 0; q < 7; q++) {
      const a = 0.15 * Math.PI + q / 6 * 0.7 * Math.PI; const e = hillReach(h, a) * k; const ex = lx + Math.cos(a) * e; const ey = ly + Math.sin(a) * e;
      c.moveTo(ex, ey + 2); c.lineTo(ex + 1, ey + lr * K.cliff * 0.8);
    }
    c.stroke();
    const face = c.createLinearGradient(lx - lr, ly - lr, lx + lr, ly + lr);
    face.addColorStop(0, col('cragLight', t)); face.addColorStop(1, col('crag', t));
    c.fillStyle = face; hillOutline(c, h, k, ox, oy); c.fill();
    crescent(c, h, k, ox, oy, K.rim, col('cragLight', t, 0.7));
    top = [lx, ly, lr];
  }
  // Cracks: short zigzags across the rock.
  c.strokeStyle = col('cragShade', t, 0.85); c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath();
  for (let q = 0; q < K.cracks; q++) {
    const a = rnd(i, 90 + q) * TAU; const d = hillReach(h, a) * (0.3 + rnd(i, 95 + q) * 0.5);
    let cx = x + Math.cos(a) * d; let cy = y + Math.sin(a) * d;
    c.moveTo(cx, cy);
    for (let z = 0; z < 3; z++) { cx += (z % 2 ? 4 : -3) + (rnd(q, z) - 0.5) * 4; cy += 5; c.lineTo(cx, cy); }
  }
  c.stroke();
  // Boulders on the rim, grass and flowers in the gaps.
  for (let q = 0; q < K.boulders; q++) {
    const a = (q + rnd(i, 100 + q) * 0.6) / K.boulders * TAU;
    const e = hillReach(h, a) * 0.86;
    boulder(c, x + Math.cos(a) * e, y + Math.sin(a) * e, r * (0.07 + rnd(i, 110 + q) * 0.05), t);
  }
  for (let q = 0; q < 8; q++) {
    const a = rnd(i * 31 + q, 1) * TAU; const d = hillReach(h, a) * (0.3 + rnd(i * 31 + q, 2) * 0.55);
    const fx = x + Math.cos(a) * d; const fy = y + Math.sin(a) * d;
    if (q % 2) tuft(c, fx, fy, 5);
    else for (let f = 0; f < 3; f++) oval(c, fx + (f - 1) * 4, fy + (f % 2) * 3, 2, 1.6, col('flower', t, 0.9));
  }
  if (!snowy) return;
  // Snow lies on the top ledge (towards the light) and in a few hollows, with a soft blue edge.
  const [tx, ty, tr] = top;
  for (const [dx, dy, k, seed] of K.snow) {
    const sx = tx + dx * tr; const sy = ty + dy * tr; const sr = tr * k;
    c.fillStyle = col('cragShade', t, 0.45); blob(c, sx + 1.5, sy + 2.5, sr, i + seed); c.fill();
    const snow = c.createLinearGradient(sx - sr, sy - sr, sx + sr, sy + sr);
    snow.addColorStop(0, col('snow', t)); snow.addColorStop(1, col('cragLight', t));
    c.fillStyle = snow; blob(c, sx, sy, sr, i + seed); c.fill();
  }
}

/** Loose scree: a grey patch with small stones. */
function scree(c, x, y, r, t, i) {
  oval(c, x, y, r, r * 0.55, col('scree', t, 0.45), rnd(i, 4) * 3);
  for (let k = 0; k < 10; k++) {
    const sx = x + (rnd(i * 17 + k, 1) - 0.5) * r * 1.6; const sy = y + (rnd(i * 17 + k, 2) - 0.5) * r * 0.9;
    const s = 2 + rnd(i * 17 + k, 3) * 3;
    oval(c, sx + 1, sy + 1, s, s * 0.7, col('rockShade', t, 0.6));
    oval(c, sx, sy, s, s * 0.7, col(k % 3 ? 'rock' : 'rockLight', t));
  }
}

/** A mountain brook: stones on both banks and in the water, white foam where it runs fast. */
function brookStones(c, river, t) {
  const { pts, width } = river;
  let j = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    for (let d = 8; d < len; d += 16, j++) {
      const x = ax + ux * d; const y = ay + uy * d;
      const across = (rnd(j, 1) - 0.5) * width * 0.6;
      if (rnd(j, 2) < 0.45) {
        c.strokeStyle = col('foam', t, 0.75); c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - uy * across - ux * 5, y + ux * across - uy * 5); c.lineTo(x - uy * across + ux * 5, y + ux * across + uy * 5); c.stroke();
      } else if (rnd(j, 3) < 0.35) {
        boulder(c, x - uy * across, y + ux * across, 3 + rnd(j, 4) * 2.5, t);
      }
      const side = rnd(j, 5) < 0.5 ? -1 : 1; const off = width / 2 + 4 + rnd(j, 6) * 5;
      if (rnd(j, 7) < 0.55) boulder(c, x - uy * off * side, y + ux * off * side, 4 + rnd(j, 8) * 4, t);
    }
  }
}

/** Low stones along both edges of a pass road; they make the bends read as a mountain road. */
function passKerbs(c, road, t) {
  let j = 0;
  for (let i = 1; i < road.length; i++) {
    const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    for (let d = 6; d < len; d += 19, j++) {
      for (const side of [-1, 1]) {
        if (rnd(j, side + 2) < 0.3) continue;
        boulder(c, ax + ux * d - uy * 19 * side, ay + uy * d + ux * 19 * side, 3.2 + rnd(j, side + 5) * 1.6, t);
      }
    }
  }
}

/** Reeds and pebbles along both banks of the river. */
function riverBanks(c, river, t) {
  const { pts, width } = river;
  let j = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]; const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    for (let d = 10; d < len; d += 22, j++) {
      if (rnd(j, 3) < 0.4) continue;
      const side = rnd(j, 4) < 0.5 ? -1 : 1; const off = width / 2 + 5 + rnd(j, 5) * 6;
      const x = ax + ux * d - uy * off * side; const y = ay + uy * d + ux * off * side;
      if (rnd(j, 6) < 0.3) { boulder(c, x, y, 4 + rnd(j, 7) * 3, t); continue; }
      c.strokeStyle = col(rnd(j, 8) < 0.5 ? 'tuft' : 'pine', t, 0.9); c.lineWidth = 1.8;
      c.beginPath();
      for (let k = -1; k <= 1; k++) { c.moveTo(x + k * 3, y + 2); c.quadraticCurveTo(x + k * 4, y - 6, x + k * 6 + 1, y - 12 - (k ? 0 : 4)); }
      c.stroke();
      if (rnd(j, 9) < 0.35) oval(c, x + 1, y - 15, 1.6, 3.2, col('trunk', t));
    }
  }
}

/** NK-187/NK-188: the stones of rock field (or gold vein, with its own F and reach) k = [x, y, r] (seed i) as [x, y, size], back to front: big stones along the long axis
 *  (the direction of the longest reach), smaller ones towards its tips, pebbles near the rim. All inside the field's edge. */
export function rockField(k, i, F = THEME.rockField, reach = rockReach) {
  const [x, y, r] = k;
  let a = 0;
  for (let n = 1; n < 36; n++) if (reach(k, n / 36 * TAU) > reach(k, a)) a = n / 36 * TAU;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const [far, back] = [reach(k, a), reach(k, a + Math.PI)];
  const out = [];
  for (let n = 0; n < F.stones; n++) {
    const f = n / (F.stones - 1) * 2 - 1; // −1 back … 1 front tip
    const along = f * (f < 0 ? back : far) * F.along; const side = (rnd(i, 400 + n) - 0.5) * 2 * F.side * r;
    const size = r * (F.big - (F.big - F.small) * Math.abs(f)) * (0.85 + rnd(i, 420 + n) * 0.3);
    out.push([x + ux * along - uy * side, y + uy * along + ux * side, size]);
  }
  for (let n = 0; n < F.pebbles; n++) {
    const b = rnd(i, 440 + n) * TAU; const d = reach(k, b) * (F.rim[0] + rnd(i, 460 + n) * (F.rim[1] - F.rim[0]));
    out.push([x + Math.cos(b) * d, y + Math.sin(b) * d, F.pebble[0] + rnd(i, 480 + n) * (F.pebble[1] - F.pebble[0])]);
  }
  return out.sort((p, q) => p[1] - q[1]);
}

/** NK-187: a rock field – a soft shadow, a scree floor in the field's shape (so the player sees where the rock ends),
 *  a lighter patch towards the light, then the stones back to front. */
function paintRockField(c, k, i, t) {
  const F = THEME.rockField; const r = k[2];
  c.fillStyle = col('rockShade', t, F.shadowAlpha);
  rockOutline(c, k, 1.03, r * 0.05, r * 0.1); c.fill();
  c.fillStyle = col('dirt', t, F.floorAlpha);
  rockOutline(c, k); c.fill();
  c.fillStyle = col('rock', t, F.screeAlpha);
  rockOutline(c, k, 0.92); c.fill();
  c.fillStyle = col('rockLight', t, F.litAlpha);
  rockOutline(c, k, 0.6, -r * 0.12, -r * 0.16); c.fill();
  for (const [x, y, s] of rockField(k, i)) boulder(c, x, y, s, t);
}

/** NK-188: a gold vein – the same outcrop as a rock field (floor in the vein's long shape, stones along its axis),
 *  but darker stone with gold seams across the stones, gold nuggets in the scree and a few glints towards the light.
 *  The player reads at once: here is the gold, the mine goes next to it. */
function paintOreVein(c, o, i, t) {
  const V = THEME.oreVein; const r = o[2];
  c.fillStyle = col('rockShade', t, V.shadowAlpha);
  oreOutline(c, o, 1.04, r * 0.06, r * 0.12); c.fill();
  c.fillStyle = col('dirt', t, V.floorAlpha);
  oreOutline(c, o); c.fill();
  c.fillStyle = col('rockShade', t, V.screeAlpha);
  oreOutline(c, o, 0.88); c.fill();
  // Gold dust in the scree: a warm glow inside the seam, brightest towards the light.
  c.fillStyle = col('ore', t, V.dustAlpha);
  oreOutline(c, o, 0.55, -r * 0.1, -r * 0.12); c.fill();
  const stones = rockField(o, i + 700, V, oreReach);
  for (const [x, y, s] of stones) {
    boulder(c, x, y, s, t);
    // A gold seam across the stone's top: a short zigzag from the upper left down to the right.
    const seed = Math.floor(rnd(x, y) * 1000);
    c.strokeStyle = col('ore', t); c.lineWidth = Math.max(1.2, s * V.seam); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x - s * 0.55, y - s * (0.3 + rnd(seed, 1) * 0.15));
    c.lineTo(x - s * 0.15, y - s * (0.05 + rnd(seed, 2) * 0.2));
    c.lineTo(x + s * 0.2, y - s * (0.3 + rnd(seed, 3) * 0.15));
    c.lineTo(x + s * 0.5, y - s * 0.02);
    c.stroke();
    c.lineJoin = 'miter';
  }
  for (let n = 0; n < V.nuggets; n++) {
    const a = rnd(i, 740 + n) * TAU; const d = oreReach(o, a) * (0.35 + rnd(i, 760 + n) * 0.5);
    const x = o[0] + Math.cos(a) * d; const y = o[1] + Math.sin(a) * d; const s = V.nugget[0] + rnd(i, 780 + n) * (V.nugget[1] - V.nugget[0]);
    oval(c, x + s * 0.3, y + s * 0.45, s, s * 0.45, col('rockShade', t, 0.6));
    oval(c, x, y, s, s * 0.75, col('ore', t));
    oval(c, x - s * 0.3, y - s * 0.3, s * 0.4, s * 0.3, col('oreLight', t));
  }
  // Glints: small four-point stars on the lit side (only by day; at night the gold stays dull).
  c.fillStyle = col('oreLight', t, 1 - t);
  for (let n = 0; n < V.glints; n++) {
    const a = Math.PI * (1.05 + rnd(i, 800 + n) * 0.6); const d = oreReach(o, a) * (0.2 + rnd(i, 820 + n) * 0.45);
    const x = o[0] + Math.cos(a) * d; const y = o[1] + Math.sin(a) * d - V.glintLift; const g = V.glint;
    c.beginPath();
    c.moveTo(x, y - g); c.lineTo(x + g * 0.22, y - g * 0.22); c.lineTo(x + g, y); c.lineTo(x + g * 0.22, y + g * 0.22);
    c.lineTo(x, y + g); c.lineTo(x - g * 0.22, y + g * 0.22); c.lineTo(x - g, y); c.lineTo(x - g * 0.22, y - g * 0.22);
    c.closePath(); c.fill();
  }
}

/** NK-168: outline of a stone of size s around (x, y): `n` corners on a squat ellipse with uneven radii and a flat foot.
 *  Returns a flat list [x0, y0, x1, y1, …]; the same stone (seed) always has the same shape. */
export function rockShape(x, y, s, seed) {
  const R = THEME.rock;
  const out = [];
  for (let i = 0; i < R.corners; i++) {
    const a = (i + (rnd(seed, i) - 0.5) * 0.5) / R.corners * TAU - Math.PI / 2;
    const r = s * (R.round[0] + rnd(seed, i + 20) * (R.round[1] - R.round[0]));
    out.push(x + Math.cos(a) * r, y + Math.min(Math.sin(a) * r * R.squash, s * R.foot));
  }
  return out;
}

/** Fills the polygon `pts` scaled by k towards (cx, cy); round joins soften the corners like a painted stone. */
function facet(c, pts, cx, cy, k, color, soft) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const px = cx + (pts[i] - cx) * k; const py = cy + (pts[i + 1] - cy) * k;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath();
  c.fillStyle = color; c.fill();
  if (soft > 0) { c.strokeStyle = color; c.lineWidth = soft; c.stroke(); }
}

/** A stone with facets: dark body, lit top face shifted to the light (upper left), a bright facet, a crack, moss. */
function boulder(c, x, y, s, t) {
  const R = THEME.rock;
  const seed = Math.floor(rnd(x, y) * 1000);
  oval(c, x + s * 0.22, y + s * 0.5, s * 1.08, s * 0.4, col('rockShade', t, 0.45));
  const pts = rockShape(x, y, s, seed);
  c.lineJoin = 'round';
  const soft = s * R.soft;
  facet(c, pts, x, y, 1, col('rockShade', t), soft);
  const [tx, ty] = R.top;
  facet(c, pts, x + s * tx, y + s * ty, R.topScale, col('rock', t), soft * 0.7);
  const [lx, ly] = R.lit;
  facet(c, pts, x + s * lx, y + s * ly, R.litScale, col('rockLight', t, 0.85), 0);
  if (s > R.crackFrom) {
    // A short crack from the top edge into the face.
    const i = 2 * (1 + (seed % (R.corners - 2)));
    c.strokeStyle = col('rockShade', t, 0.8); c.lineWidth = Math.max(0.8, s * 0.07); c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + s * tx + (pts[i] - x) * R.topScale, y + s * ty + (pts[i + 1] - y) * R.topScale);
    c.lineTo(x + (pts[i] - x) * 0.25 + s * 0.08, y + (pts[i + 1] - y) * 0.25 + s * 0.05);
    c.stroke();
  }
  c.lineJoin = 'miter';
  // Moss on the shady top of every other stone.
  if (rnd(x, y) < 0.45 && s > 5) oval(c, x + s * 0.18, y - s * 0.38, s * 0.42, s * 0.16, col('moss', t, 0.8), 0.3);
}

/** Grass clumps are collected and drawn in three batched passes (root, blades, light blade): cheap to repaint. */
const clumps = [];
function tuft(c, x, y, s) { clumps.push(x, y, s); }
/** Five curved blades over a dark root, one light blade towards the sun, for every collected clump. */
function flushTufts(c, t, key = 'tuft') {
  const n = clumps.length;
  c.lineCap = 'round';
  c.fillStyle = col('meadowDark', t, 0.55); c.beginPath();
  for (let i = 0; i < n; i += 3) {
    const x = clumps[i] + clumps[i + 2] * 0.2; const y = clumps[i + 1] + clumps[i + 2] * 0.25; const s = clumps[i + 2];
    c.moveTo(x + s * 0.9, y); c.ellipse(x, y, s * 0.9, s * 0.3, 0, 0, TAU);
  }
  c.fill();
  c.strokeStyle = col(key, t, 0.9); c.lineWidth = 1.7; c.beginPath();
  for (let i = 0; i < n; i += 3) {
    const x = clumps[i]; const y = clumps[i + 1]; const s = clumps[i + 2];
    for (let k = -2; k <= 2; k++) {
      c.moveTo(x + k * s * 0.22, y + s * 0.2);
      c.quadraticCurveTo(x + k * s * 0.3, y - s * 0.5, x + k * s * 0.62, y - s * (1.35 - Math.abs(k) * 0.28));
    }
  }
  c.stroke();
  c.strokeStyle = col('hillLight', t, 0.75); c.lineWidth = 1.1; c.beginPath();
  for (let i = 0; i < n; i += 3) {
    const x = clumps[i]; const y = clumps[i + 1]; const s = clumps[i + 2];
    c.moveTo(x - s * 0.1, y + s * 0.1); c.quadraticCurveTo(x - s * 0.2, y - s * 0.5, x - s * 0.5, y - s * 1.05);
  }
  c.stroke();
  clumps.length = 0;
}

/** A round bush of three leafy lobes, light from the top left. */
function bush(c, x, y, s, t) {
  oval(c, x + s * 0.3, y + s * 0.4, s * 1.1, s * 0.4, col('hillShade', t, 0.5));
  for (const [dx, dy, k] of [[-0.55, 0, 0.6], [0.5, 0.05, 0.62], [0, -0.3, 0.75]]) oval(c, x + dx * s, y + dy * s, s * k, s * k * 0.85, col('leafDark', t));
  oval(c, x - s * 0.3, y - s * 0.35, s * 0.42, s * 0.32, col('leaf', t), -0.3);
  oval(c, x + s * 0.2, y - s * 0.5, s * 0.3, s * 0.22, col('leaf', t, 0.8));
}

/** A tiny red-capped mushroom with white dots (picture-book forest floor). */
function mushroom(c, x, y, t) {
  c.fillStyle = col('smoke', t); c.fillRect(x - 1, y - 3, 2, 4);
  c.fillStyle = col('cap', t);
  c.beginPath(); c.ellipse(x, y - 3, 3.6, 2.6, 0, Math.PI, TAU); c.fill();
  oval(c, x - 1.3, y - 4.3, 0.7, 0.6, col('smoke', t)); oval(c, x + 1.2, y - 3.9, 0.6, 0.5, col('smoke', t));
}

/** A tree. Leafy crowns are lobed clouds (dark body, light lobes top left); pines are three tiers with a sunny side. */
function tree(c, x, y, s, t, pine, swaying = false) {
  oval(c, x + s * 0.35, y + s * 0.55, s * 0.95, s * 0.38, col('hillShade', t, 0.5));
  c.fillStyle = col('trunk', t);
  c.fillRect(x - s * 0.1, y, s * 0.2, s * 0.55);
  if (pine) {
    for (let k = 0; k < 3; k++) {
      const w = s * (0.85 - k * 0.2); const top = y - s * (0.6 + k * 0.55);
      c.fillStyle = col('pine', t);
      c.beginPath(); c.moveTo(x, top - s * 0.55); c.lineTo(x + w, top + s * 0.55); c.quadraticCurveTo(x, top + s * 0.75, x - w, top + s * 0.55); c.closePath(); c.fill();
      c.fillStyle = col('leaf', t, 0.3);
      c.beginPath(); c.moveTo(x, top - s * 0.55); c.lineTo(x - w, top + s * 0.55); c.lineTo(x - w * 0.2, top + s * 0.5); c.closePath(); c.fill();
    }
    return;
  }
  for (const [dx, dy, k] of [[-0.5, -0.3, 0.6], [0.5, -0.3, 0.6], [0, -0.85, 0.65], [0, -0.35, 0.8]]) {
    oval(c, x + dx * s, y + dy * s, s * k, s * k * 0.9, col('leafDark', t));
  }
  if (!swaying) lightCrown(c, x, y, s, t, rnd(x, y) < THEME.forest.blossom);
}

/** The sunlit top of a leaf tree (and its blossoms). In the game it sways with the wind (`drawForestWind`). */
function lightCrown(c, x, y, s, t, blossom) {
  oval(c, x - s * 0.3, y - s * 0.75, s * 0.45, s * 0.38, col('leaf', t), -0.3);
  oval(c, x + s * 0.1, y - s * 1.05, s * 0.32, s * 0.26, col('leaf', t, 0.9));
  oval(c, x - s * 0.55, y - s * 0.4, s * 0.28, s * 0.24, col('leaf', t, 0.7));
  oval(c, x - s * 0.4, y - s * 0.9, s * 0.16, s * 0.12, col('hillLight', t, 0.8), -0.3);
  // Some trees carry blossoms or fruit (the map's flower colour).
  if (blossom) for (let k = 0; k < 4; k++) oval(c, x + (rnd(s, k) - 0.5) * s, y - s * (0.4 + rnd(s, k + 4) * 0.6), 1.4, 1.2, col('blossom', t));
}

function bridge(c, x, y, ux, uy, length, t) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(uy, ux));
  c.fillStyle = col('bridgeDark', t);
  c.fillRect(-length / 2, -19, length, 38);
  c.fillStyle = col('bridge', t);
  c.fillRect(-length / 2, -16, length, 32);
  c.strokeStyle = col('bridgeDark', t, 0.7);
  c.lineWidth = 1.5;
  for (let k = -length / 2 + 6; k < length / 2; k += 7) { c.beginPath(); c.moveTo(k, -16); c.lineTo(k, 16); c.stroke(); }
  c.fillStyle = col('bridgeDark', t);
  c.fillRect(-length / 2, -20, length, 4); c.fillRect(-length / 2, 16, length, 4);
  c.restore();
}

/** Fine grain on the meadow: tiny light and dark specks, so the ground reads as grass, not as a flat colour. */
function meadowGrain(c, b, t) {
  for (const [key, k] of [['meadowLight', 0.55], ['meadowDark', 0.45], ['tuft', 0.35]]) {
    c.fillStyle = col(key, t, k);
    for (let i = 0; i < 1400; i++) {
      const x = b.x + rnd(i, k * 40) * b.w; const y = b.y + rnd(i, k * 40 + 1) * b.h;
      c.fillRect(x, y, 2 + (i % 3), 1.5);
    }
  }
  // Clover: small clusters of darker leaves.
  c.fillStyle = col('meadowDark', t, 0.55); c.beginPath();
  for (let i = 0; i < 160; i++) {
    const x = b.x + rnd(i, 61) * b.w; const y = b.y + rnd(i, 62) * b.h;
    for (let k = 0; k < 5; k++) {
      const cx = x + (rnd(i, k + 63) - 0.5) * 16; const cy = y + (rnd(i, k + 69) - 0.5) * 10;
      c.moveTo(cx + 2.4, cy); c.arc(cx, cy, 2.4, 0, TAU);
    }
  }
  c.fill();
}

/** A bare patch of earth with a few pebbles and a clump at its edge. */
function dirtPatch(c, x, y, t, i) {
  oval(c, x, y, 16 + rnd(i, 31) * 10, 7 + rnd(i, 32) * 4, col('dirt', t, 0.6), rnd(i, 33) - 0.5);
  oval(c, x - 3, y - 1, 9, 3.5, col('dirtLight', t, 0.5));
  for (let k = 0; k < 3; k++) oval(c, x + (rnd(i, k + 34) - 0.5) * 22, y + (rnd(i, k + 37) - 0.5) * 8, 1.8, 1.3, col('rock', t));
  tuft(c, x + 14, y + 4, 5);
}

/** Points shifted sideways from a polyline [[x, y], ...] (positive = left of the direction). */
function offsetLine(pts, off) {
  return pts.map(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)]; const [bx, by] = pts[Math.min(pts.length - 1, i + 1)];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    return [x + (by - ay) / l * off, y - (bx - ax) / l * off];
  });
}

/** Wheel ruts and a ragged edge (earth bulges, grass reaching in, pebbles) along one road. */
function earthRoad(c, road, T, t, pal) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  let j = 0;
  for (let i = 1; i < road.length; i++) {
    const [ax, ay] = road[i - 1]; const [bx, by] = road[i];
    const len = Math.hypot(bx - ax, by - ay); const ux = (bx - ax) / len; const uy = (by - ay) / len;
    const rot = Math.atan2(uy, ux);
    for (let d = 4; d < len; d += 9, j++) {
      const side = rnd(j, 41) < 0.5 ? -1 : 1;
      const x = ax + ux * d; const y = ay + uy * d;
      const ex = x - uy * 15 * side; const ey = y + ux * 15 * side;
      if (groundAt(T, ex, ey) === 'water') continue;
      const roll = rnd(j, 42);
      // The edge wanders: earth bulges out, grass bites in.
      if (roll < 0.22) oval(c, ex - uy * 1.5 * side, ey + ux * 1.5 * side, 12 + rnd(j, 43) * 14, 3 + rnd(j, 45) * 2.5, pal.roadEdge, rot);
      else if (roll < 0.36) oval(c, ex - uy * side, ey + ux * side, 9 + rnd(j, 43) * 8, 3, col('meadow', t), rot);
      else if (roll < 0.5) tuft(c, ex + uy * 2 * side, ey - ux * 2 * side, 4 + rnd(j, 44) * 3);
      else if (roll < 0.62) oval(c, x - uy * (4 + rnd(j, 46) * 6) * side, y + ux * (4 + rnd(j, 46) * 6) * side, 1.8, 1.3, col('rock', t));
    }
  }
  // Two broken wheel ruts.
  c.strokeStyle = col('rut', t, 0.32); c.lineWidth = 3.5;
  c.setLineDash([140, 10, 70, 16]);
  for (const side of [-7, 7]) { smoothPath(c, offsetLine(road, side)); c.stroke(); }
  c.setLineDash([]);
}

/** Paints the static terrain of a terrain map into the offscreen layer. */
let liveCrowns = false;
/** Paints the grown terrain. With `live` the leaf trees leave out their light crown: `drawForestWind` draws it per frame. */
export function paintLandscape(c, state, T, b, t, pal, live = false) {
  useLook(T);
  liveCrowns = live;
  const alpine = T.look === 'alpine';
  c.fillStyle = col('meadow', t);
  c.fillRect(b.x, b.y, b.w, b.h);
  // Soft patches of light and dark grass that fade out at the edge (no hard discs that read as hills).
  for (let i = 0; i < 150; i++) {
    const x = b.x + rnd(i, 1) * b.w; const y = b.y + rnd(i, 2) * b.h;
    const key = i % 3 ? 'meadowLight' : 'meadowDark';
    const wash = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, col(key, t, 0.4)); wash.addColorStop(0.55, col(key, t, 0.26)); wash.addColorStop(1, col(key, t, 0));
    c.save();
    c.translate(x, y); c.rotate(rnd(i, 5) * 3); c.scale(60 + rnd(i, 3) * 150, 30 + rnd(i, 4) * 70);
    c.fillStyle = wash;
    c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
    c.restore();
  }
  meadowGrain(c, b, t);
  const moor = T.look === 'moor';
  const winter = T.look === 'winter';
  if (moor) paintPeat(c, T, t);
  if (alpine) for (let i = 0; i < 60; i++) scree(c, b.x + rnd(i, 21) * b.w, b.y + rnd(i, 22) * b.h, 26 + rnd(i, 23) * 34, t, i);
  T.mountains.forEach((m, i) => mountain(c, m, t, i));
  const highest = Math.max(...T.hills.map((h) => h[2]));
  T.hills.forEach((h, i) => (alpine ? crag(c, h, t, i + 1, h[2] >= highest) : winter ? snowHill(c, h, t, i + 1) : hill(c, h, t, i + 1)));

  // The river with bank, water and a light middle.
  const { river } = T;
  c.lineCap = 'round'; c.lineJoin = 'round';
  smoothPath(c, river.pts);
  if (river.sea) {
    paintCoast(c, river, t);
  } else {
    c.strokeStyle = col('bank', t); c.lineWidth = river.width + 14; c.stroke();
    if (winter) paintIce(c, river, t);
    else {
      c.strokeStyle = col('water', t); c.lineWidth = river.width; c.stroke();
      c.strokeStyle = col('waterLight', t, 0.35); c.lineWidth = river.width * 0.3; c.stroke();
    }
    if (alpine) brookStones(c, river, t);
    else riverBanks(c, river, t);
  }

  // Roads: earth tracks with ragged grass edges, two wheel ruts and a green hump in the middle.
  const roads = state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
  for (const [width, color] of [[34, pal.roadEdge], [28, pal.road]]) {
    c.strokeStyle = color; c.lineWidth = width;
    for (const road of roads) { smoothPath(c, road); c.stroke(); }
  }
  for (const road of roads) earthRoad(c, road, T, t, pal);
  if (moor) paintBoardwalks(c, T, t, roads);
  if (winter) paintSnowRoads(c, T, t, roads);
  if (alpine) for (const road of roads) passKerbs(c, road, t);
  // A bridge where a road crosses the river; Weidenfurt has a gravel ford instead (NK-149), and a late road
  // over the frozen brook walks on the ice (NK-150).
  roads.forEach((road, k) => {
    const crossing = iceRoad(T, state.paths[k]) ? paintIceCrossing : T.look === 'ford' ? paintFord : bridge;
    for (const [x, y, ux, uy] of roadCrossings(river.pts, [road])) crossing(c, x, y, ux, uy, river.bridgeWidth, t, river);
  });

  // NK-170: calm in the middle, detail at the edges – clumps along wood, brook, hill foot, road and rocks,
  // flowers in a few patches (meadowSpots).
  const reach = T.buildRadius * 2.4;
  const spots = meadowSpots(T, roads, reach, !alpine && !winter);
  for (const [x, y, s] of spots.tufts) tuft(c, x, y, s);
  spots.dirt.forEach(([x, y], i) => dirtPatch(c, x, y, t, i));
  for (const [x, y, k] of spots.flowers) oval(c, x, y, 2.4, 1.8, col(k ? 'flower' : 'blossom', t, 0.9));

  flushTufts(c, t);
  if (T.look === 'heath') heathCover(c, T, t, roads, reach);
  if (moor) paintMoor(c, T, t, roads, reach);
  if (winter) paintFrostCover(c, T, t, roads, reach);
  if (T.look === 'autumn') paintLeafCover(c, T, t, roads, reach);
  if (T.look === 'ford') paintWillows(c, T, t, roads, reach);

  T.rocks.forEach((k, i) => paintRockField(c, k, i, t));
  (T.ore ?? []).forEach((o, i) => paintOreVein(c, o, i, t));

  // Forests: a shady floor, then trees in natural clumps and a rim of bushes, ferns and mushrooms, back to front.
  T.forests.forEach((f) => {
    c.fillStyle = col('hillShade', t, 0.38);
    forestOutline(c, f, 1.04, f[2] * 0.04, f[2] * 0.08);
    c.fill();
  });
  for (const [x, y, s, kind, sway] of forestPlants(state, T)) {
    if (kind === 'bush') bush(c, x, y, s, t);
    else if (kind === 'fern') { tuft(c, x, y, s); flushTufts(c, t, 'pine'); }
    else if (kind === 'mushroom') { mushroom(c, x, y, t); mushroom(c, x + 5, y + 2, t); }
    else tree(c, x, y, s, t, kind, liveCrowns && sway > 0);
  }
}

/** NK-170: distance from (x, y) to the nearest edge in the land – wood rim, brook bank, hill foot, rock, pool, road edge. */
export function edgeGap(T, roads, x, y) {
  const M = THEME.meadowCalm;
  let d = Math.abs(distToPolyline(T.river.pts, x, y) - T.river.width / 2 - M.bank);
  for (const p of T.pools ?? []) d = Math.min(d, Math.abs(poolGap([p], x, y)));
  for (const k of T.rocks) d = Math.min(d, Math.abs(rockGap([k], x, y)));
  for (const f of T.forests) d = Math.min(d, Math.abs(forestGap([f], x, y)));
  for (const h of T.hills) d = Math.min(d, Math.abs(hillGap([h], x, y)));
  for (const road of roads) d = Math.min(d, Math.abs(distToPolyline(road, x, y) - M.roadEdge));
  return d;
}

/** NK-170 (Art 15.12.): where grass clumps, bare patches and flowers go. Same clump count as the old even scatter,
 *  but `edgeShare` of them in a band along the edges (edgeGap < band) and at most one per `cell` on open meadow;
 *  flowers in patches of 6–12 blossoms, at most one per `patchCell`. `hillTufts` adds the clumps the hills used to carry on their top.
 *  Returns { tufts: [[x, y, s]], dirt: [[x, y]], flowers: [[x, y, colourKey]] } (render-only, deterministic). */
export function meadowSpots(T, roads, reach, hillTufts = false) {
  const M = THEME.meadowCalm;
  const nearRoad = (x, y, clear) => roads.some((road) => distToPolyline(road, x, y) < clear);
  const free = (x, y) => groundAt(T, x, y) === 'meadow' && !nearRoad(x, y, M.clearRoad);
  const at = (i, k) => [(rnd(i, k) * 2 - 1) * reach, (rnd(i, k + 1) * 2 - 1) * reach];
  // The old count: every third of 900 throws on open grass or a hill, every 29th a bare patch.
  let count = hillTufts ? T.hills.length * 5 : 0; let dirtCount = 0;
  for (let i = 0; i < 900; i++) {
    const [x, y] = [(rnd(i, 7) * 2 - 1) * reach, (rnd(i, 8) * 2 - 1) * reach];
    const g = groundAt(T, x, y);
    if ((g !== 'meadow' && g !== 'hill') || nearRoad(x, y, M.clearRoad)) continue;
    if (i % 3 === 0) count++;
    else if (i % 29 === 1) dirtCount++;
  }
  const tufts = []; const dirt = []; const flowers = [];
  // Open meadow first: one clump per cell at most, and only up to the share left over by the edges.
  const cells = new Set();
  const openGoal = count - Math.round(count * M.edgeShare);
  for (let i = 0; tufts.length < openGoal && i < count * 4; i++) {
    const [x, y] = at(i, 91);
    const cell = `${Math.floor(x / M.cell)},${Math.floor(y / M.cell)}`;
    if (cells.has(cell) || !free(x, y) || edgeGap(T, roads, x, y) < M.band) continue;
    cells.add(cell); tufts.push([x, y, 5 + rnd(i, 93) * 3]);
  }
  // The edges take the rest, so the count stays the same; bare patches sit there too.
  for (let i = 0; (tufts.length < count || dirt.length < dirtCount) && i < M.tries; i++) {
    const [x, y] = at(i, 101);
    if (!free(x, y) || edgeGap(T, roads, x, y) >= M.band) continue;
    if (tufts.length < count) tufts.push([x, y, 5 + rnd(i, 103) * 3]);
    else dirt.push([x, y]);
  }
  // Flowers in patches: at most one per patch cell (spread evenly), kept apart from each other.
  const patches = [];
  const n0 = Math.ceil(reach / M.patchCell);
  for (let gx = -n0; gx < n0; gx++) for (let gy = -n0; gy < n0; gy++) for (let k = 0; k < M.patchTries; k++) {
    const i = (gx + 50) * 1000 + (gy + 50) * 10 + k;
    const x = (gx + rnd(i, 111)) * M.patchCell; const y = (gy + rnd(i, 112)) * M.patchCell;
    if (Math.abs(x) > reach || Math.abs(y) > reach || !free(x, y)) continue;
    if (patches.some(([px, py]) => Math.hypot(px - x, py - y) < M.patchGap)) continue;
    patches.push([x, y]);
    const n = M.blossoms[0] + Math.floor(rnd(i, 113) * (M.blossoms[1] - M.blossoms[0] + 1));
    const main = patches.length % 2;
    for (let k = 0; k < n; k++) {
      const a = rnd(i * 13 + k, 115) * TAU; const d = Math.sqrt(rnd(i * 13 + k, 116)) * M.patchR;
      const fx = x + Math.cos(a) * d; const fy = y + Math.sin(a) * d * 0.6;
      flowers.push([fx, fy, k % 4 === 3 ? 1 - main : main]);
    }
    break;
  }
  return { tufts, dirt, flowers };
}

/** NK-143: where the heath's cover grows – heather mounds [x, y, r] on open ground (flat, also under the village),
 *  gorse and birches [x, y, size] only beyond the largest village ground and off the roads. `roads` as [[x, y], ...]. */
export function heathSpots(T, roads, reach) {
  const H = THEME.heath;
  const open = (x, y, clear) => (groundAt(T, x, y) === 'meadow' || groundAt(T, x, y) === 'hill')
    && !roads.some((road) => distToPolyline(road, x, y) < clear);
  const outside = (x, y, margin = H.villageMargin) => Math.hypot(x, y) > T.buildRadius + CONFIG.castle.stages.at(-1).ground + margin;
  const spots = { patches: [], gorse: [], birches: [] };
  const at = (i, k) => [(rnd(i, k) * 2 - 1) * reach, (rnd(i, k + 1) * 2 - 1) * reach];
  for (let i = 0; i < H.patches; i++) {
    const [x, y] = at(i, 61); const r = H.patchR[0] + rnd(i, 63) * (H.patchR[1] - H.patchR[0]);
    if (open(x, y, H.clearRoad + r * 0.5)) spots.patches.push([x, y, r]);
  }
  for (let i = 0; i < H.gorse; i++) {
    const [x, y] = at(i, 71);
    if (outside(x, y, H.gorseMargin) && open(x, y, H.clearRoad)) spots.gorse.push([x, y, H.gorseSize[0] + rnd(i, 73) * (H.gorseSize[1] - H.gorseSize[0])]);
  }
  for (let i = 0; i < H.birches; i++) {
    const [x, y] = at(i, 81);
    if (outside(x, y) && open(x, y, H.clearRoad + 10)) spots.birches.push([x, y, 15 + rnd(i, 83) * 8]);
  }
  return spots;
}

/** NK-143: the heath's own face – heather in low purple mounds, gorse in bloom, lone birches (see heathSpots). */
function heathCover(c, T, t, roads, reach) {
  const H = THEME.heath;
  const { patches, gorse, birches } = heathSpots(T, roads, reach);
  patches.forEach(([x, y, r], i) => {
    // A few overlapping low mounds (not one disc), each with a shadow foot.
    for (let m = 0; m < H.mounds; m++) {
      const mx = x + (rnd(i * 7 + m, 67) - 0.5) * r; const my = y + (rnd(i * 7 + m, 68) - 0.5) * r * 0.4;
      const mr = r * (0.35 + rnd(i * 7 + m, 69) * 0.3);
      oval(c, mx + mr * 0.15, my + mr * 0.2, mr, mr * 0.5, col('heatherStem', t, 0.3));
      oval(c, mx, my, mr * 0.9, mr * 0.45, col('heather', t, 0.35));
    }
    // Sprigs: small dark-and-light flower dots, denser in the middle of the mound.
    for (let k = 0; k < H.sprigs; k++) {
      const a = rnd(i * 31 + k, 65) * TAU; const d = Math.sqrt(rnd(i * 31 + k, 66)) * 0.75;
      const sx = x + Math.cos(a) * r * d; const sy = y + Math.sin(a) * r * 0.4 * d;
      oval(c, sx, sy + 1.2, 2.6, 1.6, col('heather', t));
      oval(c, sx - 0.6, sy - 0.4, 1.6, 1.1, col('heatherLight', t));
    }
  });
  gorse.forEach(([x, y, s], i) => {
    oval(c, x + s * 0.3, y + s * 0.45, s * 1.1, s * 0.4, col('hillShade', t, 0.5));
    oval(c, x, y, s, s * 0.72, col('gorseLeaf', t));
    oval(c, x - s * 0.25, y - s * 0.2, s * 0.6, s * 0.4, col('gorseLeaf', t, 0.6));
    for (let k = 0; k < H.gorseBloom; k++) oval(c, x + (rnd(i * 9 + k, 74) - 0.5) * s * 1.6, y + (rnd(i * 9 + k, 75) - 0.6) * s * 1.1, 2.6, 2, col('gorse', t));
  });
  for (const [x, y, s] of birches) {
    oval(c, x + s * 0.5, y + s * 0.15, s * 0.8, s * 0.25, col('hillShade', t, 0.45));
    c.fillStyle = col('bark', t); c.fillRect(x - 1.6, y - s * 1.5, 3.2, s * 1.5);
    for (let k = 1; k < 4; k++) { c.fillStyle = col('barkMark', t, 0.8); c.fillRect(x - 1.6, y - s * 0.38 * k, 2.2, 1.2); }
    oval(c, x + 1, y - s * 1.55, s * 0.55, s * 0.62, col('leafDark', t));
    oval(c, x - 2, y - s * 1.75, s * 0.42, s * 0.45, col('leaf', t));
    oval(c, x - 4, y - s * 1.9, s * 0.18, s * 0.15, col('hillLight', t, 0.8));
  }
}

let plantsKey = null;
let plants = [];
/** Every plant of the forests as [x, y, size, kind, sway] sorted back to front; kind is 'bush', 'fern', 'mushroom',
 *  true (a pine) or false (a leaf tree). `sway` > 0 (leaf trees near the village, fading out to `THEME.forest.swayReach`
 *  × build radius) = its light crown sways live (`drawForestWind`); the rest stays in the static picture. Cached per terrain. */
export function forestPlants(state, T) {
  if (plantsKey === T) return plants;
  plantsKey = T;
  plants = [];
  const alpine = T.look === 'alpine';
  const roads = state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
  T.forests.forEach((f, i) => {
    const [fx, fy, r] = f;
    if (!alpine) {
      for (let a = 0; a < TAU; a += 26 / r) {
        const j = i * 997 + Math.round(a * 100);
        const d = forestReach(f, a) + 4 + rnd(j, 1) * 14; const x = fx + Math.cos(a) * d; const y = fy + Math.sin(a) * d;
        const roll = rnd(j, 2);
        if (roads.some((road) => distToPolyline(road, x, y) < 22) || groundAt(T, x, y) === 'water') continue;
        plants.push([x, y, roll < 0.45 ? 7 + rnd(j, 3) * 4 : 5 + rnd(j, 3) * 2, roll < 0.45 ? 'bush' : roll < 0.85 ? 'fern' : 'mushroom']);
      }
    }
    // Trees on a staggered grid (no rows), in clumps: a slow wave makes big trees grow together
    // and leaves small glades where the shady floor shows with a fern or a mushroom.
    const G = THEME.forest;
    for (let gy = -r, row = 0; gy <= r; gy += 24, row++) {
      for (let gx = -r + (row % 2) * 13.5; gx <= r; gx += 27) {
        const j = i * 1000 + (gx + r) * 7 + gy;
        const x = fx + gx + (rnd(j, 1) - 0.5) * 18; const y = fy + gy + (rnd(j, 2) - 0.5) * 16;
        const reach = forestReach(f, Math.atan2(y - fy, x - fx));
        if (Math.hypot(x - fx, y - fy) > reach - 6 + rnd(j, 3) * 14) continue;
        if (alpine && rnd(j, 6) < 0.4) continue; // few, dark pines on the mountain
        const clump = Math.sin(x * G.wave + i * 1.7) * Math.cos(y * G.wave * 0.9 + i * 2.3);
        if (!alpine && clump > G.glade && Math.hypot(x - fx, y - fy) < reach * 0.8) {
          if (rnd(j, 7) < 0.5) plants.push([x, y, 6, rnd(j, 8) < 0.7 ? 'fern' : 'mushroom']);
          continue;
        }
        const pine = alpine || rnd(j, 5) < 0.35;
        const out = Math.hypot(x, y) / (T.buildRadius * G.swayReach);
        plants.push([x, y, (13 + rnd(j, 4) * 7) * (1 - clump * G.grow), pine, pine || out >= 1 ? 0 : 1 - out * out]);
      }
    }
  });
  plants.sort((a, b2) => a[1] - b2[1]);
  return plants;
}

// NK-136: the light crowns of the leaf trees sway with the same wind wave that runs over the corn and the fruit trees.
// One small picture per crown size, blossom and day/night (drawn like the static layers: day, then night on top).
const crowns = new Map();
const CROWN_RES = 2; // picture pixels per world unit
function crownSprite(T, s, blossom, t) {
  const size = Math.round(s);
  const key = `${T.look ?? ''}|${t}|${size}|${blossom ? 1 : 0}`;
  let cv = crowns.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = Math.ceil(size * 1.5 * CROWN_RES); cv.height = Math.ceil(size * 1.6 * CROWN_RES);
  const c = cv.getContext('2d');
  c.setTransform(CROWN_RES, 0, 0, CROWN_RES, size * 0.9 * CROWN_RES, size * 1.45 * CROWN_RES);
  lightCrown(c, 0, 0, size, t, blossom);
  crowns.set(key, cv);
  return cv;
}

/** Sideways sway of a crown in world px: `gust` (from `windGust`) times a wave that rolls across the map. */
export function crownSway(x, y, s, gust, now) {
  const W = THEME.village.wind;
  return gust * Math.sin(now * W.speed - (x + y * 0.6) * W.wave) * s * THEME.forest.sway;
}

/** Draws the swaying light crowns of the leaf trees inside the view rect (world px); `blend` 0 = day, 1 = night. */
export function drawForestWind(ctx, state, T, view, gust, now, blend) {
  useLook(T);
  const list = forestPlants(state, T);
  for (let t = 0; t < 2; t++) {
    if (t ? blend <= 0 : blend >= 1) continue;
    ctx.globalAlpha = t ? blend : 1;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p[4]) continue;
      const x = p[0], y = p[1], s = p[2];
      if (x < view.minX - s || x > view.maxX + s || y < view.minY || y > view.maxY + s * 1.5) continue;
      // The pictures are found once per tree (no string per frame): p[5] = [day, night].
      const pics = (p[5] ??= [null, null]);
      const cv = (pics[t] ??= crownSprite(T, s, rnd(x, y) < THEME.forest.blossom, t));
      const size = Math.round(s);
      ctx.drawImage(cv, x + crownSway(x, y, s, gust, now) * p[4] - size * 0.9, y - size * 1.45, cv.width / CROWN_RES, cv.height / CROWN_RES);
    }
  }
  ctx.globalAlpha = 1;
}

// --- The living village (per frame, cheap) --------------------------------------------------

let laneKey = '';
let lanes = [];

/** Lanes grow from the keep to every building; each lane is as wide as the traffic it carries. */
export function villageLanes(state) {
  let key = state.night + '|';
  for (const s of state.slots) if (s.building && s.kind !== 'wall') key += s.id + ':' + s.x + ',' + s.y + ';';
  if (key === laneKey) return lanes;
  laneKey = key;
  const nodes = state.slots.filter((s) => s.building && s.kind !== 'wall')
    .map((s) => ({ x: s.x, y: s.y, id: s.id, parent: null, load: 1, since: s.building.since ?? null }))
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  const keep = { x: 0, y: 0, id: -1, parent: null, load: 0 };
  const linked = [keep];
  for (const n of nodes) {
    let best = keep; let bestD = Math.hypot(n.x, n.y);
    for (const m of linked) {
      const d = Math.hypot(n.x - m.x, n.y - m.y);
      if (m !== keep && d < bestD * 0.85) { best = m; bestD = d; }
    }
    n.parent = best;
    linked.push(n);
  }
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (n.parent === keep) continue;
    n.parent.load += n.load;
    // A lane is as old as the oldest building it serves.
    if (n.since === null || (n.parent.since !== null && n.since < n.parent.since)) n.parent.since = n.since;
  }
  lanes = nodes.map((n) => {
    const p = n.parent; const dx = n.x - p.x; const dy = n.y - p.y; const len = Math.hypot(dx, dy) || 1;
    const bend = (rnd(n.id, 4) - 0.5) * 0.35 * len;
    const wear = laneWear(n.since === null ? Infinity : state.night - n.since);
    const width = laneWidth(n.load, wear);
    const lane = { ax: p.x, ay: p.y, bx: n.x, by: n.y, cx: (p.x + n.x) / 2 - dy / len * bend, cy: (p.y + n.y) / 2 + dx / len * bend,
      width, wear, len, seed: n.id, parent: p.id, load: n.load, pebbles: [] };
    if (width >= THEME.lane.rutsFrom) {
      // Pebbles along both edges of a well-used lane (layout once per lane change, not per frame).
      const count = Math.floor(len * THEME.lane.pebbles);
      for (let i = 0; i < count; i++) {
        const k = (i + 0.5) / count; const side = i % 2 ? 1 : -1;
        const [x, y] = lanePoint(lane, k);
        const off = side * (width / 2 + 1 + rnd(n.id * 13 + i, 7) * 3);
        lane.pebbles.push([x - dy / len * off, y + dx / len * off, 2.2 + rnd(i, n.id * 5) * 2]);
      }
    }
    return lane;
  });
  return lanes;
}

/** 3.0: how worn a lane is after `nights` of use: THEME.lane.fresh on its first day, 1 after wearNights. */
export function laneWear(nights) {
  const { fresh, wearNights } = THEME.lane;
  return fresh + (1 - fresh) * Math.min(1, Math.max(0, nights) / wearNights);
}

/** Lane width in world px from its traffic (buildings served) and its wear. */
export function laneWidth(load, wear) {
  const { base, perLoad, max } = THEME.lane;
  return Math.min(max, (base + perLoad * Math.sqrt(load)) * wear);
}

// Stepping stones between neighbours that help each other: the village visibly interlocks.
let stoneKey = '';
let stones = [];
function linkStones(state) {
  let key = '';
  for (const s of state.slots) if (s.building) key += s.id + s.building.type + (s.building.ruined ? 'r' : '') + s.x + ',' + s.y + ';';
  if (key === stoneKey) return stones;
  stoneKey = key;
  stones = [];
  for (const [a, b] of linkedPairs(state)) {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.floor((len - 56) / 20); // keep clear of both buildings
    for (let i = 0; i < n; i++) {
      const k = (28 + 20 * (i + 0.5)) / len;
      stones.push([a.x + (b.x - a.x) * k + (rnd(a.id * 7 + i, 5) - 0.5) * 5, a.y + (b.y - a.y) * k + (rnd(b.id * 3 + i, 6) - 0.5) * 5,
        6.5 + rnd(i, a.id) * 2.5]);
    }
  }
  return stones;
}

/** Strokes a lane's curve, shifted sideways by `off` px (ruts); ends stay at the buildings' centres. */
function laneStroke(ctx, l, off) {
  const nx = -(l.by - l.ay) / l.len * off; const ny = (l.bx - l.ax) / l.len * off;
  ctx.beginPath(); ctx.moveTo(l.ax + nx, l.ay + ny); ctx.quadraticCurveTo(l.cx + nx, l.cy + ny, l.bx + nx, l.by + ny); ctx.stroke();
}

export function lanePoint(l, k) {
  const u = 1 - k;
  return [u * u * l.ax + 2 * u * k * l.cx + k * k * l.bx, u * u * l.ay + 2 * u * k * l.cy + k * k * l.by];
}

/** Ground-level life under the buildings: lanes, fields, flowing water (villagers: village-life.js). */
export function drawVillageGround(ctx, state, T, now, t, glow = null) {
  useLook(T);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([10, 16]);
  ctx.lineDashOffset = -now * 14;
  if (!T.river.sea) { // the coast's surf and swell: water.js
    smoothPath(ctx, T.river.pts);
    ctx.strokeStyle = col('waterLight', t, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.setLineDash([]);

  const list = villageLanes(state);
  // The village green: trodden ground around the keep that widens as the village grows.
  const green = 78 + Math.min(120, list.length * 9);
  oval(ctx, 0, 12, green, green * 0.72, col('lane', t, 0.2));
  oval(ctx, 0, 12, green * 0.6, green * 0.42, col('lane', t, 0.22));
  // 3.0: a new lane is a faint track through the grass; over the nights it wears into a broad earthen lane.
  for (const [extra, key] of [[4, 'laneEdge'], [0, 'lane']]) {
    for (const l of list) {
      ctx.strokeStyle = col(key, t, 0.95 * l.wear * l.wear);
      ctx.lineWidth = l.width + extra * l.wear;
      laneStroke(ctx, l, 0);
    }
  }
  // Well-used lanes: two cart ruts and pebbles along the edges.
  ctx.strokeStyle = col('laneEdge', t, 1);
  ctx.lineWidth = 2.2;
  for (const l of list) {
    if (l.width < THEME.lane.rutsFrom) continue;
    laneStroke(ctx, l, l.width * 0.22);
    laneStroke(ctx, l, -l.width * 0.22);
  }
  for (const l of list) {
    for (const [x, y, r] of l.pebbles) {
      oval(ctx, x + 0.8, y + 1, r, r * 0.7, col('hillShade', t, 0.4));
      oval(ctx, x, y, r, r * 0.7, col('rock', t, 1));
      oval(ctx, x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.32, col('rockLight', t, 0.9));
    }
  }

  for (const [x, y, r] of linkStones(state)) {
    // Flat stones that read at start zoom: a soft shadow, a darker rim, a sunlit top.
    oval(ctx, x + 1.5, y + 2.2, r * 1.05, r * 0.72, col('hillShade', t, 0.45));
    oval(ctx, x, y, r, r * 0.7, col('laneEdge', t, 1));
    oval(ctx, x - 0.6, y - 0.8, r * 0.8, r * 0.52, col('lane', t, 1));
    oval(ctx, x - r * 0.3, y - r * 0.28, r * 0.3, r * 0.18, col('snow', t, 0.5));
  }

  // Fields, fences, woodpiles and the rest of the village props: village-props.js (NK-078).

  // A lantern post where each lane reaches its building; at night it lights the lane.
  for (const l of list) {
    const b = state.slots[l.seed]?.building;
    if (!b || b.ruined) continue;
    const [px, py] = lanePoint(l, Math.max(0.3, 1 - 46 / l.len));
    const ux = (l.bx - l.ax) / l.len; const uy = (l.by - l.ay) / l.len;
    const x = px - uy * (l.width / 2 + 5); const y = py + ux * (l.width / 2 + 5);
    if (glow && t > 0.05) {
      ctx.globalAlpha = 0.5 * t;
      ctx.drawImage(glow, x - 34, y - 26, 68, 52);
      ctx.globalAlpha = 1;
    }
    oval(ctx, x + 2, y + 1.5, 3.5, 1.6, col('hillShade', t, 0.5));
    ctx.fillStyle = col('trunk', t);
    ctx.fillRect(x - 1.2, y - 14, 2.4, 15);
    oval(ctx, x, y - 16, 3.2, 3.4, t > 0.05 ? mix(L.trunk[0], L.lamp, t) : col('trunk', t));
  }

  ctx.restore();
}

/** Weather above the buildings (chimney smoke: drawChimneySmoke in village-props.js). */
export function drawVillageAir(ctx, state, now, t, T) {
  drawWeather(ctx, T?.look, now, t);
}

/** Light weather over the village: falling snow in winter, slow mist bands on the moor, falling leaves in autumn. */
function drawWeather(ctx, look, now, t) {
  const W = THEME.weather;
  const span = W.area * 2;
  if (look === 'winter' || look === 'alpine') {
    const flakes = look === 'alpine' ? W.flakes / 3 : W.flakes; // a few loose flakes on the mountain
    for (const [dx, color] of [[1, alpha(W.flakeShade, 0.4)], [0, alpha('#ffffff', 0.85 - 0.25 * t)]]) {
      ctx.fillStyle = color;
      for (let i = 0; i < flakes; i++) {
        const x = ((rnd(i, 1) * span + Math.sin(now * 0.6 + i) * 14 + now * 6) % span) - W.area;
        const y = ((rnd(i, 2) * span + now * W.flakeSpeed * (0.7 + rnd(i, 3) * 0.6)) % span) - W.area;
        const r = 2 + rnd(i, 4) * 2;
        ctx.fillRect(x - r / 2 + dx, y - r / 2 + dx, r, r);
      }
    }
  } else if (look === 'moor') {
    for (let i = 0; i < W.mist; i++) {
      const x = ((rnd(i, 5) * span + now * (8 + i * 2)) % (span + 400)) - W.area - 200;
      const y = (rnd(i, 6) - 0.5) * span * 0.8;
      oval(ctx, x, y, 220 + rnd(i, 7) * 160, 34 + rnd(i, 8) * 20, alpha(L.waterLight[0], 0.16 + 0.06 * t));
    }
  } else if (look === 'coast') {
    // Gulls: small dark wing arcs circling slowly over the village.
    ctx.strokeStyle = alpha(W.gull, 0.75 - 0.4 * t); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < W.gulls; i++) {
      const a = now * (0.12 + rnd(i, 1) * 0.08) + i * 2.1; const r = 180 + rnd(i, 2) * 320;
      const x = Math.cos(a) * r + 120; const y = Math.sin(a) * r * 0.6 - 80;
      const flap = 3 + Math.sin(now * 6 + i) * 3;
      ctx.moveTo(x - 9, y - flap); ctx.quadraticCurveTo(x - 4, y - 6, x, y); ctx.quadraticCurveTo(x + 4, y - 6, x + 9, y - flap);
    }
    ctx.stroke();
  } else if (look === 'autumn') {
    drawFallingLeaves(ctx, now, t);
  } else if (look === 'deepwood') {
    // Fireflies between the trees, bright at night and faint by day.
    ctx.fillStyle = alpha(W.firefly, 0.25 + 0.65 * t);
    for (let i = 0; i < W.fireflies; i++) {
      const x = (rnd(i, 1) - 0.5) * span + Math.sin(now * 0.7 + i) * 24;
      const y = (rnd(i, 2) - 0.5) * span + Math.cos(now * 0.5 + i * 1.3) * 18;
      const r = 1.6 + (Math.sin(now * 3 + i * 5) + 1) * 1.1;
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
  }
}

/** Placement footprint: green on free ground, red where blocked; the village edge is a soft ring. */
export function drawFootprint(ctx, T, radius, x, y, ok, z) {
  ctx.save();
  if (radius) {
    ctx.setLineDash([14 / z, 10 / z]);
    ctx.strokeStyle = alpha(THEME.ui.panel, 0.55); ctx.lineWidth = 3 / z;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  const color = ok ? L.ok : L.blocked;
  ctx.fillStyle = alpha(color, 0.28); ctx.strokeStyle = color; ctx.lineWidth = 4 / z;
  ctx.beginPath(); ctx.ellipse(x, y + 4, T.footprint + 6, (T.footprint + 6) * 0.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (!ok) {
    ctx.lineWidth = 5 / z;
    ctx.beginPath(); ctx.moveTo(x - 9, y - 5); ctx.lineTo(x + 9, y + 13); ctx.moveTo(x + 9, y - 5); ctx.lineTo(x - 9, y + 13); ctx.stroke();
  }
  ctx.restore();
}
