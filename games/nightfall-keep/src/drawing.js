import { alpha, THEME } from './theme.js';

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
export function depthOrder(slots, splitY, out) {
  out.length = 0;
  for (const s of slots) out.push(s);
  out.sort((a, b) => a.y - b.y || a.id - b.id);
  let front = 0;
  while (front < out.length && out[front].y < splitY) front++;
  return front;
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
