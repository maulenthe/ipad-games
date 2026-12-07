// SL-053 Verbund (probe): brass brackets between bonded towers, drawn on top of the map after render.js
// (render.js is in Codex' work list, CODEX.md – this layer moves into render.js, under the bases, once it is free).
// ART.md D5: line 3 px brass @ 0.55 from base rim to base rim, two rivets Ø 0.05 light @ 0.6, no pulse, no glow.
// The placement ghost shows the brackets it would make, dashed (4/4 px). At most CONFIG.bonds.max brackets per tower;
// with more than CONFIG.bonds.dimOver brackets they fade to CONFIG.bonds.dimAlpha.
import { CONFIG } from './config.js';
import { centerOf } from './sim/network.js';
import { bondOn, bondPairs, bondPreview } from './sim/bonds.js';
import { VET_COLORS } from './veteran-theme.js';
import { lodOf } from './lod.js';

/** Bracket geometry in tiles from each tower centre: the line starts on the base rim, the rivet sits just inside it. */
export const BRACKET = { from: 0.3, rivet: 0.34, rivetR: 0.025, alpha: 0.55, rivetAlpha: 0.6 };

const drawn = new Map(); // tower id -> brackets drawn this frame (reused, ART D5: at most 4 per tower)
const DASH = [4, 4];
const SOLID = [];
const NONE = [];

/** ctx carries the camera transform of the frame; ghost = the placement preview of main.js (or null). */
export function drawBonds(ctx, state, T, zoom, ghost = null) {
  if (!bondOn(state)) return;
  const pairs = bondPairs(state);
  const plan = ghost && ghost.ok !== false ? bondPreview(state, ghost.type, ghost.col, ghost.row) : null;
  if (!pairs.length && !plan?.partners.length) return;
  const B = CONFIG.bonds;
  const px = 1 / zoom;
  // ART N (D5): Mittel = brackets at CONFIG.lod.bondAlpha, Fern = none (the placement ghost keeps its dashed ones).
  const level = lodOf(T, zoom);
  let fade = pairs.length > B.dimOver ? B.dimAlpha / BRACKET.alpha : 1;
  if (level === 'mid') fade = Math.min(fade, CONFIG.lod.bondAlpha / BRACKET.alpha);
  ctx.save();
  ctx.lineCap = 'round';
  drawn.clear();
  for (const [a, b] of level === 'far' ? NONE : pairs) {
    if ((drawn.get(a.id) ?? 0) >= B.max || (drawn.get(b.id) ?? 0) >= B.max) continue;
    drawn.set(a.id, (drawn.get(a.id) ?? 0) + 1);
    drawn.set(b.id, (drawn.get(b.id) ?? 0) + 1);
    bracket(ctx, centerOf(a), centerOf(b), T, px, fade, SOLID);
  }
  if (plan) {
    const g = { x: ghost.col + 0.5, y: ghost.row + 0.5 };
    let k = 0;
    for (const o of plan.partners) {
      if (k++ >= B.max) break;
      bracket(ctx, g, centerOf(o), T, px, 1, DASH);
    }
  }
  ctx.restore();
}

function bracket(ctx, p, q, T, px, fade, dash) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  ctx.setLineDash(dash.length ? dash.map((d) => d * px) : dash);
  ctx.globalAlpha = BRACKET.alpha * fade;
  ctx.strokeStyle = VET_COLORS.brass;
  ctx.lineWidth = 3 * px;
  ctx.beginPath();
  ctx.moveTo((p.x + ux * BRACKET.from) * T, (p.y + uy * BRACKET.from) * T);
  ctx.lineTo((q.x - ux * BRACKET.from) * T, (q.y - uy * BRACKET.from) * T);
  ctx.stroke();
  ctx.setLineDash(SOLID);
  ctx.globalAlpha = BRACKET.rivetAlpha * fade;
  ctx.fillStyle = VET_COLORS.rivet;
  const r = Math.max(BRACKET.rivetR * T, 1.5 * px);
  ctx.beginPath();
  ctx.arc((p.x + ux * BRACKET.rivet) * T, (p.y + uy * BRACKET.rivet) * T, r, 0, Math.PI * 2);
  ctx.moveTo((q.x - ux * BRACKET.rivet) * T + r, (q.y - uy * BRACKET.rivet) * T);
  ctx.arc((q.x - ux * BRACKET.rivet) * T, (q.y - uy * BRACKET.rivet) * T, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
