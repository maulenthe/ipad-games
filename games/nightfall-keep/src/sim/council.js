import { CONFIG } from '../config.js';
import { stageDef } from './keep.js';
import { TEXT } from '../texts.js';

export function createCouncil(points = 0) {
  return { points, decrees: {}, mana: 0 };
}

export function hasDecree(state, id) {
  return state.council.decrees[id] === true;
}

export function councilReason(state, id) {
  if (!Object.hasOwn(CONFIG.council.nodes, id)) return TEXT.council.reasons.pick;
  const node = CONFIG.council.nodes[id];
  if (state.phase !== 'day') return TEXT.council.reasons.day;
  if (hasDecree(state, id)) return TEXT.council.reasons.bought;
  if (node.requires && !hasDecree(state, node.requires)) return TEXT.council.reasons.first(TEXT.council.nodes[node.requires].name);
  if (state.council.points < node.cost) return TEXT.council.reasons.poor(node.cost - state.council.points);
  return null;
}

export function castleArrowDamage(state) {
  const { armory, volleys } = CONFIG.council.nodes;
  return CONFIG.castle.damage + stageDef(state).damage +
    (hasDecree(state, 'armory') ? armory.damage : 0) + (hasDecree(state, 'volleys') ? volleys.damage : 0);
}

/** NK-126: the keep shoots further with every stage. */
export function castleRange(state) {
  return CONFIG.castle.range + stageDef(state).range;
}

export function councilManaCap(state) {
  if (!hasDecree(state, 'blessing')) return 0;
  const { blessing, reservoir } = CONFIG.council.nodes;
  return blessing.manaCap + (hasDecree(state, 'reservoir') ? reservoir.extraMana : 0);
}

export function councilManaRate(state) {
  if (!hasDecree(state, 'blessing')) return 0;
  const { blessing, spring } = CONFIG.council.nodes;
  return blessing.regen + (hasDecree(state, 'spring') ? spring.regen : 0);
}

export function councilGoldPerHouse(state) {
  const { trade, charter } = CONFIG.council.nodes;
  return (hasDecree(state, 'trade') ? trade.gold : 0) + (hasDecree(state, 'charter') ? charter.gold : 0);
}

export function mageCooldownFactor(state) {
  return hasDecree(state, 'embers') ? CONFIG.council.nodes.embers.cooldownFactor : 1;
}

/** Where a decree stands in the tree: 'bought', 'open' (can be decided now), 'poor' (next, too few points) or 'locked'. */
export function councilStatus(state, id) {
  if (hasDecree(state, id)) return 'bought';
  const { requires, cost } = CONFIG.council.nodes[id];
  if (requires && !hasDecree(state, requires)) return 'locked';
  return state.council.points >= cost ? 'open' : 'poor';
}

/** The decree the council shows first: the first one to decide now, else the next one to save for. */
export function councilFocus(state) {
  const ids = CONFIG.council.branches.flatMap(b => b.nodes);
  return ids.find(id => councilStatus(state, id) === 'open') ?? ids.find(id => councilStatus(state, id) === 'poor') ?? ids[0];
}

/** The decree the council shows after `bought` was decided: another one to decide right now, else the one just decided (the card
 * never jumps to something the player cannot pay). */
export function councilAfter(state, bought) {
  return CONFIG.council.branches.flatMap(b => b.nodes).find(id => councilStatus(state, id) === 'open') ?? bought;
}

/** Crown points the player could still have spent (0 when nothing was in reach). */
export function spendablePoints(state) {
  return CONFIG.council.branches.some(b => b.nodes.some(id => councilStatus(state, id) === 'open')) ? state.council.points : 0;
}
