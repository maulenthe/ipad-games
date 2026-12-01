// Placement preview at the finger (SL-018): what a building would cover on a tile, before it is built.
// Pure view data (no DOM): main.js feeds it to render.js while the player drags a building over the map.
import { CONFIG } from './config.js';
import { checkPlacement, buildingAt } from './sim/buildings.js';
import { def, centerOf, getNetwork } from './sim/network.js';
import { statsFor } from './sim/towers.js';
import { depotGain, gainLabel } from './netplan.js';
import { wouldBreak } from './sim/challenge.js';

/** Would a tower at the tile centre (cx, cy) get the signal bonus? (Same rule as signalFactor.) */
function signalAt(state, cx, cy) {
  const net = getNetwork(state);
  for (const s of state.buildings) {
    const sup = def(s.type).support;
    if (!sup?.rangeBonus || !net.online(s)) continue;
    const c = centerOf(s);
    if (Math.hypot(c.x - cx, c.y - cy) <= sup.radius + 1e-9) return true;
  }
  return false;
}

/**
 * Preview of building `type` at (col, row):
 * { type, col, row, size, cx, cy, ok, reason, range, minRange, net, support, signal, service, serves, gain, label, breaks } (radii in tiles, 0 = none).
 * range already includes the signal bonus (towers are built at tier 0).
 */
export function placementPreview(state, type, col, row) {
  const d = def(type);
  const check = checkPlacement(state, type, col, row);
  const size = d?.size ?? 1;
  const p = {
    type, col, row, size, cx: col + size / 2, cy: row + size / 2,
    ok: check.ok, reason: check.ok ? null : check.reason,
    range: 0, minRange: 0, net: 0, support: 0, signal: false, service: false, serves: null, gain: null, label: null,
    breaks: check.ok && wouldBreak(state, { type: 'build', building: type }), // map challenge (third star)
  };
  if (!d) return p;
  if (d.tower) {
    const t = statsFor(type, 0, 0);
    p.signal = signalAt(state, p.cx, p.cy);
    p.range = t.range * (p.signal ? 1 + CONFIG.buildings.signal.support.rangeBonus : 1);
    p.minRange = t.minRange ?? 0;
  }
  if (d.depot) {
    p.net = d.depot.radius;
    // SL-023: new tiles and buildings that come online, plus a short label at the finger.
    if (check.ok) { p.gain = depotGain(state, type, col, row); p.label = gainLabel(p.gain); }
  }
  if (d.support) p.support = d.support.radius;
  if (d.service) {
    // SL-014: towers in reach of the new hall (centres in tiles). They switch to it if it is their nearest hall.
    p.service = true;
    p.serves = [];
    for (const t of state.buildings) {
      if (!def(t.type).tower) continue;
      const c = centerOf(t);
      if (Math.hypot(c.x - p.cx, c.y - p.cy) <= d.support.radius + 1e-9) p.serves.push(c);
    }
  }
  if (p.breaks) p.label = `${p.label ? `${p.label} · ` : ''}⚠ verfehlt die Herausforderung`;
  return p;
}

/**
 * SL-030: screen spot of the ✓ button for a pinned preview whose tile rectangle spans a..b (screen px).
 * Prefers the right side of the building, then the left, then above; always inside the free screen area.
 * Returns { x, y, w, h, ok, cost, breaks } (x, y = top-left corner; breaks: QA 2026-12-01, the button warns
 * in red „★ verlieren“ when this build breaks the map challenge).
 */
export function confirmPlace(a, b, viewW, viewH, ok, cost, breaks = false) {
  const C = { ...CONFIG.buildConfirm, w: breaks ? CONFIG.buildConfirm.wWarn : CONFIG.buildConfirm.w };
  const midY = (a.y + b.y) / 2;
  let x = b.x + C.gap;
  let y = midY - C.h / 2;
  if (x + C.w > viewW - C.margin) x = a.x - C.gap - C.w; // no room on the right: left side
  if (x < C.margin) { x = (a.x + b.x) / 2 - C.w / 2; y = a.y - C.gap - C.h; } // no room on either side: above
  x = Math.max(C.margin, Math.min(viewW - C.margin - C.w, x));
  y = Math.max(C.top, Math.min(viewH - C.bottom - C.h, y));
  return { x: Math.round(x), y: Math.round(y), w: C.w, h: C.h, ok, cost, breaks: !!breaks };
}

/**
 * QA 2026-11-30: what a tap in build mode means. A tap on an own building shows that building
 * (build mode ends, its panel opens); a tap on a free tile pins the preview.
 * Returns { select: building } or { pin: true }.
 */
export function buildTap(state, col, row) {
  const b = buildingAt(state, col, row);
  return b ? { select: b } : { pin: true };
}
