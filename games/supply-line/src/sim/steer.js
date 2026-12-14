// Probe Werk-Vorrang (SL-Lead 06.12., Frostsee; QA-Spaß 04.12. „Eisen-Wahl Flak oder Mörser spürbar machen“).
// On a map with `factoryPrio` a factory (processor) can get Vorrang: it takes its goods before every other factory
// (logistics.js rank → CONFIG.priority.processorHigh). With `slowRecipe` (Frost: the smelter works slower) iron is
// short, and the player decides where it goes: flak works before an air wave, foundry before the ground.
// Pure functions, no DOM.
import { CONFIG } from '../config.js';
import { def } from './network.js';
import { waveGroups, waveCount } from './waves.js';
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
 * Panel model of the Vorrang toggle for factory b, or null where it has none (also when no other works shares its goods):
 * { prio, goods: [shared good], taker: { type, good } | null (the factory that is served first for a shared good) }.
 */
export function steerOf(state, b) {
  if (!b || kindOf(b.type) !== 'processor' || !prioAllowed(state, b)) return null;
  const goods = sharedGoods(state, b);
  // POLISH (QA 06.12., Frostsee): no other works takes its goods (the smelter) – a ★ would change nothing, so no toggle.
  // A ★ set earlier stays removable.
  if (!goods.length && !b.prio) return null;
  let taker = null;
  for (const g of goods) {
    for (const o of state.buildings) {
      if (o === b || kindOf(o.type) !== 'processor' || !def(o.type).recipe.in[g]) continue;
      if (servedBefore(o, b) < 0 && (!taker || servedBefore(o, taker.b) < 0)) taker = { b: o, good: g };
    }
  }
  return { prio: !!b.prio, goods, taker: taker ? { type: taker.b.type, good: taker.good } : null };
}

/** True when factory b makes ammo for an air-only tower (flak works → flak). */
function feedsAir(b) {
  const out = Object.keys(def(b.type).recipe?.out ?? {});
  return Object.values(CONFIG.buildings).some((d) => d.tower?.air && out.includes(d.tower.ammo));
}

/**
 * The two works of the ★ question on a map with `factoryPrio`: { air (the works of the air-only towers), ground (a works
 * of the other towers that shares a good with it, or null), others: [the other works with shared goods] } or null.
 */
export function steerPair(state) {
  if (!CONFIG.maps[state.mapId]?.factoryPrio) return null;
  const works = state.buildings.filter((b) => prioAllowed(state, b) && kindOf(b.type) === 'processor' && sharedGoods(state, b).length);
  const air = works.find(feedsAir);
  if (!air) return null;
  const ground = works.find((b) => !feedsAir(b) && sharedGoods(state, b).some((g) => def(air.type).recipe.in[g])) ?? null;
  return { air, ground, others: works.filter((b) => b !== air && b !== ground) };
}

/**
 * QA-Spaß 06.12. (Frostsee, Probe Werk-Vorrang 7/10: „★ vor fast jeder Welle umschalten ist Pflege“): the factory
 * that should take the shared goods first for wave `num`, when it does not yet. Air wave (any flyer) → the works of the
 * air-only towers, ground wave → a works of the other towers that shares a good with it. Returns
 * { id, type, air, rivals: [ids with ★ that block it] } or null (no Vorrang on this map, the right works is served first).
 */
export function steerHint(state, num) {
  if (!CONFIG.maps[state.mapId]?.factoryPrio || num > waveCount(state)) return null;
  const air = waveGroups(num, state).some((g) => CONFIG.enemies[g.type]?.air && g.count > 0);
  const pair = steerPair(state);
  const want = pair && (air ? pair.air : pair.ground);
  if (!want) return null;
  const works = [pair.air, pair.ground, ...pair.others].filter(Boolean);
  const st = steerOf(state, want);
  if (!st?.taker) return null;
  const rivals = works.filter((o) => o !== want && o.prio && st.goods.some((g) => def(o.type).recipe.in[g])).map((o) => o.id);
  return { id: want.id, type: want.type, air, rivals };
}
