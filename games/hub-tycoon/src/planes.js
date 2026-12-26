// White aircraft with an ink line, seen from above, nose to the right. Used on the map, in the hangar and on cards.
import { THEME } from './theme.js';

/** Parts of an aircraft with half length r around (0, 0). Filled one by one, so overlaps never leave holes. */
function parts(type, r) {
  const list = [];
  const part = (draw) => { const p = new Path2D(); draw(p); p.closePath(); list.push(p); };
  const jumbo = type === 'jumbo';
  for (const s of [1, -1]) {
    const at = (x, y) => [x * r, y * s * r];
    const engine = (x, y, len, wide) => part((p) => p.roundRect(x * r, (s > 0 ? y : -y - wide) * r, len * r, wide * r, wide * r / 2));
    if (type === 'prop') {
      part((p) => { p.moveTo(...at(0.36, 0.05)); p.lineTo(...at(0.24, 0.98)); p.quadraticCurveTo(...at(0.16, 1.06), ...at(0.06, 0.98)); p.lineTo(...at(-0.06, 0.05)); });
      part((p) => { p.moveTo(...at(-0.7, 0)); p.lineTo(...at(-0.76, 0.42)); p.lineTo(...at(-0.96, 0.42)); p.lineTo(...at(-0.96, 0)); });
      engine(0.12, 0.38, 0.42, 0.16);
    } else {
      engine(jumbo ? 0.06 : -0.02, 0.36, 0.3, 0.14);
      if (jumbo) engine(-0.16, 0.62, 0.28, 0.13);
      part((p) => { p.moveTo(...at(jumbo ? 0.42 : 0.3, 0.05)); p.lineTo(...at(-0.28, 0.94)); p.quadraticCurveTo(...at(-0.36, 1), ...at(-0.46, 0.95)); p.lineTo(...at(-0.2, 0.05)); });
      part((p) => { p.moveTo(...at(-0.66, 0)); p.lineTo(...at(-0.96, 0.4)); p.lineTo(...at(-1.09, 0.4)); p.lineTo(...at(-0.97, 0)); });
    }
  }
  const b = jumbo ? 0.19 : 0.15;
  part((p) => {
    p.moveTo(r, 0); p.bezierCurveTo(r * 0.95, -b * r * 0.87, r * 0.7, -b * r, r * 0.5, -b * r);
    p.lineTo(-r * 0.5, -b * r * 0.87); p.quadraticCurveTo(-r * 0.9, -r * 0.08, -r * 1.05, 0);
    p.quadraticCurveTo(-r * 0.9, r * 0.08, -r * 0.5, b * r * 0.87);
    p.lineTo(r * 0.5, b * r); p.bezierCurveTo(r * 0.7, b * r, r * 0.95, b * r * 0.87, r, 0);
  });
  return list;
}

// Ready-made pictures: blur and outlines are drawn once, a frame only places them.
const sprites = new Map();
export function sprite(key, w, h, paint) {
  let cv = sprites.get(key);
  if (!cv) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv = document.createElement('canvas');
    cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); cv.w = w; cv.h = h;
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr); ctx.translate(w / 2, h / 2);
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.textBaseline = 'middle';
    paint(ctx, dpr);
    sprites.set(key, cv);
  }
  return cv;
}
export const place = (ctx, cv, x = 0, y = 0) => ctx.drawImage(cv, x - cv.w / 2, y - cv.h / 2, cv.w, cv.h);

/** `color` is the route: tail stripe and soft shadow. `load` (0–1) lengthens the stripe along the cabin. `lift` is the height, `shadow` its colour if it is not the route. */
export function drawPlane(ctx, type, x, y, angle, r, color, load = 0, lift = 1, shadow = color) {
  const side = r * 2.3 + 6;
  if (lift) {
    const far = 4000; // only the blurred shadow of a far away aircraft lands in the picture (Safari has no canvas filter)
    const shade = sprite(`shade ${type} ${r} ${shadow}`, side + 20, side + 20, (g, dpr) => {
      g.shadowColor = shadow; g.shadowBlur = Math.max(3, r * 0.2) * dpr; g.shadowOffsetX = far * dpr;
      g.translate(-far, 0);
      for (const p of parts(type, r)) g.fill(p);
    });
    ctx.save(); ctx.globalAlpha *= shadow === color ? 0.62 : 0.4; ctx.translate(x + r * 0.42 * lift, y + r * 0.7 * lift); ctx.rotate(angle); place(ctx, shade); ctx.restore();
  }
  const body = sprite(`body ${type} ${r}`, side, side, (g) => {
    const list = parts(type, r);
    g.lineWidth = r < 40 ? Math.max(2, r * 0.13) : r * 0.085; g.strokeStyle = THEME.color.ink; g.fillStyle = THEME.color.plane;
    for (const p of list) g.stroke(p);
    for (const p of list) g.fill(p);
  });
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  place(ctx, body);
  ctx.lineCap = 'round'; ctx.lineWidth = r * 0.2; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(-r * 0.84, 0); ctx.lineTo(r * (-0.62 + 1.2 * load), 0); ctx.stroke();
  ctx.restore();
}

/** DOM picture of an aircraft; `solid` paints it in one colour. */
export function planeIcon(type, size, angle = -Math.PI / 4, solid = null) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * dpr);
  cv.style.width = cv.style.height = `${size}px`;
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  drawPlane(ctx, type, size / 2, size / 2, angle, size * (type === 'jumbo' ? 0.45 : 0.41), THEME.color.sun, 0, 0);
  if (solid) { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = solid; ctx.fillRect(0, 0, size, size); }
  return cv;
}
