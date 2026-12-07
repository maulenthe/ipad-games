// Derived values that depend on the realm (resource buildings modify costs and hit points).
import { CONFIG } from '../config.js';
import { hasDecree } from './council.js';
import { terrainBonus } from './terrain.js';

// Resolve variants once so combat and rendering can read them without allocating.
const variants = Object.fromEntries(Object.entries(CONFIG.upgrades).map(([type, paths]) => [
  type, Object.fromEntries(Object.entries(paths).map(([path, [second, third]]) => [
    path, [CONFIG.buildings[type], { ...CONFIG.buildings[type], ...second },
      { ...CONFIG.buildings[type], ...second, ...third }],
  ])),
]));

export function buildingDef(type, level = 1, path = null) {
  return variants[type]?.[path]?.[level - 1] ?? CONFIG.buildings[type];
}

export function isRoadBarrier(building) {
  return building && !building.ruined && CONFIG.buildings[building.type].blocksRoad !== false;
}

/** Strongest modifier per building type; different resource types multiply. */
function factor(state, field, preferLower = false) {
  const best = {};
  for (const { building: b } of state.slots) {
    if (!b || b.ruined) continue;
    const value = buildingDef(b.type, b.level, b.path)[field];
    if (value) best[b.type] = (preferLower ? Math.min : Math.max)(best[b.type] ?? 1, value);
  }
  return Object.values(best).reduce((product, value) => product * value, 1);
}

export function upgradeOptions(state, building) {
  const { type, level, path } = building;
  if (building.ruined || level >= 3) return [];
  const armory = level === 2 && hasDecree(state, 'armory') ? CONFIG.council.nodes.armory.factor : 1;
  const discount = armory * factor(state, 'upgradeFactor', true);
  return (path ? [path] : Object.keys(CONFIG.upgrades[type])).map((key) => {
    const def = buildingDef(type, level + 1, key);
    return { path: key, level: level + 1, def, cost: Math.ceil(def.cost * discount) };
  });
}

export function refitCostOf(building, path) {
  const { type, level } = building;
  const fee = Math.ceil(buildingDef(type, level, path).cost * CONFIG.placement.refitFactor);
  if (type !== 'mason') return fee;

  // Cover the difference between the two upgrade paths already reached.
  let difference = 0;
  for (let rank = 2; rank <= level; rank++) {
    difference += buildingDef(type, rank, path).cost - buildingDef(type, rank, building.path).cost;
  }
  return Math.max(fee, difference);
}

export function farmSupport(state) {
  let food = 0;
  let heal = 0;
  for (const slot of state.slots) {
    const b = slot.building;
    if (b?.type !== 'farm' || b.ruined) continue;
    const def = buildingDef(b.type, b.level, b.path);
    food += def.food + terrainBonus(state, slot, 'food');
    heal = Math.max(heal, def.heal ?? 0);
  }
  return { food, heal };
}

export function buildCostOf(state, type) {
  const def = CONFIG.buildings[type];
  const f = def.slot === 'wall' && def.blocksRoad !== false ? factor(state, 'wallCostFactor', true) : 1;
  return Math.ceil(def.cost * f);
}

export function buildRequirement(state, type) {
  if (CONFIG.campaigns[state.campaign]?.unlockedBuildings?.includes(type)) return null;
  const feature = CONFIG.buildings[type].requiredFeature;
  if (!feature || state.regions.some((region) => region.owned && region.feature === feature)) return null;
  return 'Erobere zuerst eine Region mit ' + CONFIG.features[feature].name + '.';
}

export function rebuildCostOf(state, type, level = 1, path = null) {
  let value = buildCostOf(state, type);
  for (let stage = 2; stage <= level; stage++) value += buildingDef(type, stage, path).cost;
  return Math.ceil(value * CONFIG.economy.rebuildFactor);
}

export function maxHpOf(state, type, level, path) {
  const def = buildingDef(type, level, path);
  const f = def.slot === 'wall' && def.blocksRoad !== false ? factor(state, 'wallHpFactor') : 1;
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
