import { THEME } from './theme.js';

const K = THEME.color;
const TAU = Math.PI * 2;

export function disk(ctx, x, y, radius, fill, stroke, width) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function colorWash(ctx, x0, y0, x1, y1, light, shade) {
  const wash = ctx.createLinearGradient(x0, y0, x1, y1);
  wash.addColorStop(0, light);
  wash.addColorStop(1, shade);
  return wash;
}

export function drawPlaneSymbol(ctx, size, color, strokeWidth) {
  ctx.beginPath();
  ctx.moveTo(size * 1.3, 0);
  ctx.lineTo(-size * 0.85, size * 0.8);
  ctx.lineTo(-size * 0.45, 0);
  ctx.lineTo(-size * 0.85, -size * 0.8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = K.white;
  ctx.stroke();
}

export function drawAirportUpgradeSymbol(ctx, center, kind) {
  const radius = center / 3.5;
  ctx.save();
  if (kind === 'hangar') {
    ctx.translate(center, center);
    ctx.fillStyle = K.gate;
    ctx.beginPath();
    ctx.roundRect(-radius * 1.5, -radius, radius * 3, radius * 2, radius / 2);
    ctx.fill();
    ctx.fillStyle = K.white;
    ctx.fillRect(-radius * .75, -radius / 3, radius * 1.5, radius * 1.3);
  } else if (kind === 'marketing') {
    ctx.translate(center, center);
    ctx.fillStyle = K.accent;
    for (let i = 0; i < 3; i++) {
      const height = radius * (i + 1) * .65;
      ctx.fillRect((i - 1.4) * radius, radius - height, radius / 2, height);
    }
  } else {
    drawAirportFacilities(ctx, center, center, radius, { gates: 0, runway: 0, lounge: 0, [kind]: 1 }, center / 24);
    disk(ctx, center, center, radius, K.paper, K.ink, center / 24);
  }
  ctx.restore();
}

export function drawAirportFacilities(ctx, x, y, r, upgrades, px) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(px, px);
  const radius = r / px;

  disk(ctx, 1.5, 2.5, radius + 1.5, K.airportShadow);
  if (upgrades.runway > 0) {
    const reach = radius + 4 + upgrades.runway * 6;
    ctx.save();
    ctx.rotate(-0.52);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-reach, 0);
    ctx.lineTo(reach, 0);
    ctx.strokeStyle = K.runway;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = K.runwayMark;
    ctx.lineWidth = 1.2;
    ctx.setLineDash(THEME.line.runwayDash);
    ctx.stroke();
    ctx.restore();
  }
  for (let gate = 0; gate < upgrades.gates; gate++) {
    const angle = 2.12 + gate * 0.43;
    const arm = radius + 5;
    disk(ctx, Math.cos(angle) * arm, Math.sin(angle) * arm, 2.65, K.gate, K.white, 1);
  }
  for (let lounge = 0; lounge < upgrades.lounge; lounge++) {
    const angle = 3.63 + lounge * 0.4;
    const arm = radius + 4.5;
    const lx = Math.cos(angle) * arm;
    const ly = Math.sin(angle) * arm;
    ctx.fillStyle = K.lounge;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 3.2);
    ctx.lineTo(lx + 3.2, ly);
    ctx.lineTo(lx, ly + 3.2);
    ctx.lineTo(lx - 3.2, ly);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
