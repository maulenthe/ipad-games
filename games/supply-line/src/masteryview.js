// The fourth stage has a small path-specific mark on the existing tower socket.
import { THEME } from './theme.js';

export function drawMasteryMark(ctx, building, x, y, size) {
  if (building?.mastery == null) return;
  const cx = x + size * 0.78, cy = y + size * 0.22, r = size * 0.12;
  ctx.save();
  ctx.fillStyle = THEME.brass;
  ctx.strokeStyle = THEME.outline;
  ctx.lineWidth = Math.max(1, size * 0.025);
  ctx.beginPath();
  if (building.mastery === 0) {
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
  } else {
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx - r, cy + r);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
