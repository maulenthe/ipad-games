// ART AI „Ein Weg fährt Linie“ (Art 16.12.): the drawn line of a way – straight, or a 45° piece at the node end and a
// straight piece into the other building, with a bend at the knee. Pure geometry in tiles (no canvas); the sim keeps
// its straight line (only the picture bends). wayview.js draws the ways and their carriers along it.
import { CONFIG } from './config.js';

const K = CONFIG.ways.knick;
/** blocked() result for water or off the map: no bend may cross it. */
export const HARD = 2;

/**
 * The line of a way a → b (building centres in tiles) as points [x0, y0, x1, y1, …].
 * hubAtA: the 45° piece starts at a (a is the node end). blocked(col, row): truthy on a tile of a foreign building,
 * HARD (2) on water or off the map. stage: way stage (rails bend wider). Straight when dx = 0, dy = 0 or |dx| = |dy|.
 * Else the knee form that crosses the fewest foreign building tiles, the node order first on a tie (QA 16.12.: in a
 * dense core both forms touched a building, so 5 of 5 skew ways at the Kohlental HQ stayed straight – but the straight
 * line crossed as many). Straight only when every knee form crosses more than it, or water.
 */
export function wayPath(ax, ay, bx, by, hubAtA, blocked = () => false, stage = 0) {
  const dx = bx - ax, dy = by - ay;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  const straight = [ax, ay, bx, by];
  if (adx < 1e-6 || ady < 1e-6 || Math.abs(adx - ady) < 1e-6) return straight;
  const m = Math.min(adx, ady);
  const sx = Math.sign(dx) * m, sy = Math.sign(dy) * m;
  let best = foreign(ax, ay, ax, ay, bx, by, blocked); // the straight line (water does not count: it is the sim's line)
  let knee = null;
  for (const diagFirst of hubAtA ? [true, false] : [false, true]) {
    const cx = diagFirst ? ax + sx : bx - sx;
    const cy = diagFirst ? ay + sy : by - sy;
    const n = foreign(ax, ay, cx, cy, bx, by, blocked, true);
    if (n === 0) return bend(ax, ay, cx, cy, bx, by, stage >= 2 ? K.rail : K.r);
    if (n <= best) { best = n - 0.5; knee = [cx, cy]; } // a tie with the straight line bends; a second form must be fewer
  }
  return knee ? bend(ax, ay, knee[0], knee[1], bx, by, stage >= 2 ? K.rail : K.r) : straight;
}

/**
 * Lead 16.12. (v0.361.0): the line of a way. A way between two network nodes (depot, HQ – `link`) is a depot link:
 * saboteurs and jammers act on its straight line (sim/sabotage.js, sim/jammer.js) and the network view draws it
 * straight, so it stays straight. Every other way bends at its node end (wayPath).
 */
export function wayLine(ax, ay, bx, by, link, hubAtA, blocked, stage) {
  return link ? [ax, ay, bx, by] : wayPath(ax, ay, bx, by, hubAtA, blocked, stage);
}

/**
 * Foreign building tiles on the line a → c → b (sampled every K.step tiles, a tile counts once per visit);
 * Infinity on a HARD tile when hard is set (a bend never crosses water).
 */
function foreign(ax, ay, cx, cy, bx, by, blocked, hard = false) {
  let n = 0, last = -1;
  for (const [px, py, qx, qy] of [[ax, ay, cx, cy], [cx, cy, bx, by]]) {
    const steps = Math.max(1, Math.ceil(Math.hypot(qx - px, qy - py) / K.step));
    for (let i = 0; i <= steps; i++) {
      const c = Math.floor(px + ((qx - px) * i) / steps), r = Math.floor(py + ((qy - py) * i) / steps);
      const tile = r * 4096 + c;
      if (tile === last) continue;
      last = tile;
      const b = blocked(c, r);
      if (b === HARD) { if (hard) return Infinity; continue; }
      if (b) n++;
    }
  }
  return n;
}

/** a → knee c → b with a circular bend of radius r at c (tangent length at most K.share of the shorter piece). */
function bend(ax, ay, cx, cy, bx, by, r) {
  const l1 = Math.hypot(cx - ax, cy - ay), l2 = Math.hypot(bx - cx, by - cy);
  const u1x = (cx - ax) / l1, u1y = (cy - ay) / l1, u2x = (bx - cx) / l2, u2y = (by - cy) / l2;
  const tan = Math.tan(Math.PI / 8); // a 45° turn: tangent length = radius · tan(22.5°)
  const tl = Math.min(r * tan, K.share * Math.min(l1, l2));
  const rad = tl / tan;
  const sg = Math.sign(u1x * u2y - u1y * u2x); // turn side
  const p1x = cx - u1x * tl, p1y = cy - u1y * tl;
  const ox = p1x - u1y * sg * rad, oy = p1y + u1x * sg * rad; // centre of the bend
  const a0 = Math.atan2(p1y - oy, p1x - ox);
  const pts = [ax, ay, p1x, p1y];
  for (let i = 1; i <= K.arcSteps; i++) {
    const a = a0 + (sg * Math.PI * i) / (4 * K.arcSteps);
    pts.push(ox + Math.cos(a) * rad, oy + Math.sin(a) * rad);
  }
  pts.push(bx, by);
  return pts;
}

/** Cumulative lengths of the points (L[0] = 0, L[last] = whole length). */
export function pathLengths(pts) {
  const L = new Float32Array(pts.length / 2);
  for (let i = 1; i < L.length; i++) L[i] = L[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  return L;
}

/** The point at distance d along the path and its direction, written into out = { x, y, ux, uy } (no allocation). */
export function pathAt(pts, L, d, out) {
  const n = L.length;
  let i = 1;
  while (i < n - 1 && L[i] < d) i++;
  const seg = L[i] - L[i - 1];
  const t = seg > 0 ? Math.min(1, Math.max(0, (d - L[i - 1]) / seg)) : 0;
  const x0 = pts[i * 2 - 2], y0 = pts[i * 2 - 1], x1 = pts[i * 2], y1 = pts[i * 2 + 1];
  out.x = x0 + (x1 - x0) * t;
  out.y = y0 + (y1 - y0) * t;
  out.ux = seg > 0 ? (x1 - x0) / seg : 1;
  out.uy = seg > 0 ? (y1 - y0) / seg : 0;
  return out;
}

const Q = { x: 0, y: 0, ux: 1, uy: 0 };
/**
 * moveTo/lineTo (no stroke) along the line between s and e (tiles along it), off px to its left, shifted by sx, sy px;
 * T = tile px. Bend points take the mean direction of their two pieces.
 */
export function tracePath(ctx, pts, L, s, e, T, off = 0, sx = 0, sy = 0) {
  pathAt(pts, L, s, Q);
  ctx.moveTo(Q.x * T - Q.uy * off + sx, Q.y * T + Q.ux * off + sy);
  for (let i = 1; i < L.length - 1; i++) {
    if (L[i] <= s || L[i] >= e) continue;
    const dx = pts[i * 2 + 2] - pts[i * 2 - 2], dy = pts[i * 2 + 3] - pts[i * 2 - 1];
    const d = Math.hypot(dx, dy) || 1;
    ctx.lineTo(pts[i * 2] * T - (dy / d) * off + sx, pts[i * 2 + 1] * T + (dx / d) * off + sy);
  }
  pathAt(pts, L, e, Q);
  ctx.lineTo(Q.x * T - Q.uy * off + sx, Q.y * T + Q.ux * off + sy);
}
