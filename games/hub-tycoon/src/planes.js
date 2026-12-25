// Flat aircraft from above, nose to the right. Used on the map, in the hangar and on the reward cards.
import { THEME } from './theme.js';

/** Path of an aircraft with half length r around (0, 0). */
export function planePath(ctx, type, r) {
  const wing = type === 'prop' ? 0.92 : type === 'jet' ? 0.86 : 1;
  const sweep = type === 'prop' ? 0.06 : 0.5;
  const root = type === 'jumbo' ? 0.42 : 0.34;
  const body = type === 'jumbo' ? 0.19 : 0.15;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.quadraticCurveTo(r * 0.92, -r * body, r * 0.62, -r * body);
  for (const s of [-1, 1]) {
    const pts = [[0.36, body], [0.3 - sweep, wing], [0.3 - sweep - 0.2, wing], [0.36 - root - 0.06, body], [-0.68, body * 0.8],
      [-0.92, 0.4], [-1.04, 0.4], [-0.94, 0]];
    if (s < 0) for (const [x, y] of pts) ctx.lineTo(x * r, -y * r);
    else for (const [x, y] of pts.reverse()) ctx.lineTo(x * r, y * r);
  }
  ctx.lineTo(r * 0.62, r * body);
  ctx.quadraticCurveTo(r * 0.92, r * body, r, 0);
  ctx.closePath();
}

/** Paper-cut aircraft: paper rim, one colour, propellers or engines as short strokes. */
export function drawPlane(ctx, type, x, y, angle, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  planePath(ctx, type, r);
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, r * 0.26);
  ctx.strokeStyle = THEME.color.paper;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = THEME.color.paper;
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.beginPath();
  for (const s of [-1, 1]) {
    if (type === 'prop') { ctx.moveTo(r * 0.46, s * r * 0.3); ctx.lineTo(r * 0.46, s * r * 0.62); }
    else for (const at of type === 'jumbo' ? [0.4, 0.68] : [0.44]) { const edge = 0.48 - at * 0.8; ctx.moveTo(r * (edge - 0.24), s * r * at); ctx.lineTo(r * (edge - 0.1), s * r * at); }
  }
  ctx.stroke();
  ctx.restore();
}

/** DOM picture of an aircraft. */
export function planeIcon(type, size, color = THEME.color.ink) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * dpr);
  cv.style.width = cv.style.height = `${size}px`;
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  drawPlane(ctx, type, size / 2, size / 2, -Math.PI / 4, size * (type === 'jumbo' ? 0.46 : 0.4), color);
  return cv;
}
