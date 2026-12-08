// Build previews: hills for towers, green pair dots, wall ghosts. Draws only, never changes state.
import { CONFIG } from './config.js';
import { synergyText } from './drawing.js';
import { THEME, alpha } from './theme.js';
import { siteRule } from './sim/terrain.js';
import { drawWallLine } from './landscape.js';

const A = THEME.accent;
const TAU = Math.PI * 2;

/** drawBadge(x, y, text, z, ink, fill) comes from the main renderer, so signs look the same everywhere. */
export function createPreviewPainter(ctx, { glow, drawBadge }) {
  /** While a tower waits for its spot: every hill in the build area shows its range bonus, so the hill is a choice. */
  /** Hills the tower may still take: dashed ring and bonus sign. Taken hills stay quiet; signs keep clear of the build panel. */
  function drawHillChoices(state, terrain, placement, z, now, sheetEdge) {
    const rule = siteRule(placement.type);
    if (rule?.ground !== 'hill' || !terrain.hills) return;
    const text = '▲ +' + rule.amount(terrain) + ' ' + rule.unit;
    const p = placement.preview;
    ctx.save();
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -now * 12;
    ctx.strokeStyle = alpha(A.select, 0.8);
    ctx.lineWidth = 3 / z;
    ctx.font = `700 ${17 / z}px ${THEME.font}`;
    const half = ctx.measureText(text).width / 2 + 20 / z;
    for (const [x, y, r] of terrain.hills) {
      if (Math.hypot(x, y) - r > terrain.buildRadius) continue;
      if (state.slots.some(s => s.building && !s.building.ruined && s.kind !== 'wall' && Math.hypot(s.x - x, s.y - y) < r)) continue;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      if (x < sheetEdge && (!p || Math.hypot(p.x - x, p.y - y) > r)) {
        drawBadge(Math.min(x, sheetEdge - half), y - r * 0.55, text, z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
      }
    }
    ctx.restore();
  }

  /** Pair bonuses before placing: green dots on free ground where the new building pairs, a sign at each partner. */
  function drawPairSpots(placement, z, now, sheetEdge) {
    const { dots, spots } = placement;
    if (!dots?.length || placement.wallLine) return;
    const r = Math.max(4.5, 3 / z) * (1 + 0.12 * Math.sin(now * 3));
    ctx.beginPath();
    for (const { x, y } of dots) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    ctx.fillStyle = A.pair; ctx.fill();
    ctx.strokeStyle = A.pairRim; ctx.lineWidth = 2 / z; ctx.stroke();
    const shown = placement.links ?? [];
    ctx.font = `700 ${17 / z}px ${THEME.font}`;
    for (const { partner, rule } of spots) {
      if (partner.x > sheetEdge || shown.some(l => l.partner === partner)) continue;
      const text = '● ' + synergyText(rule, true);
      const half = ctx.measureText(text).width / 2 + 20 / z;
      drawBadge(Math.min(partner.x, sheetEdge - half), partner.y - CONFIG.map.slotRadius * 2.2, text, z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
    }
  }

  /** Road-barrier preview: the seven stakes of a palisade across the road, with a dark rim. */
  function drawWallGhost(x, y, ux, uy, z) {
    const px = -uy; const py = ux; const half = 3 * 8 + 6;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = A.ghostRim; ctx.lineWidth = 16 + 6 / z;
    ctx.beginPath(); ctx.moveTo(x - px * half, y - py * half); ctx.lineTo(x + px * half, y + py * half); ctx.stroke();
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 9;
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = i % 2 ? A.wood : A.woodDark;
      const cx = x + px * i * 8; const cy = y + py * i * 8;
      ctx.beginPath(); ctx.moveTo(cx - ux * 6, cy - uy * 6); ctx.lineTo(cx + ux * 6, cy + uy * 6); ctx.stroke();
    }
    ctx.restore();
  }

  /** The planned wall in its real shape, half see-through, with a dark rim. */
  function drawWallLineGhost(line, z, blend) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = A.ghostRim; ctx.lineWidth = 22 + 6 / z;
    ctx.beginPath(); ctx.moveTo(line.start.x, line.start.y - 6); ctx.lineTo(line.end.x, line.end.y - 6); ctx.stroke();
    ctx.globalAlpha = 0.85;
    drawWallLine(ctx, line, blend, glow);
    ctx.restore();
  }

  return { drawHillChoices, drawPairSpots, drawWallGhost, drawWallLineGhost };
}
