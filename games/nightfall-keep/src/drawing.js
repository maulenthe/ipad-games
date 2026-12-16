import { alpha, mix, THEME } from './theme.js';

export function synergyText({ effect, amount }, compact = false) {
  if (effect === 'income') return '+' + amount + ' Gold am Morgen';
  if (effect === 'range') return '+' + amount + ' Reichweite';
  if (effect === 'food') return '+' + amount + ' Nahrung';
  return '−' + Math.round(amount * 100) + (compact ? ' % Schaden' : ' % erlittener Schaden');
}

const TAU = Math.PI * 2;
const pools = new Map();

/** NK-123: buildings drawn back to front (lower on screen = in front). Fills `out` with the slots sorted by y and
 * returns the index of the first one at or below `splitY` – the keep is drawn between the two groups. */
export function depthOrder(slots, splitY, out, key = depthY) {
  out.length = 0;
  for (const s of slots) out.push(s);
  out.sort((a, b) => key(a) - key(b) || a.id - b.id);
  let front = 0;
  while (front < out.length && key(out[front]) < splitY) front++;
  return front;
}

/** QA 15.12.: where a slot stands in the drawing order. A single wooden palisade is a short wall across its road: it counts
 * at its front end, so every building beside it is drawn first (its logs leave room for them, `palisadeLogs`). Masonry has
 * no logs to leave out and keeps its middle. */
export function depthY(s) {
  const b = s.building;
  const wood = s.kind === 'wall' && b?.type === 'palisade' && !s.wallLine && !(b.path === 'stone' && b.level >= 2);
  return wood ? s.y + Math.abs(s.ux) * THEME.wall.single : s.y;
}

/** NK-113: a warm pool of light with a soft, bell-shaped edge (no disc). Draw it with `screen`, so grass turns amber, not grey. */
export function warmPool() {
  return lightPool(THEME.nightLight.color);
}

/** NK-131: the same soft pool in another colour (made once per colour), e.g. the cold violet light of enemy torches. */
export function lightPool(color) {
  let pool = pools.get(color);
  if (pool) return pool;
  pool = document.createElement('canvas');
  pool.width = pool.height = 256;
  const paint = pool.getContext('2d');
  const wash = paint.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of THEME.nightLight.stops) wash.addColorStop(at, alpha(color, a));
  paint.fillStyle = wash;
  paint.fillRect(0, 0, 256, 256);
  pools.set(color, pool);
  return pool;
}

/** Draws the warm pool (or another `pool` texture) as an ellipse around (x, y) on the ground. */
export function drawPool(ctx, x, y, rx, ry, opacity, pool = warmPool()) {
  const before = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = opacity;
  ctx.drawImage(pool, x - rx, y - ry, 2 * rx, 2 * ry);
  ctx.globalAlpha = before;
  ctx.globalCompositeOperation = 'source-over';
}

const puffs = new Map();

/** NK-168: night blend t rounded to `THEME.puff.steps` steps, so each smoke colour pair makes only a few puff pictures. */
export function puffStep(t) {
  return Math.round(Math.min(1, Math.max(0, t)) * THEME.puff.steps) / THEME.puff.steps;
}

/** NK-168: a soft puff of smoke in colour pair `colors` at blend t (made once per colour and step): a full core,
 *  a cloud-soft edge (no hard ring) and a lighter top on the side of the light. */
function puffPicture(colors, t) {
  const key = colors[0] + colors[1] + t;
  let pic = puffs.get(key);
  if (pic) return pic;
  const U = THEME.puff;
  const n = U.size; const h = n / 2;
  pic = document.createElement('canvas');
  pic.width = pic.height = n;
  const c = pic.getContext('2d');
  const body = c.createRadialGradient(h, h, 0, h, h, h);
  for (const [at, a] of U.stops) body.addColorStop(at, mix(colors[0], colors[1], t, a));
  c.fillStyle = body;
  c.fillRect(0, 0, n, n);
  const [lx, ly, lr, la] = U.light;
  const lit = c.createRadialGradient(n * lx, n * ly, 0, n * lx, n * ly, n * lr);
  lit.addColorStop(0, alpha(U.lightColor, la * (1 - t)));
  lit.addColorStop(1, alpha(U.lightColor, 0));
  c.fillStyle = lit;
  c.fillRect(0, 0, n, n);
  puffs.set(key, pic);
  return pic;
}

