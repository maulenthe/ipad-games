// Wartungshalle (SL-014, VISION §6): a support building that maintains the towers in its radius.
// It burns 1 iron per `ironSeconds` of wave time while it serves at least one tower.
// Modes: "Schnellfeuer" (towers fire faster) or "Sparbetrieb" (towers use less ammo per shot).
// A tower is served only by the nearest online hall in reach (no stacking).
import { CONFIG } from '../config.js';
import { def, getNetwork, centerOf } from './network.js';

const cache = new WeakMap(); // state -> { rev, n, byTower: Map towerId -> hall, count: Map hallId -> n }

/** Whether type is a maintenance hall. */
export function isHall(type) {
  return !!def(type)?.service;
}

/** Mode config of a hall ({ name, rate?, ammo?, desc }). */
export function modeOf(h) {
  const S = def(h.type).service;
  return S.modes[h.mode] ?? S.modes[S.order[0]];
}

/** Assignment tower -> nearest online hall within its radius (cached per network revision). */
function assignment(state) {
  let c = cache.get(state);
  if (c && c.rev === state.netRev && c.n === state.buildings.length) return c;
  const net = getNetwork(state);
  const halls = state.buildings.filter((h) => isHall(h.type) && net.online(h));
  const byTower = new Map();
  const count = new Map();
  for (const h of halls) count.set(h.id, 0);
  if (halls.length) {
    for (const t of state.buildings) {
      if (!def(t.type).tower) continue;
      const tc = centerOf(t);
      let best = null;
      let bestD = Infinity;
      for (const h of halls) {
        const hc = centerOf(h);
        const d = Math.hypot(tc.x - hc.x, tc.y - hc.y);
        if (d > def(h.type).support.radius + 1e-9) continue;
        if (d < bestD - 1e-9 || (Math.abs(d - bestD) <= 1e-9 && h.id < best.id)) { bestD = d; best = h; }
      }
      if (best) { byTower.set(t.id, best); count.set(best.id, count.get(best.id) + 1); }
    }
  }
  c = { rev: state.netRev, n: state.buildings.length, byTower, count };
  cache.set(state, c);
  return c;
}

/** The hall that serves tower b, or null. */
export function hallOf(state, b) {
  return assignment(state).byTower.get(b.id) ?? null;
}

/** Number of towers a hall serves. */
export function servedCount(state, h) {
  return assignment(state).count.get(h.id) ?? 0;
}

/** Towers served by hall h (for the selection highlight). */
export function servedTowers(state, h) {
  const { byTower } = assignment(state);
  return state.buildings.filter((t) => byTower.get(t.id) === h);
}

/** The active effect on tower b: the mode config of its hall when that hall has iron loaded, else null. */
export function serviceOn(state, b) {
  const h = hallOf(state, b);
  return h && h.charge > 0 ? modeOf(h) : null;
}

/** Fire-rate factor for tower b (1 = no maintenance). */
export function rateFactor(state, b) {
  return serviceOn(state, b)?.rate ?? 1;
}

/** Ammo factor per shot for tower b (1 = no maintenance). */
export function ammoFactor(state, b) {
  return serviceOn(state, b)?.ammo ?? 1;
}

/**
 * Halls load 1 iron when their charge is used up and they serve a tower; the charge runs down
 * only during a wave. Status: working | noInput | idle (no tower in reach) | offline.
 */
export function stepService(state, dt) {
  const net = getNetwork(state);
  for (const h of state.buildings) {
    const S = def(h.type).service;
    if (!S) continue;
    if (!net.online(h)) { h.status = 'offline'; h.working = false; continue; }
    const n = servedCount(state, h);
    if (n === 0) { h.status = 'idle'; h.working = false; continue; }
    if (h.charge <= 0 && h.input.iron >= 1) {
      h.input.iron -= 1;
      h.used.iron = (h.used.iron ?? 0) + 1;
      h.charge = S.ironSeconds;
    }
    if (h.charge > 0 && state.phase === 'wave') h.charge = Math.max(0, h.charge - dt);
    h.working = h.charge > 0;
    h.status = h.working ? 'working' : 'noInput';
  }
}

/** Sets the mode of hall h. { ok } or { ok: false, reason }. */
export function setMode(h, mode) {
  const S = def(h.type).service;
  if (!S.modes[mode]) return { ok: false, reason: 'Unbekannter Modus' };
  h.mode = mode;
  return { ok: true };
}
