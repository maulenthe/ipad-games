// Shared helpers for simulation tests (not a test file itself).
import { CONFIG } from '../src/config.js';
import { createState, step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';

export const DT = 1 / CONFIG.sim.tickRate;

/** Run the simulation for `days` game days (or until game over). */
export function runDays(state, days) {
  const n = Math.round((days * CONFIG.time.secondsPerDay) / DT);
  for (let i = 0; i < n && !isOver(state); i++) step(state, DT);
}

export function act(state, action) {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(`${action.type} fehlgeschlagen: ${r.reason}`);
  return r;
}

/**
 * Scripted bot: opens the given routes with one plane each, then once per day adds a plane
 * to the most crowded route (if `expand`) while keeping a cash reserve.
 */
export function playBot({ routes, days, seed = 1, expand = true, reserve = 300_000 }) {
  const s = createState(seed);
  for (const [a, b] of routes) {
    const r = act(s, { type: 'openRoute', a, b });
    act(s, { type: 'addPlane', routeId: r.routeId });
  }
  for (let d = 0; d < days && !isOver(s); d++) {
    runDays(s, 1);
    if (!expand) continue;
    let worst = null;
    let worstWait = 0;
    for (const r of s.routes) {
      let w = 0;
      for (const id of [r.a, r.b]) for (const b of s.airports[id].waiting) if (b.dest === (id === r.a ? r.b : r.a)) w += b.n;
      const perPlane = w / s.planes.filter((p) => p.route === r.id).length;
      if (perPlane > worstWait) { worstWait = perPlane; worst = r; }
    }
    if (worst && worstWait > 150 && s.cash > CONFIG.planes.narrow.price + reserve) {
      act(s, { type: 'addPlane', routeId: worst.id });
    }
  }
  return s;
}
