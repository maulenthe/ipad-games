// Derived values that depend on the realm (resource buildings modify costs and hit points).
import { CONFIG } from '../config.js';

/** True if at least one standing building of this type exists. */
export function hasStanding(state, type) {
  for (const s of state.slots) if (s.building && !s.building.ruined && s.building.type === type) return true;
  return false;
}

/** Product of a factor field over all standing building types that define it (each type counts once). */
function factor(state, field) {
  let f = 1;
  for (const [type, def] of Object.entries(CONFIG.buildings)) {
    if (def[field] && hasStanding(state, type)) f *= def[field];
  }
  return f;
}

export function buildCostOf(state, type) {
  const def = CONFIG.buildings[type];
  const f = def.slot === 'wall' ? factor(state, 'wallCostFactor') : 1;
  return Math.ceil(def.cost * f);
}

export function rebuildCostOf(state, type) {
  return Math.ceil(buildCostOf(state, type) * CONFIG.economy.rebuildFactor);
}

export function maxHpOf(state, type) {
  const def = CONFIG.buildings[type];
  const f = def.slot === 'wall' ? factor(state, 'wallHpFactor') : 1;
  return Math.round(def.hp * f);
}

export function castleMaxHp(state) {
  return Math.round(CONFIG.castle.hp * factor(state, 'castleHpFactor'));
}

export function conquestCost(region) {
  return CONFIG.conquest.cost[region.ring];
}

/** Number of conquered regions (heart not counted). */
export function conqueredCount(state) {
  let n = 0;
  for (const g of state.regions) if (g.owned && g.ring > 0) n++;
  return n;
}

/** A region can be attacked/conquered when its parent belongs to the realm. */
export function isFrontier(state, region) {
  return !region.owned && region.parent >= 0 && state.regions[region.parent].owned;
}
