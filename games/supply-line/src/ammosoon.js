// QA 2026-12-04 (Frostsee W5–8): which towers really run dry soon – pure, no DOM, testable with bot states.
// The line „Munition reicht noch ~N s“ came 2–12 times per wave while every magazine was fed: a fed magazine is a
// saw (it falls while the tower fires and jumps back when a carrier arrives). A tower now counts only when
// 1. the forecast from the falling stock says it lasts ≤ CONFIG.ammoSoon.seconds (as before, ammoLeftSeconds), and
// 2. its supply does not keep up: no carrier is on the way although the stock is under the refill mark, or the lows
//    of the saw fall (flow.lowDrain), and
// 3. both hold for CONFIG.ammoSoon.holdSeconds (no blink for a single tick between request and dispatch).
import { CONFIG } from './config.js';
import { def, getNetwork, centerOf, netRadius } from './sim/network.js';
import { capOf, checkDepotUpgrade } from './sim/tech.js';
import { ammoLeftSeconds } from './flow.js';
import { dryStep, nodeStep } from './netplan.js';

/** Stock under which the tower asks for a carrier (logistics.dispatch). */
export function refillMark(state, b, g) {
  return capOf(state, b, g) * CONFIG.logistics.requestBelow;
}

/** Seconds of ammo tower b has left when its supply does not keep up, else null (see the head of the file). */
export function soonSeconds(state, flow, b) {
  const tw = def(b.type).tower;
  if (!tw || b.status === 'noAmmo' || b.status === 'offline') return null;
  const A = CONFIG.ammoSoon;
  const g = tw.ammo;
  const have = b.input[g] ?? 0;
  const mark = refillMark(state, b, g);
  const noCarrier = have + (b.incoming?.[g] ?? 0) < mark;
  if (!noCarrier && !(flow.lowDrain(state, b, g, A.window, A.minSeconds, mark) > 0)) return null;
  return ammoLeftSeconds(have, flow.drain(state, b, g, A.window, A.minSeconds), A);
}

/**
 * A watch over the towers: update(state, flow) returns [{ id, secs }], fewest seconds first, with the towers whose
 * forecast held for CONFIG.ammoSoon.holdSeconds. Outside a wave the list is empty and the watch forgets.
 */
export function createSoonWatch() {
  const since = new Map();
  function update(state, flow) {
    const out = [];
    if (state.phase !== 'wave') { since.clear(); return out; }
    const hold = CONFIG.ammoSoon.holdSeconds;
    for (const b of state.buildings) {
      if (!def(b.type).tower) continue;
      const secs = soonSeconds(state, flow, b);
      if (secs === null) { since.delete(b.id); continue; }
      if (!since.has(b.id)) since.set(b.id, state.time);
      if (state.time - since.get(b.id) >= hold) out.push({ id: b.id, secs });
    }
    for (const id of since.keys()) if (!state.buildings.some((b) => b.id === id)) since.delete(id);
    out.sort((a, z) => a.secs - z.secs || a.id - z.id);
    return out;
  }
  return { update, reset: () => since.clear() };
}

/**
 * The step for the line: the step of the empty warning (dryStep); but a tower that stands inside the radius of its
 * own node gets no help from a new depot – then that node must deliver faster („Baue das HQ aus“, nodeStep).
 * Null when nothing is measured (the caller falls back to the chain text, actDry).
 */
export function soonStep(state, b, ids) {
  const step = dryStep(state, b.type, ids);
  if (step && step.kind !== 'net') return step;
  const net = getNetwork(state);
  const home = net.depotById.get(net.homeOf.get(b.id));
  if (!home || home === b) return step;
  const c = centerOf(b);
  const h = centerOf(home);
  if (Math.hypot(c.x - h.x, c.y - h.y) > netRadius(state, home)) return step;
  return checkDepotUpgrade(state, home).rule === 'max' ? null : nodeStep(home);
}
