import { THEME } from './theme.js';

// Chain E goods and research icon (salt rhomb, acid drop); drawn around the local origin by icons.js.
// The buildings themselves (saltworks, acid works, acid sprayer) are drawn in render.js (ART D3).
export function drawAcidGoodIcon(ctx, kind, size) {
  ctx.fillStyle = kind === 'salt' ? THEME.goods.salt : THEME.goods.acid;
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
