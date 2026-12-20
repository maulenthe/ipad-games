// Everything that changes numbers: modules, level-up perks and keyword sets add up to one table of
// effect deltas `state.rt.m` (key -> sum). Units read their own values from it through equip().
import { CONFIG } from '../config.js';
import { equip, placeAtHome } from './state.js';
import { addTree } from './tree.js';

/** Parts of a keyword set: every unit type and every module with the keyword counts once. */
export function setCount(state, tag) {
  let n = new Set(state.units.filter(u => CONFIG.units[u.type].tags.includes(tag)).map(u => u.type)).size;
  for (const mod of state.modules) if (CONFIG.modules[mod.id].tags.includes(tag)) n++;
  return n;
}

/** Number of thresholds a count has reached (0–3). */
export function setLevel(tag, count) {
  return CONFIG.sets[tag].at.filter(n => count >= n).length;
}

/** Rebuilds the effect table and every value that depends on it. Call after any change of units, modules or perks. */
export function recalc(state) {
  const m = {};
  const add = (fx, n = 1) => { for (const key of Object.keys(fx)) m[key] = (m[key] || 0) + fx[key] * n; };
  add(CONFIG.cores[state.kind].fx);
  for (const id of Object.keys(state.archive)) { const item = CONFIG.archive.items[id]; if (item) add({ [item.fx]: item.step }, state.archive[id]); }
  for (const mod of state.modules) add(CONFIG.modules[mod.id].fx);
  for (const id of Object.keys(state.perks)) add(CONFIG.perks[id].fx, state.perks[id]);
  addTree(state, add);
  for (const tag of Object.keys(CONFIG.sets)) {
    const level = setLevel(tag, setCount(state, tag));
    if (level) add({ [CONFIG.sets[tag].fx]: CONFIG.sets[tag].values[level - 1] });
  }
  state.rt.m = m;
  // The core grows and shrinks with its modules; new integrity arrives full, lost integrity is cut off.
  const max = Math.max(10, CONFIG.core.hp + (m.coreHp || 0)), grown = max - state.core.maxHp;
  state.core.maxHp = max;
  state.core.hp = grown > 0 ? state.core.hp + grown : Math.min(state.core.hp, max);
  // Every band slot of the tree holds a mirror wall; a new one appears at its standard place.
  const B = CONFIG.band, { w, h } = CONFIG.field;
  while (state.bands.length < (m.walls || 0)) {
    const spot = B.spots[state.bands.length % B.spots.length];
    state.bands.push({ x: w / 2 + spot[0], y: h / 2 + spot[1], a: spot[2] });
  }
  for (const u of state.units) { equip(u, m); placeAtHome(u); }
  return m;
}

export function interestCap(state) { return CONFIG.economy.interestCap + (state.rt.m.interestCap || 0); }
export function sellShare(state) { return Math.min(1, CONFIG.economy.sellShare + (state.rt.m.sellShare || 0)); }

/** Light the player needs saved for one point of interest. */
export function interestPer(state) { return Math.max(4, CONFIG.economy.interestPer - (state.rt.m.interestPer || 0)); }
/** How many units the player may place by hand (the first units in the list). */
export function placeable(state) { return state.rt.m.place || 0; }
