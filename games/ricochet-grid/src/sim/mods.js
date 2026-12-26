// Everything that changes numbers: the core and the items add up to one table of sums `state.rt.m`.
// The six values the player sees (CONFIG.values) come from the same table.
import { CONFIG } from '../config.js';
import { equip } from './state.js';

function sums(state, extra) {
  const m = {};
  const add = (fx) => { for (const key of Object.keys(fx)) m[key] = (m[key] || 0) + fx[key]; };
  add(CONFIG.cores[state.kind].fx);
  for (const id of state.items) add(CONFIG.items[id].fx);
  if (extra) add(CONFIG.items[extra].fx);
  return m;
}

/**
 * One of the six values with its floor (CONFIG.values): the sum of all effects in `m` on `key`, plus `extra`.
 * Shares come as a number around 0 (0.15 = +15 %). The sim and the list in the shop both read it here.
 */
export function value(m, key, extra = 0) {
  const v = CONFIG.values[key];
  return Math.max(v.min, (v.base || 0) + (m[key] || 0) + extra);
}

/** Rebuilds the sums and every value that depends on them. Call after any change of units or items. */
export function recalc(state) {
  const m = state.rt.m = sums(state);
  const max = value(m, 'hp'), grown = max - state.core.maxHp;
  state.core.maxHp = max;
  state.core.hp = Math.max(1, Math.min(max, state.core.hp + Math.max(0, grown)));
  for (const u of state.units) equip(u, m);
  return m;
}

/** The six values as shown in the shop; `item` = id of an item to add (for before → after). */
export function values(state, item) {
  const m = item ? sums(state, item) : state.rt.m, out = {};
  for (const key of Object.keys(CONFIG.values)) {
    const v = CONFIG.values[key];
    out[key] = v.pct ? Math.round(value(m, key) * 100) : value(m, key);
  }
  return out;
}

export function interestCap(state) { return CONFIG.economy.interestCap + (state.rt.m.interestCap || 0); }
/** Light the player needs saved for one point of interest. */
export function interestPer(state) { return Math.max(4, CONFIG.economy.interestPer - (state.rt.m.interestPer || 0)); }
