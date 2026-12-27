// Build previews: ground choices (hills, forest, rock, ore), green pair dots, wall ghosts. Draws only, never changes state.
import { CONFIG } from './config.js';
import { THEME, alpha } from './theme.js';
import { buildRadius, hillGap, siteRule } from './sim/terrain.js';
import { drawWallLine } from './render-walls.js';
import { anchorEdge } from './sim/detour.js';
import { hillOutline } from './landscape.js';
import { TEXT } from './texts.js';

const A = THEME.accent;
const TAU = Math.PI * 2;

/** drawBadge(x, y, text, z, ink, fill) comes from the main renderer, so signs look the same everywhere. */
export function createPreviewPainter(ctx, { drawBadge }) {
  /** Der Ort zählt: while a tower waits for its spot, every free hill shows a dashed ring and its range bonus. */
  function drawGroundChoices(state, terrain, placement, z, now, sheetEdge) {
    const rule = siteRule(placement.type);
    if (!rule) return;
    const p = placement.preview;
    ctx.save();
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -now * 12;
    ctx.strokeStyle = alpha(A.select, 0.8);
    ctx.lineWidth = 3 / z;
    for (const c of terrain.hills) {
      const [x, y, r] = c;
      if (Math.hypot(x, y) - r > buildRadius(state)) continue;
      // Taken hills stay quiet (one tower per hill is enough to read).
      if (state.slots.some(s => s.building && !s.building.ruined && s.kind !== 'wall' && hillGap([c], s.x, s.y) < 0)) continue;
      hillOutline(ctx, c); // NK-185: the ring follows the hill's ridge
      ctx.stroke();
      if (x < sheetEdge && (!p || Math.hypot(p.x - x, p.y - y) > r)) {
        drawBadge(x, y - r * 0.55, '▲ ' + TEXT.plus(rule.amount(terrain), rule.unit), z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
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
      const text = '● ' + TEXT.synergy(rule);
      drawBadge(partner.x, partner.y - CONFIG.map.slotRadius * 2.2, text, z, THEME.ui.text, alpha(THEME.ui.panel, 0.92));
    }
  }

  /** The wall tool: small squares along forest, rock and water inside the village ground. There a wall ends tight; a hill has none. */
  let anchorKey = null, anchorPath = null;
  function drawAnchors(terrain, radius, z) {
    if (anchorKey !== terrain || anchorPath.radius !== radius) {
      anchorKey = terrain;
      anchorPath = new Path2D(); anchorPath.radius = radius;
      const pts = anchorEdge(terrain, radius);
      for (let i = 0; i < pts.length; i += 2) anchorPath.rect(pts[i] - 4.5, pts[i + 1] - 4.5, 9, 9);
    }
    // Small light squares with a green rim (the round green dots are the pair bonus).
    ctx.fillStyle = A.pairRim; ctx.fill(anchorPath);
    ctx.strokeStyle = A.pair; ctx.lineWidth = 2; ctx.stroke(anchorPath);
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
  function drawWallLineGhost(line, z, blend, look = 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = A.ghostRim; ctx.lineWidth = 22 + 6 / z;
    ctx.beginPath(); ctx.moveTo(line.start.x, line.start.y - 6); ctx.lineTo(line.end.x, line.end.y - 6); ctx.stroke();
    ctx.globalAlpha = 0.85;
    drawWallLine(ctx, line, blend, look);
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

  /** A piece that cannot stand: a red dashed line with a dark rim. */
  function drawRedPiece(a, b, z) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const [color, w, dash] of [[A.ghostRim, 14, null], [A.preview, 8, [14, 12]]]) {
      ctx.strokeStyle = color; ctx.lineWidth = w / Math.min(1, z);
      ctx.setLineDash(dash ?? []);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }

  /** The wall under the finger (wall-draft.js): fixed pieces, the live piece (red when it cannot stand), corner posts,
   * the snap point with its ring, and beside the finger – never under it – length and price or the reason. */
  function drawWallDraft(draft, cam, z, blend, now, look) {
    const { pts, end, finger, reason } = draft;
    const W = CONFIG.placement.wallLine;
    const from = pts.at(-1);
    for (let i = 1; i < pts.length; i++) drawWallLineGhost({ start: pts[i - 1], end: pts[i] }, z, blend, look);
    const live = Math.hypot(end.x - from.x, end.y - from.y);
    if (reason) drawRedPiece(from, end, z);
    else if (live >= 1) drawWallLineGhost({ start: from, end }, z, blend, look);
    ctx.save();
    // A straight angle shows its ray beyond the finger.
    if (end.snap === 'angle' && live > 1) {
      const ux = (end.x - from.x) / live; const uy = (end.y - from.y) / live;
      ctx.setLineDash([6 / z, 8 / z]);
      ctx.strokeStyle = alpha(A.select, 0.9); ctx.lineWidth = 2.5 / z;
      ctx.beginPath(); ctx.moveTo(end.x, end.y); ctx.lineTo(end.x + ux * 90 / z, end.y + uy * 90 / z); ctx.stroke();
      ctx.setLineDash([]);
    }
    // Corners: a post each; the newest one pops.
    for (let i = 0; i < pts.length; i++) {
      const pop = i === pts.length - 1 && i > 0 ? Math.max(0, 1 - (now - draft.cornerAt) / 0.3) : 0;
      ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, (7 + 9 * pop) / Math.min(1, z), 0, TAU);
      ctx.fillStyle = A.select; ctx.fill();
      ctx.strokeStyle = A.ghostRim; ctx.lineWidth = 2.5 / z; ctx.stroke();
    }
    // The snap point: a ring wider than the fingertip, so the hold shows around the finger.
    if (end.snap && end.snap !== 'angle') {
      const pop = Math.max(0, 1 - (now - draft.snapAt) / 0.16);
      ctx.beginPath(); ctx.arc(end.x, end.y, (W.fingerSnap + 4) / z * (1 + 0.35 * pop), 0, TAU);
      ctx.strokeStyle = A.ghostRim; ctx.lineWidth = 6 / z; ctx.stroke();
      ctx.strokeStyle = A.select; ctx.lineWidth = 3.5 / z; ctx.stroke();
      ctx.beginPath(); ctx.arc(end.x, end.y, 5 / z, 0, TAU); ctx.fillStyle = A.select; ctx.fill();
    }
    ctx.restore();
    // The label: above the finger; near the top edge beside it.
    const L = W.label;
    const high = finger.y < L.top;
    const sx = high ? finger.x + (finger.x > cam.viewW / 2 ? -L.side : L.side) : finger.x;
    const sy = high ? finger.y : finger.y - L.up;
    const x = (sx - cam.viewW / 2) / z + cam.x; const y = (sy - cam.viewH / 2) / z + cam.y;
    if (reason) drawBadge(x, y, '✕ ' + reason, z, THEME.ui.nightText, THEME.ui.danger);
    else {
      const text = TEXT.draw.label(draft.cost, end.label);
      drawBadge(x, y, text, z, THEME.ui.text, THEME.ui.panel);
    }
  }

  /** Long press on a wall piece: the ring fills around the finger until the piece comes down. */
  function drawHoldRing(press, z, now, seconds) {
    const { delay, radius } = CONFIG.placement.wallLine.holdRing;
    const t = (now - press.t - delay) / (seconds - delay);
    if (t <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(press.x, press.y, radius / z, 0, TAU);
    ctx.strokeStyle = alpha(A.ghostRim, 0.55); ctx.lineWidth = 9 / z; ctx.stroke();
    ctx.beginPath(); ctx.arc(press.x, press.y, radius / z, -TAU / 4, -TAU / 4 + TAU * Math.min(1, t));
    ctx.strokeStyle = A.preview; ctx.lineWidth = 6 / z; ctx.stroke();
    ctx.restore();
  }

  return { drawGroundChoices, drawPairSpots, drawAnchors, drawRingPlan, drawWallGhost, drawWallLineGhost, drawWallDraft, drawHoldRing };
}
