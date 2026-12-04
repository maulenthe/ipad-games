// SL-053 Veteranen-Ränge (probe): chevrons at the tower base and the rank-up effect, drawn on top of the map after
// render.js (render.js and theme.js are in Codex' work list, CODEX.md – this layer moves into render.js once they are free).
// ART.md D4: rank 1–3 = 1–3 chevrons (tip up) left of the base, stacked from the bottom; rank 3: the top one in light brass.
// No chevrons below CONFIG.veterans.minZoom. Rank-up: brass ring 0.5 → 0.9 tiles in 0.8 s and the word „Rang II“.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { t } from './i18n.js';
import { def, centerOf } from './sim/network.js';
import { vetOn, rankOf, rankName } from './sim/veterans.js';
import { VET_COLORS } from './veteran-theme.js';

const RANK_WORD = t('Rang {r}');

/** Chevron geometry in tiles (ART.md D4), relative to the tower centre. */
export const CHEVRON = { dx: -0.46, w: 0.16, h: 0.06, gap: 0.05, minPx: 10 };

/**
 * ctx carries the camera transform of the frame (render.js draw), T = tile px, zoom = camera zoom.
 * Draws nothing on maps without ranks.
 */
export function drawVeterans(ctx, state, T, zoom) {
  if (!vetOn(state)) return;
  const V = CONFIG.veterans;
  const px = 1 / zoom;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (zoom >= V.minZoom) {
    // At least 10 screen px wide (D4); the height keeps the proportion.
    const w = Math.max(CHEVRON.w * T, CHEVRON.minPx * px);
    const k = w / (CHEVRON.w * T);
    const h = CHEVRON.h * T * k;
    const gap = CHEVRON.gap * T * k;
    for (const b of state.buildings) {
      if (!def(b.type).tower) continue;
      const r = rankOf(state, b);
      if (!r) continue;
      const c = centerOf(b);
      const x = (c.x + CHEVRON.dx) * T;
      // Stack from the bottom: the lowest chevron sits a bit below the centre, the stack is centred on it.
      const y0 = c.y * T + ((r - 1) * (h + gap)) / 2 + h / 2;
      for (let i = 0; i < r; i++) {
        const y = y0 - i * (h + gap);
        const top = r === 3 && i === 2;
        chevron(ctx, x, y, w, h, px, top ? VET_COLORS.light : VET_COLORS.brass);
      }
    }
  }
  drawRankUps(ctx, state, T, px);
  ctx.restore();
}

function chevron(ctx, x, y, w, h, px, color) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w / 2, y);
  ctx.strokeStyle = VET_COLORS.ink;
  ctx.lineWidth = 4.5 * px; // 1 px outline on each side of the 2.5 px line
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5 * px;
  ctx.stroke();
}

/** At most one rank-up effect at a time (D4): the newest one. */
function drawRankUps(ctx, state, T, px) {
  let f = null;
  for (const x of state.fx) if (x.kind === 'rank' && (!f || x.ttl > f.ttl)) f = x;
  if (!f) return;
  const p = 1 - f.ttl / f.max; // 0 → 1
  const ease = 1 - (1 - p) * (1 - p);
  ctx.globalAlpha = 0.6 * (1 - p);
  ctx.strokeStyle = VET_COLORS.brass;
  ctx.lineWidth = 3 * px;
  ctx.beginPath();
  ctx.arc(f.x * T, f.y * T, T * (0.25 + 0.2 * ease), 0, Math.PI * 2); // Ø 0.5 → 0.9 tiles
  ctx.stroke();
  // The word like „bereit“ (render.js refill): same size and rise.
  ctx.globalAlpha = Math.min(1, 1.4 * (1 - p));
  ctx.fillStyle = VET_COLORS.light;
  ctx.font = `700 ${Math.round(T * 0.26)}px ${THEME.font}`;
  ctx.textAlign = 'center';
  ctx.fillText(RANK_WORD.replace('{r}', rankName(f.rank)), f.x * T, (f.y - 0.75 - p * 0.3) * T);
  ctx.globalAlpha = 1;
}
