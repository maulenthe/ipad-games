// Steering: one rule for every unit, in the workshop (its start) and in a wave (its course right now).
// The player drags towards a point; what that point means depends on the path of the unit.
import { CONFIG } from '../config.js';
import { placeAtHome, lineReach, eightPoint } from './state.js';

const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2, R = CONFIG.orbitRange;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** How a drag steers a unit type: 'aim' (direction) · 'ring' (circle and turn) · 'axis' (turns the line) · 'turn' (turns the eight) · 'move'. */
export function steerKind(type) {
  const def = CONFIG.units[type];
  return def.steer || { bounce: 'aim', orbit: 'ring', line: 'axis', eight: 'turn' }[def.path];
}

/**
 * Steers unit `u` towards the point (x, y). `wave` = true changes its course right now (position and speed), else
 * its start in the next wave. A drag of a ring sets the circle (distance to the core) and, when it runs along the
 * circle (in a wave), the way round. Pure: changes nothing but `u` (the path preview steers a copy).
 */
export function steerUnit(u, x, y, wave) {
  const kind = steerKind(u.type), ang = Math.atan2(y - CY, x - CX);
  if (kind === 'aim') {
    const a = Math.atan2(y - (wave ? u.y : u.hy), x - (wave ? u.x : u.hx));
    if (wave) { u.vx = Math.cos(a) * u.spd; u.vy = Math.sin(a) * u.spd; u.ang = a; } else { u.ha = a; placeAtHome(u); }
  } else if (kind === 'move') {
    const A = CONFIG.homeArea;
    if (wave) { u.x = clamp(x, 30, W - 30); u.y = clamp(y, 30, H - 30); u.px = u.x; u.py = u.y; }
    else { u.hx = clamp(x, W * A.side, W * (1 - A.side)); u.hy = clamp(y, H * A.top, H * A.bottom); placeAtHome(u); }
  } else if (kind === 'ring') {
    const r = clamp(Math.hypot(x - CX, y - CY), R[0], R[1]);
    if (wave) {
      // Sideways along the circle turns the way round (cross product of radius and drag); straight in or out keeps it.
      const rx = u.x - CX, ry = u.y - CY, dx = x - u.x, dy = y - u.y, side = rx * dy - ry * dx;
      if (Math.abs(side) > 0.35 * Math.hypot(rx, ry) * Math.hypot(dx, dy)) u.dir = side > 0 ? 1 : -1;
      u.orbit = r; u.oa = Math.atan2(ry, rx); u.x = CX + Math.cos(u.oa) * r; u.y = CY + Math.sin(u.oa) * r; u.ang = u.oa + u.dir * Math.PI / 2;
    } else { u.hr = r; u.ha = ang; placeAtHome(u); }
  } else if (kind === 'axis') {
    const a = ang < 0 ? ang + Math.PI : ang; // an axis has no direction: keep it in [0, π)
    if (wave) {
      u.ha = a;
      const reach = lineReach(u);
      u.s = clamp((u.x - CX) * Math.cos(a) + (u.y - CY) * Math.sin(a), -reach, reach);
      u.x = CX + Math.cos(a) * u.s; u.y = CY + Math.sin(a) * u.s; u.ang = u.dir > 0 ? a : a + Math.PI;
    } else { u.ha = a; placeAtHome(u); }
  } else { // the eight turns as a whole
    u.ha = ang;
    if (wave) { eightPoint(u, u.oa); if (u.dir < 0) u.ang += Math.PI; } else placeAtHome(u);
  }
}

/** Workshop: the start of unit `id` follows the finger at (x, y). */
export function placeUnit(state, id, x, y) {
  const u = state.units.find(o => o.id === id);
  if (!u || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  steerUnit(u, x, y, false);
  return true;
}
