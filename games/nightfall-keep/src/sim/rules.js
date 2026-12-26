// Derived values that depend on the realm (resource buildings modify costs and hit points).
import { CONFIG } from '../config.js';
import { hasDecree } from './council.js';

// Resolve variants once so combat and rendering can read them without allocating.
const variants = Object.fromEntries([...Object.entries(CONFIG.upgrades),
  // Settlers' buildings grow with the keep: a new picture and more LP.
  ...Object.entries(CONFIG.settlers).filter(([, v]) => Array.isArray(v)).map(([type, [path, second, third]]) => [type, { [path]: [{ hp: second }, { hp: third }] }]),
].map(([type, paths]) => [
  type, Object.fromEntries(Object.entries(paths).map(([path, [second, third]]) => [
    path, [CONFIG.buildings[type], { ...CONFIG.buildings[type], ...second },
      { ...CONFIG.buildings[type], ...second, ...third }],
  ])),
]));

const walls = CONFIG.castle.walls.map(w => ({ ...CONFIG.buildings.palisade, ...w }));

/** A wall's level is the keep's stage + 1: all walls are of one kind. */
export const wallLevel = (state) => state.castle.stage + 1;

export function buildingDef(type, level = 1, path = null) {
  if (type === 'palisade') return walls[Math.min(walls.length, level) - 1];
  return variants[type]?.[path]?.[level - 1] ?? CONFIG.buildings[type];
}

export function isRoadBarrier(building) {
  return building?.type === 'palisade' && !building.ruined;
}

/** The strongest guild's discount on upgrades. */
function guildFactor(state) {
  let best = 1;
  for (const { building: b } of state.slots) {
    if (b && !b.ruined) best = Math.min(best, buildingDef(b.type, b.level, b.path).upgradeFactor ?? 1);
  }
  return best;
}

export function upgradeOptions(state, building) {
  const { type, level, path } = building;
  if (building.ruined || level >= 3 || !CONFIG.upgrades[type]) return [];
  const armory = level === 2 && hasDecree(state, 'armory') ? CONFIG.council.nodes.armory.factor : 1;
  const discount = armory * guildFactor(state);
  return (path ? [path] : Object.keys(CONFIG.upgrades[type])).map((key) => {
    const def = buildingDef(type, level + 1, key);
    return { path: key, level: level + 1, def, cost: Math.ceil(def.cost * discount) };
  });
}

export function buildCostOf(state, type) {
  return CONFIG.buildings[type].cost;
}

export function rebuildCostOf(state, type, level = 1, path = null) {
  let value = buildCostOf(state, type);
  if (type !== 'palisade') for (let stage = 2; stage <= level; stage++) value += buildingDef(type, stage, path).cost;
  return Math.ceil(value * rebuildFactor(state));
}

export function rebuildFactor(state) {
  return hasDecree(state, 'builders') ? CONFIG.council.nodes.builders.rebuildFactor : CONFIG.economy.rebuildFactor;
}

export function maxHpOf(state, type, level, path) {
  return buildingDef(type, level, path).hp;
}

export function castleMaxHp(state) {
  return Math.round(CONFIG.castle.hp * CONFIG.castle.stages[state.castle.stage].hp);
}