/** Draws one soft smoke puff with radii rx, ry around (x, y); `opacity` 0..1 on top of the current globalAlpha. */
export function drawPuff(ctx, x, y, rx, ry, colors, t, opacity) {
  if (opacity <= 0.01) return;
  const k = THEME.puff.scale;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.min(1, opacity);
  ctx.drawImage(puffPicture(colors, puffStep(t)), x - rx * k, y - ry * k, 2 * rx * k, 2 * ry * k);
  ctx.globalAlpha = before;
}

// NK-190 (60 FPS on the iPad): a still picture is painted once into a small canvas and then drawn with one drawImage.
const stamps = [new Map(), new Map()];

/** Draws the still picture `key` with its anchor at (x, y); t = 0 day .. 1 night (dusk lays the night picture over the day one).
 *  The first time, `paint(c, n, arg)` draws it around (0, 0) in world px for n = 0 (day) or 1 (night) inside `box` [x0, y0, w, h]. */
/** Forgets all still pictures (the map look changed). */
export function clearStamps() {
  stamps[0].clear(); stamps[1].clear();
}

export function drawStamp(ctx, key, x, y, t, paint, arg, box = THEME.stamp.box) {
  const res = THEME.stamp.res;
  const before = ctx.globalAlpha;
  for (let n = 0; n < 2; n++) {
    if (n ? t <= 0 : t >= 1) continue;
    const cache = stamps[n];
    let pic = cache.get(key);
    if (!pic) {
      if (cache.size >= THEME.stamp.cache) cache.clear();
      pic = document.createElement('canvas');
      pic.width = Math.ceil(box[2] * res); pic.height = Math.ceil(box[3] * res);
      const c = pic.getContext('2d');
      c.setTransform(res, 0, 0, res, -box[0] * res, -box[1] * res);
      paint(c, n, arg);
      pic.box = box;
      cache.set(key, pic);
    }
    ctx.globalAlpha = n ? before * t : before;
    ctx.drawImage(pic, x + pic.box[0], y + pic.box[1], pic.box[2], pic.box[3]);
  }
  ctx.globalAlpha = before;
}

export function oval(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fill();
}

export function softLight(ctx, x, y, radius, color) {
  const wash = ctx.createRadialGradient(x, y, 0, x, y, radius);
  wash.addColorStop(0, color);
  wash.addColorStop(1, 'transparent');
  return wash;
}

export function canopy(ctx, x, y, size, shade, light) {
  ctx.save();
  const opacity = ctx.globalAlpha;
  ctx.globalAlpha = opacity * 0.46;
  oval(ctx, x, y + size * 0.67, size, size * 0.35, shade);
  ctx.globalAlpha = opacity;
  oval(ctx, x, y, size * 0.75, size, shade, -0.12);
  oval(ctx, x - size * 0.19, y - size * 0.27, size * 0.45, size * 0.61,
    softLight(ctx, x - size * 0.24, y - size * 0.5, size, light), -0.24);
  ctx.globalAlpha = opacity * 0.55;
  ctx.strokeStyle = light;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.75, size, -0.12, Math.PI * 0.9, Math.PI * 1.78);
  ctx.stroke();
  ctx.restore();
}

export function strikeLines(ctx, x, y, progress, duration, color) {
  const life = Math.min(1, progress / duration);
  if (life <= 0) return;
  const radius = 14 + (1 - life) * 12;
  ctx.strokeStyle = alpha(color, life * 0.85);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - radius, y - 9);
  ctx.lineTo(x - radius * 0.6, y - 4);
  ctx.moveTo(x + radius * 0.5, y - radius);
  ctx.lineTo(x + radius * 0.32, y - radius * 0.53);
  ctx.moveTo(x + radius, y - 4);
  ctx.lineTo(x + radius * 0.68, y);
  ctx.stroke();
}

export function archerBow(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.15;
  ctx.strokeStyle = THEME.accent.woodDark;
  ctx.beginPath();
  ctx.moveTo(-0.47, -0.56);
  ctx.quadraticCurveTo(0.39, 0, -0.47, 0.56);
  ctx.lineTo(-0.47, -0.56);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-0.62, 0);
  ctx.lineTo(0.64, 0);
  ctx.lineTo(0.38, -0.22);
  ctx.moveTo(0.64, 0);
  ctx.lineTo(0.38, 0.22);
  ctx.stroke();
  ctx.restore();
}

/** NK-120: a building that is hit shakes sideways instead of turning white. `left` is the hit timer (seconds, counts down from
 * `duration`); returns the x offset in world px: zero at the start and the end, largest early, a few swings (THEME.hit). */
export function hitShake(left, duration) {
  const life = Math.min(1, Math.max(0, left / duration));
  return THEME.hit.shake * life * Math.sin(life * Math.PI * THEME.hit.swings);
}
