// Everything that changes numbers: the core, boosts and the tree add up to one table of effect deltas
// `state.rt.m` (key -> sum). Units read their own values from it through equip().
import { CONFIG } from '../config.js';
import { equip, placeAtHome } from './state.js';
import { addTree } from './tree.js';

/** Rebuilds the effect table and every value that depends on it. Call after any change of units, boosts or the tree. */
export function recalc(state) {
  const m = {};
  const add = (fx) => { for (const key of Object.keys(fx)) m[key] = (m[key] || 0) + fx[key]; };
  add(CONFIG.cores[state.kind].fx);
  for (const mod of state.modules) add(CONFIG.modules[mod.id].fx);
  addTree(state, add);
  state.rt.m = m;
  // The core grows and shrinks with its boosts; new strength arrives full, lost strength is cut off.
  const max = Math.max(10, CONFIG.core.hp + (m.coreHp || 0)), grown = max - state.core.maxHp;
  state.core.maxHp = max;
  state.core.hp = grown > 0 ? state.core.hp + grown : Math.min(state.core.hp, max);
  for (const u of state.units) { equip(u, m); placeAtHome(u); }
  return m;
}

export function interestCap(state) { return CONFIG.economy.interestCap + (state.rt.m.interestCap || 0); }
/** Light the player needs saved for one point of interest. */
export function interestPer(state) { return Math.max(4, CONFIG.economy.interestPer - (state.rt.m.interestPer || 0)); }
