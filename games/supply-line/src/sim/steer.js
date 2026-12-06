// Probe Werk-Vorrang (SL-Lead 06.12., Frostsee; QA-Spaß 04.12. „Eisen-Wahl Flak oder Mörser spürbar machen“).
// On a map with `factoryPrio` a factory (processor) can get Vorrang: it takes its goods before every other factory
// (logistics.js rank → CONFIG.priority.processorHigh). With `slowRecipe` (Frost: the smelter works slower) iron is
// short, and the player decides where it goes: flak works before an air wave, foundry before the ground.
// Pure functions, no DOM.
import { def } from './network.js';
import { kindOf, prioAllowed } from './buildings.js';

/** True when factory p asks for goods before factory q (logistics.js consumerOrder: Vorrang, then build order). */
export function servedBefore(p, q) {
  return (p.prio ? 0 : 1) - (q.prio ? 0 : 1) || p.id - q.id;
}

/** Goods of b's recipe that another factory in this match also takes: [good]. */
export function sharedGoods(state, b) {
  const own = Object.keys(def(b.type).recipe?.in ?? {});
  const out = [];
  for (const g of own) {
    if (state.buildings.some((o) => o !== b && kindOf(o.type) === 'processor' && def(o.type).recipe.in[g])) out.push(g);
  }
  return out;
}

/**
 * Panel model of the Vorrang toggle for factory b, or null where it has none:
 * { prio, goods: [shared good], taker: { type, good } | null (the factory that is served first for a shared good) }.
 */
export function steerOf(state, b) {
  if (!b || kindOf(b.type) !== 'processor' || !prioAllowed(state, b)) return null;
  const goods = sharedGoods(state, b);
  let taker = null;
  for (const g of goods) {
    for (const o of state.buildings) {
      if (o === b || kindOf(o.type) !== 'processor' || !def(o.type).recipe.in[g]) continue;
      if (servedBefore(o, b) < 0 && (!taker || servedBefore(o, taker.b) < 0)) taker = { b: o, good: g };
    }
  }
  return { prio: !!b.prio, goods, taker: taker ? { type: taker.b.type, good: taker.good } : null };
}
