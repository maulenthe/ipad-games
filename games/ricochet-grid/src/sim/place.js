// Setting things by hand in the workshop: aim of every unit, start point (tree node "Leitstand") and mirror walls.
import { CONFIG } from '../config.js';
import { placeAtHome } from './state.js';
import { placeable } from './mods.js';
import { respaceOrbit } from './shop.js';

const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Aims the unit `id`. Bouncers take a direction `a` and – when the Leitstand has freed them (the first units in the
 * list, two per level) – a start point (x, y). Units on a ring, an axis or the figure of eight turn towards the
 * point (their path is fixed around the core).
 */
export function placeUnit(state, id, x, y, a) {
  const at = state.units.findIndex(u => u.id === id);
  if (at < 0) return false;
  const u = state.units[at], def = CONFIG.units[u.type], area = CONFIG.homeArea;
  const hasPoint = Number.isFinite(x) && Number.isFinite(y);
  if (def.path === 'bounce') {
    const free = hasPoint && at < placeable(state);
    if (!free && !Number.isFinite(a)) return false;
    if (free) { u.hx = clamp(x, W * area.side, W * (1 - area.side)); u.hy = clamp(y, H * area.top, H * area.bottom); }
    if (Number.isFinite(a)) u.ha = a;
  } else if (hasPoint) {
    const ang = Math.atan2(y - CY, x - CX);
    if (def.path === 'line') u.ha = ang < 0 ? ang + Math.PI : ang; // an axis has no direction: keep it in [0, π)
    else if (def.path === 'eight') u.ha = ang; // the eight turns as a whole, its start lies under the finger
    else { u.ha = ang; rotateRing(state, u); }
  } else return false;
  placeAtHome(u);
  return true;
}

/** A ring keeps its even spacing: moving one unit turns the whole ring. */
function rotateRing(state, u) {
  const ring = state.units.filter(o => CONFIG.units[o.type].path === 'orbit' && CONFIG.units[o.type].orbit === CONFIG.units[u.type].orbit);
  const k = ring.indexOf(u);
  ring[0].ha = u.ha - (Math.PI * 2 * k) / ring.length;
  respaceOrbit(state);
}

/** Moves mirror wall `i` to (x, y) and/or sets its angle in steps. It keeps its distance to the core and to the frame. */
export function placeBand(state, i, x, y, a) {
  const band = state.bands[i], B = CONFIG.band;
  if (!band) return false;
  if (Number.isFinite(x) && Number.isFinite(y)) {
    let bx = clamp(x, B.margin, W - B.margin), by = clamp(y, B.margin, H - B.margin);
    const d = Math.hypot(bx - CX, by - CY);
    if (d < B.coreGap) { const k = B.coreGap / (d || 1); bx = CX + (bx - CX || 1) * k; by = CY + (by - CY) * k; }
    band.x = bx; band.y = by;
  }
  if (Number.isFinite(a)) band.a = ((Math.round(a) % 12) + 12) % 12; // 12 steps of 15° make a half turn: a wall has no direction
  return true;
}
