// Effects of research nodes with `fx` (Forschung mit Weiche, wiederholbare Forschung) on the rules of a match, plus
// the gold prices of this match. The Kommandant (talent tree) is gone (Gesellschafter 07.12.: „raus“); the file keeps
// its name because every rule imports talentMul/talentAdd from here. No DOM.
import { CONFIG } from '../config.js';
import { modMul } from './modifiers.js';

const TN = CONFIG.tech.nodes;

/** Product of `key` over the match's research `fx` (1 without any). A repeatable node applies its factor per level. */
export function talentMul(state, key) {
  let f = 1;
  const r = state.tech;
  if (r) for (const id in r) if (r[id] && TN[id]?.fx?.[key] !== undefined) f *= TN[id].fx[key];
  const l = state.techLevel;
  if (l) for (const id in l) if (l[id] > 0 && TN[id]?.fx?.[key] !== undefined) f *= TN[id].fx[key] ** l[id];
  return f;
}

/** Sum of `key` over the match's research `fx` (0 without any). */
export function talentAdd(state, key) {
  let n = 0;
  const r = state.tech;
  if (r) for (const id in r) if (r[id] && typeof TN[id]?.fx?.[key] === 'number') n += TN[id].fx[key];
  return n;
}

/** Gold price of a building type in this match (a start kit builds for free, a modifier may change depots). */
export function buildCost(state, type) {
  if (state.kits?.[type] > 0) return 0; // SLC-022 Scheibe 3: a kit from the start delivery builds for free
  const base = CONFIG.buildings[type].cost;
  const f = type === 'depot' ? modMul(state, 'depotCost') : 1;
  return f === 1 ? base : Math.round(base * f);
}

/** Gold price of a tower upgrade tier with base price `cost` in this match. */
export function upgradeCost(state, cost) {
  const f = talentMul(state, 'upgradeMul');
  return f === 1 ? cost : Math.round(cost * f);
}
