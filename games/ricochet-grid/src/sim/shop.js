// The shop after a wave: four offers (units and items), prices, buying, stars, selling.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { addUnit, slotCount } from './state.js';
import { recalc, value } from './mods.js';

const MAX = CONFIG.tier.max;

/** A price of wave 1 as it stands in the running wave. */
export function inflate(state, price) {
  const dear = state.danger >= 2 ? 1 + CONFIG.danger.price : 1;
  return Math.round(price * (1 + CONFIG.economy.inflation * (state.wave - 1)) * dear);
}

export function owned(state, type) { return state.units.find(u => u.type === type); }

/** Unit types worth offering: on a full board only stars for units the player owns; favoured types are in several times. */
function unitPool(state) {
  const core = CONFIG.cores[state.kind], full = state.units.length >= slotCount(state), list = [];
  for (const t of Object.keys(CONFIG.units)) {
    const u = owned(state, t);
    if ((core.ban && core.ban.includes(t)) || (u ? u.tier >= MAX : full)) continue;
    for (let n = (core.bias && core.bias[t]) || 1; n > 0; n--) list.push(t);
  }
  return list;
}

/** Price of a unit type now: a new unit costs its price, one more star costs the price times the star factor. */
export function priceOf(state, type) {
  const u = owned(state, type);
  return inflate(state, CONFIG.units[type].price * (u ? CONFIG.tier.cost[Math.min(MAX - 1, u.tier) - 1] : 1));
}

export function rerollCost(state) { return CONFIG.shop.rerollBase + CONFIG.shop.rerollStep * state.shop.rerolls; }
export function sellValue(unit) { return Math.floor(unit.paid * CONFIG.economy.sellShare); }

/** One of `list` that is not in `used` – and, while the stock lasts, not one of the cards just `shown`. */
function pick(state, list, used, shown) {
  const free = list.filter(t => !used.includes(t)), fresh = free.filter(t => !shown.includes(t)), left = fresh.length ? fresh : free;
  return left.length ? left[Math.floor(random(state) * left.length)] : undefined;
}

/**
 * Fills the offers, all different: the first is a unit, the last an item, the two between are drawn. The first shop is
 * a set one. `shown` = types of the cards that lie there now ("Neue Karten"): they do not come back at once.
 */
export function rollShop(state, shown = []) {
  const units = unitPool(state), items = Object.keys(CONFIG.items), used = [], n = CONFIG.shop.offers, core = CONFIG.cores[state.kind];
  state.shop.offers = Array.from({ length: n }, (_, i) => {
    let type = state.wave === 2 && !state.shop.rerolls ? CONFIG.start.offers[i] : undefined;
    if (type && core.ban && core.ban.includes(type)) type = core.swap === CONFIG.start.offers[2] ? 'weaver' : core.swap;
    if (!type) {
      const item = i === n - 1 || (i > 0 && random(state) < CONFIG.shop.itemShare);
      type = (!item && pick(state, units, used, shown)) || pick(state, items, used, shown);
    }
    used.push(type);
    return CONFIG.units[type] ? { kind: 'unit', type, price: priceOf(state, type), sold: false }
      : { kind: 'item', type, price: inflate(state, CONFIG.items[type].price), sold: false };
  });
}

/** Why the board cannot take an offer, whatever the light: 'slots' (no free slot), 'done' (★★★★ reached) or ''. */
export function boardBlock(state, offer) {
  if (offer.kind !== 'unit') return '';
  const u = owned(state, offer.type);
  if (u) return u.tier < MAX ? '' : 'done';
  return state.units.length < slotCount(state) ? '' : 'slots';
}

export function canBuy(state, i) {
  const offer = state.shop.offers[i];
  return !!offer && !offer.sold && state.light >= offer.price && !boardBlock(state, offer);
}

/** Main number of a unit type at `tier` stars with the player's damage (anchor: how much it slows). */
export function powerOf(state, type, tier) {
  const def = CONFIG.units[type];
  if (def.slow) return `${Math.round(def.slow[tier - 1] * 100)} %`;
  const m = state.rt.m, dmg = 1 + value(m, 'dmg', m[`dmg@${def.path}`] || 0);
  return Math.round((def.ram || def.shot || def.burn || def.pulse || def.cut) * CONFIG.tier.power[tier - 1] * dmg);
}

export function buy(state, i) {
  if (!canBuy(state, i)) return false;
  const offer = state.shop.offers[i];
  state.light -= offer.price;
  offer.sold = true;
  if (offer.kind === 'item') state.items.push(offer.type);
  else addUnit(state, offer.type).paid += offer.price;
  recalc(state);
  return true;
}

export function sell(state, id) {
  const at = state.units.findIndex(u => u.id === id);
  if (at < 0 || state.units.length < 2) return false; // the last unit stays
  state.light += sellValue(state.units[at]);
  state.units.splice(at, 1);
  for (const o of state.shop.offers) if (o.kind === 'unit' && !o.sold) o.price = priceOf(state, o.type);
  return true;
}

export function reroll(state) {
  const cost = rerollCost(state);
  if (state.light < cost) return false;
  state.light -= cost;
  state.shop.rerolls++;
  rollShop(state, state.shop.offers.map(o => o.type)); // new cards are new: none of the four that lay there
  return true;
}
