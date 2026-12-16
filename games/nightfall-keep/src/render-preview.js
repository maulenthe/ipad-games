// Build previews: ground choices (hills, forest, rock, ore), green pair dots, wall ghosts. Draws only, never changes state.
import { CONFIG } from './config.js';
import { synergyText } from './drawing.js';
import { THEME, alpha } from './theme.js';
import { buildRadius, hillGap, siteNeed, siteRule } from './sim/terrain.js';
import { drawWallLine } from './render-walls.js';
import { forestOutline, hillOutline, oreOutline, rockOutline } from './landscape.js';

const A = THEME.accent;
const TAU = Math.PI * 2;

/** drawBadge(x, y, text, z, ink, fill) comes from the main renderer, so signs look the same everywhere. */
export function createPreviewPainter(ctx, { glow, drawBadge }) {
  /** Der Ort zählt: while a building waits for its spot, the ground it wants shows a dashed ring and a sign.
   * Towers: every free hill with its range bonus. Lumber camp, mason, mine: the forest, rock or ore edges in reach. */
  function drawGroundChoices(state, terrain, placement, z, now, sheetEdge) {
    const rule = siteRule(placement.type);
    const need = siteNeed(placement.type);
    const hills = rule?.ground === 'hill';
    const circles = hills ? terrain.hills : need ? terrain[need.circles] : null;
    if (!circles?.length) return;
    const text = hills ? '▲ +' + rule.amount(terrain) + ' ' + rule.unit : '✓ Baue ' + need.label;
    const pad = hills ? 0 : terrain.nearRadius / 2; // needs: the ring runs through the band just outside the edge
    const p = placement.preview;
    ctx.save();
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -now * 12;
    ctx.strokeStyle = alpha(A.select, 0.8);
    ctx.lineWidth = 3 / z;
    const forest = need?.circles === 'forests';
    for (const c of circles) {
      const [x, y, r0] = c;
      const r = r0 + pad;
      if (Math.hypot(x, y) - r > buildRadius(state)) continue;
      // Taken hills stay quiet (one tower per hill is enough to read).
      if (hills && state.slots.some(s => s.building && !s.building.ruined && s.kind !== 'wall' && hillGap([c], s.x, s.y) < 0)) continue;
      if (forest) forestOutline(ctx, c, 1, 0, 0, pad); // NK-182: the ring follows the forest's bays
      else if (hills) hillOutline(ctx, c); // NK-185: and the hill's ridge
      else if (need?.circles === 'rocks') rockOutline(ctx, c, 1, 0, 0, pad); // NK-187: and the rock field's tongues
      else oreOutline(ctx, c, 1, 0, 0, pad); // NK-188: and the gold vein's seam
      ctx.stroke();
      if (x < sheetEdge && (!p || Math.hypot(p.x - x, p.y - y) > r)) {
        drawBadge(x, y - r * 0.55, text, z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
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
    for (const { partner, rule } of spots) {
      if (partner.x > sheetEdge || shown.some(l => l.partner === partner)) continue;
      const text = '● ' + synergyText(rule, true);
      drawBadge(partner.x, partner.y - CONFIG.map.slotRadius * 2.2, text, z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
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

  /** NK-157: the rest of the chosen ring after the first wall, as a dashed trace (dark rim, light core). */
  function drawRingPlan(lines, z) {
    if (!lines?.length) return;
    const { width, dash } = THEME.ringPlan;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([dash / z, dash / z]);
    for (const [color, w] of [[A.ghostRim, width + 4], [THEME.ringPlan.color, width]]) {
      ctx.strokeStyle = color; ctx.lineWidth = w / z;
      ctx.beginPath();
      for (const { start, end } of lines) { ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); }
      ctx.stroke();
    }
    ctx.restore();
  }

  return { drawGroundChoices, drawPairSpots, drawRingPlan, drawWallGhost, drawWallLineGhost };
}
