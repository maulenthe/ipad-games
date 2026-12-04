import { THEME } from './theme.js';

// Canvas replacement until dedicated art is available.
export function drawAcidBuilding(ctx, type, x, y, size) {
  if (!['saline', 'acidworks', 'acidSprayer'].includes(type)) return false;
  ctx.save();
  ctx.fillStyle = THEME.steelDark;
  ctx.fillRect(x + size * 0.1, y + size * 0.18, size * 0.8, size * 0.7);
  ctx.strokeStyle = THEME.research;
  ctx.lineWidth = Math.max(1, size * 0.06);
  ctx.strokeRect(x + size * 0.1, y + size * 0.18, size * 0.8, size * 0.7);
  ctx.fillStyle = THEME.research;
  if (type === 'saline') {
    ctx.fillRect(x + size * 0.22, y + size * 0.4, size * 0.56, size * 0.1);
    ctx.fillRect(x + size * 0.32, y + size * 0.58, size * 0.36, size * 0.1);
  } else if (type === 'acidworks') {
    ctx.beginPath(); ctx.arc(x + size * 0.5, y + size * 0.52, size * 0.2, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillRect(x + size * 0.35, y + size * 0.42, size * 0.5, size * 0.16);
    ctx.beginPath(); ctx.arc(x + size * 0.38, y + size * 0.5, size * 0.18, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return true;
}

// Goods and research icon; drawn around the local origin by icons.js.
export function drawAcidGoodIcon(ctx, kind, size) {
  ctx.fillStyle = kind === 'salt' ? THEME.steam : THEME.research;
  ctx.beginPath();
  if (kind === 'salt') {
    ctx.moveTo(0, -size * 0.34); ctx.lineTo(size * 0.3, 0);
    ctx.lineTo(0, size * 0.34); ctx.lineTo(-size * 0.3, 0); ctx.closePath();
  } else {
    ctx.moveTo(0, -size * 0.38);
    ctx.quadraticCurveTo(size * 0.36, size * 0.14, 0, size * 0.32);
    ctx.quadraticCurveTo(-size * 0.36, size * 0.14, 0, -size * 0.38);
  }
  ctx.fill();
}
