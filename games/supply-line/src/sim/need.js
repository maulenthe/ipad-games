// Bedarf sichtbar (Gesellschafter 20.12.): the one rule for „this building lacks a good“. The red sign over a building,
// the tip behind it and the HUD row „Fehlt gerade“ all read this list – nothing else decides what is missing.
// Pure (no DOM, no state change).
import { CONFIG } from '../config.js';
import { def, getNetwork } from './network.js';
import { missingLink } from './supply.js';

/**
 * Goods the network can hand out now or makes right now: a unit lies in a store (HQ, depot) or in a maker's output,
 * or a maker of it is working. Only buildings in the network count.
 */
export function goodsAtHand(state) {
  const net = getNetwork(state);
  const at = {};
  for (const s of state.buildings) {
    if (!net.online(s)) continue;
    for (const g in s.store ?? {}) if (s.store[g] >= 1) at[g] = true;
    for (const g in s.output ?? {}) if (s.output[g] >= 1 || s.status === 'working') at[g] = true;
  }
  return at;
}

/**
 * The good building b lacks, or null. A need counts only when the player has to act:
 * - A building outside the network, a paused, frozen or worked-out one has its own sign – no need.
 * - Tower in a wave: empty, or low with no ammo on its way.
 * - Tower in the build phase: empty or low, no ammo on its way and a link of its chain is missing (a complete chain
 *   fills the tower by itself – waiting is no need).
 * - Factory, lab, hall: it waits for an input, none is on its way and the network has none at hand (goodsAtHand).
 *   The lab takes any of its goods, so it lacks one only when none of them is at hand.
 * at: goodsAtHand(state) of this tick (needs() passes it, so the list costs one pass over the buildings).
 */
export function needOf(state, b, at = goodsAtHand(state)) {
  const d = def(b.type);
  if (!d.inCap || !getNetwork(state).online(b)) return null;
  const coming = (g) => (b.incoming?.[g] ?? 0) > 0;
  if (d.tower) {
    const g = d.tower.ammo;
    const empty = b.status === 'noAmmo';
    if (!empty && b.status !== 'lowAmmo') return null;
    if (state.phase === 'wave') return empty || !coming(g) ? g : null;
    return !coming(g) && missingLink(state, g) ? g : null;
  }
  if (b.status !== 'noInput') return null;
  const gone = (g) => !coming(g) && !at[g];
  if (d.lab) {
    const goods = Object.keys(d.lab.fp);
    return goods.every(gone) ? goods.at(-1) : null;
  }
  for (const g in d.inCap) if ((b.input?.[g] ?? 0) < (d.recipe?.in[g] ?? 1) && gone(g)) return g;
  return null;
}

/** Every building with a need: [{ id, good, tower }], towers first (they cost lives), then in build order. */
export function needs(state) {
  const at = goodsAtHand(state);
  const list = [];
  for (const b of state.buildings) {
    const good = needOf(state, b, at);
    if (good) list.push({ id: b.id, good, tower: !!def(b.type).tower });
  }
  return list.sort((a, b) => b.tower - a.tower);
}

/**
 * The HUD row „Fehlt gerade“: at most CONFIG.need.max goods, [{ good, n (buildings), id (the first one) }]. A good that
 * a tower lacks comes first, then the good most buildings lack.
 */
export function needGoods(list, max = CONFIG.need.max) {
  const by = new Map();
  for (const x of list) {
    const e = by.get(x.good) ?? { good: x.good, n: 0, id: x.id, tower: false };
    e.n += 1;
    e.tower ||= x.tower;
    by.set(x.good, e);
  }
  return [...by.values()].sort((a, b) => b.tower - a.tower || b.n - a.n).slice(0, max).map(({ good, n, id }) => ({ good, n, id }));
}
