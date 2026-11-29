import { alpha, THEME } from './theme.js';

export function synergyText({ effect, amount }, compact = false) {
  if (effect === 'income') return '+' + amount + ' Gold am Morgen';
  if (effect === 'range') return '+' + amount + ' Reichweite';
  return '−' + Math.round(amount * 100) + (compact ? ' % Schaden' : ' % erlittener Schaden');
}

const TAU = Math.PI * 2;

export function oval(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fill();
}

export function softLight(ctx, x, y, radius, color) {
  const wash = ctx.createRadialGradient(x, y, 0, x, y, radius);
  wash.addColorStop(0, color);
  wash.addColorStop(1, alpha(color, 0));
  return wash;
}

export function canopy(ctx, x, y, size, shade, light) {
  oval(ctx, x, y + size * 0.75, size, size * 0.35, shade);
  oval(ctx, x, y, size * 0.72, size, shade, -0.12);
  oval(ctx, x - size * 0.18, y - size * 0.25, size * 0.43, size * 0.62, light, -0.24);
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
