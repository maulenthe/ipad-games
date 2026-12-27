// Marks around a building on the map (moved out of render.js, Code-Atlas Scheibe 18): the ground shadow (SL-020,
// ART P1.2, ART I1), the HQ name plate („HQ II“, CEO 03.12.) and the rings of the selected building (range, support,
// served towers, network). Pure drawing: reads state, never changes it.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { def, centerOf, netRadius } from './sim/network.js';
import { towerStats, towerRange } from './sim/towers.js';
import { servedTowers } from './sim/service.js';
import { rawKind } from './hallview.js';
import { piecesReady, drawPieceGround } from './pieceview.js';

const TAU = Math.PI * 2;
export const ROMAN_TIER = ['', 'I', 'II', 'III'];

/**
 * SL-020: soft ground shadow (round for towers and ring nodes). ART P1.2: while a piece comes down (`pose`) its shadow
 * stays on the ground, offset ×2 → ×1 and opacity ×0.5 → ×1. Leaves globalAlpha at the pose value (caller resets).
 */
export function drawShadow(ctx, b, x, y, s, pose, ring) {
  const d = def(b.type);
  ctx.globalAlpha = pose ? pose.shadowA : 1;
  if (!ring && piecesReady()) { drawPieceGround(ctx, x, y, s, !!d.tower); return; }
  ctx.fillStyle = THEME.shadow;
  ctx.beginPath();
  if (ring) {
    const N = THEME.role.node;
    ctx.arc(x + s * (0.5 + N.shadowOff * (pose?.shadowOff ?? 1)), y + s * (0.5 + N.shadowOff * (pose?.shadowOff ?? 1)), s * N.shadowR, 0, TAU);
  } else {
    const P = THEME.role.raw;
    const so = d.tower ? [0.05, 0.1] : rawKind(b.type) ? [P.shadowOff, P.shadowOff] : [0.06, 0.1]; // offset (× s) from the body
    const ox = pose ? so[0] * (pose.shadowOff - 1) * s : 0;
    const oy = pose ? so[1] * (pose.shadowOff - 1) * s : 0;
    if (d.tower) ctx.ellipse(x + ox + s * 0.55, y + oy + s * 0.6, s * 0.42, s * 0.38, 0, 0, TAU);
    else if (rawKind(b.type)) { // ART I1: a flat plate casts a low shadow (0.04)
      ctx.roundRect(x + ox + s * ((1 - P.plate) / 2 + P.shadowOff), y + oy + s * ((1 - P.plate) / 2 + P.shadowOff), s * P.plate, s * P.plate, s * P.radius);
    }
    else ctx.roundRect(x + ox + s * 0.1, y + oy + s * 0.14, s * 0.92, s * 0.92, THEME.radius * 2);
  }
  ctx.fill();
}

/**
 * CEO 03.12. („HQ-Ausbau sichtbar“): the plate names the stage too („HQ II“), so the player sees on the map that the
 * HQ grows like a depot. The Vorposten keeps its short plate „V“ (a numeral next to it would read as a number).
 */
export function drawHqPlate(ctx, b, x, y, s) {
  const plate = b.outpost ? CONFIG.buildings.hq.outpost.plate : `HQ ${ROMAN_TIER[b.level ?? 1] ?? ''}`.trim();
  const pw = s * (0.12 + 0.075 * plate.length);
  ctx.fillStyle = THEME.panel;
  ctx.beginPath(); ctx.roundRect(x + (s - pw) / 2, y + s * 0.86, pw, s * 0.2, 5); ctx.fill();
  ctx.strokeStyle = THEME.brass; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = THEME.gold;
  ctx.font = `700 ${Math.round(s * 0.14)}px ${THEME.font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plate, x + s / 2, y + s * 0.965);
  ctx.textBaseline = 'alphabetic';
}

/** The selected building: gold frame, tower range (and dead zone), support radius, served towers, depot network. */
export function drawSelection(ctx, state, b, x, y, s, T) {
  const d = def(b.type);
  ctx.strokeStyle = THEME.gold;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, THEME.radius); ctx.stroke();
  const c = centerOf(b);
  if (d.tower) {
    const ts = towerStats(b);
    ctx.fillStyle = THEME.range;
    ctx.strokeStyle = THEME.rangeEdge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c.x * T, c.y * T, towerRange(state, b, ts) * T, 0, TAU); ctx.fill(); ctx.stroke();
    if (ts.minRange) {
      ctx.fillStyle = THEME.minRange;
      ctx.strokeStyle = THEME.minRangeEdge;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(c.x * T, c.y * T, ts.minRange * T, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (d.support) {
    ctx.strokeStyle = d.service ? THEME.service : THEME.signal;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.arc(c.x * T, c.y * T, d.support.radius * T, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (d.service) {
    // SL-014: a line and a ring to every tower this hall maintains.
    ctx.strokeStyle = THEME.service;
    ctx.lineWidth = 2;
    for (const t of servedTowers(state, b)) {
      const tc = centerOf(t);
      ctx.beginPath(); ctx.moveTo(c.x * T, c.y * T); ctx.lineTo(tc.x * T, tc.y * T); ctx.stroke();
      ctx.beginPath(); ctx.arc(tc.x * T, tc.y * T, T * 0.48, 0, TAU); ctx.stroke();
    }
  }
  if (d.depot) {
    ctx.strokeStyle = THEME.netRing;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(c.x * T, c.y * T, netRadius(state, b) * T, 0, TAU); ctx.stroke();
  }
}
