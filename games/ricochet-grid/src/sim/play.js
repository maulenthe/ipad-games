// What the player does inside a running wave: steer a unit (grab → drag → let go) and fire the core pulse.
// Everything runs through applyAction, so a wave plays the same from the same actions.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { hurt } from './enemies.js';
import { steerUnit } from './place.js';

const F = CONFIG.flick, P = CONFIG.pulse, T = CONFIG.tickRate;
const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;

/** The finger takes unit `id`: time slows down (sim/step.js) until flick() or drop(). Needs one charge. */
export function grab(state, id) {
  const rt = state.rt;
  if (rt.focus < 1 || !state.units.some(u => u.id === id)) return false;
  rt.held = id; rt.heldFor = 0;
  return true;
}

/** The finger lets go without a drag: time runs on, nothing is spent. */
export function drop(state) {
  if (state.rt.held < 0) return false;
  state.rt.held = -1;
  return true;
}

/**
 * The held unit is steered towards the point (x, y) (sim/place.js: a bouncer flies there, a ring changes its circle,
 * an axis or the eight turns, the anchor moves there) and takes a push: faster and harder for a short time. Costs one charge.
 */
export function flick(state, x, y) {
  const rt = state.rt, u = state.units.find(o => o.id === rt.held);
  if (!u || !Number.isFinite(x) || !Number.isFinite(y) || rt.focus < 1) return false;
  steerUnit(u, x, y, true);
  if (!(u.kick > 0)) u.power *= F.dmg; // moveUnit() takes the push away again (equip)
  u.kick = Math.round(F.time * T);
  rt.focus -= 1; rt.held = -1;
  state.stats.flicks++;
  emit('flick', u.x, u.y, u.ang, state.units.indexOf(u));
  return true;
}

/** Shock wave of the core: every enemy in reach is hurt and thrown back (bosses and satellites only take the damage). */
export function corePulse(state) {
  const rt = state.rt;
  if (rt.pulseCd > 0) return false;
  rt.pulseCd = Math.round((P.cooldown / (1 + (rt.m.pulseRate || 0))) * T);
  const dmg = P.dmg * (1 + P.growth * (state.wave - 1)), top = rt.top; // halves born from this blow are not hit again
  for (let i = 0; i < top; i++) {
    const e = rt.enemies[i];
    if (!e.alive) continue;
    const dx = e.x - CX, dy = e.y - CY, d = Math.hypot(dx, dy);
    if (d - e.r > P.radius) continue;
    if (!CONFIG.enemies[e.type].boss && e.par < 0) e.kb = Math.round(P.pushTime * T);
    hurt(state, e, dmg, Math.atan2(dy, dx));
  }
  emit('corePulse', CX, CY, P.radius, 0);
  return true;
}
