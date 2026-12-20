// The workshop: offers, prices, buying and selling.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { makeUnit, placeAtHome } from './state.js';

/** Price of a unit type in the current wave (prices rise with the wave). */
export function priceOf(state, type) {
  return Math.round(CONFIG.units[type].price * (1 + CONFIG.economy.inflation * (state.wave - 1)));
}

export function rerollCost(state) {
  return CONFIG.shop.rerollBase + CONFIG.shop.rerollStep * state.shop.rerolls;
}

export function sellValue(unit) {
  return Math.floor(unit.paid * CONFIG.economy.sellShare);
}

/** Fills the offers. A locked offer stays where it is. */
export function rollShop(state) {
  const types = Object.keys(CONFIG.units);
  const { offers, lock } = state.shop;
  for (let i = 0; i < CONFIG.shop.offers; i++) {
    if (i === lock && offers[i] && !offers[i].sold) continue;
    const fixed = state.wave === 1 && state.shop.rerolls === 0 && CONFIG.start.offers[i];
    const type = fixed || types[Math.floor(random(state) * types.length)];
    offers[i] = { type, price: priceOf(state, type), sold: false };
  }
  if (lock >= 0 && offers[lock].sold) state.shop.lock = -1;
}

/** Units on the same ring keep even distance on it. */
export function respaceOrbit(state) {
  const rings = new Map();
  for (const u of state.units) {
    const def = CONFIG.units[u.type];
    if (def.path !== 'orbit') continue;
    if (!rings.has(def.orbit)) rings.set(def.orbit, []);
    rings.get(def.orbit).push(u);
  }
  for (const ring of rings.values()) ring.forEach((u, i) => { u.ha = ring[0].ha + (Math.PI * 2 * i) / ring.length; placeAtHome(u); });
}

/** The unit a new tier-I unit of `type` would merge with, or undefined. */
export function mergeTarget(state, type) {
  return state.units.find(u => u.type === type && u.tier === 1);
}

export function canBuy(state, i) {
  const offer = state.shop.offers[i];
  return !!offer && !offer.sold && state.light >= offer.price
    && (state.units.length < CONFIG.slots || !!mergeTarget(state, offer.type));
}

/** Tier a unit of `type` ends on when the player buys one more (0 = no merge). Twins may chain. */
export function mergeResult(state, type) {
  if (!mergeTarget(state, type)) return 0;
  let tier = 2;
  while (tier < CONFIG.tier.max && state.units.filter(u => u.type === type && u.tier === tier).length >= 1) tier++;
  return tier;
}

/** Name of the main number of a unit type. */
export function powerLabel(type) {
  const def = CONFIG.units[type];
  return def.ram >= (def.shot || 0) && def.ram ? 'Rammen' : def.shot ? 'Schuss' : def.burn ? 'Brand' : 'Welle';
}

/** Main number of a unit type at a tier (for before → after on the card). */
export function powerOf(type, tier) {
  const def = CONFIG.units[type];
  const base = def.ram >= (def.shot || 0) && def.ram ? def.ram : def.shot || def.burn || def.pulse;
  return Math.round(base * CONFIG.tier.power[tier - 1]);
}

export function buy(state, i) {
  if (!canBuy(state, i)) return false;
  const offer = state.shop.offers[i];
  state.light -= offer.price;
  offer.sold = true;
  if (state.shop.lock === i) state.shop.lock = -1;
  let twin = mergeTarget(state, offer.type);
  if (!twin) {
    const unit = makeUnit(state, offer.type);
    unit.paid = offer.price;
    state.units.push(unit);
  } else {
    // Two equal units of the same tier merge; the result may merge again with a waiting twin.
    twin.tier++; twin.paid += offer.price;
    for (;;) {
      const other = state.units.find(u => u !== twin && u.type === twin.type && u.tier === twin.tier);
      if (!other || twin.tier >= CONFIG.tier.max) break;
      state.units.splice(state.units.indexOf(other), 1);
      twin.tier++; twin.paid += other.paid;
    }
    placeAtHome(twin);
  }
  respaceOrbit(state);
  return true;
}

export function sell(state, id) {
  const at = state.units.findIndex(u => u.id === id);
  if (at < 0) return false;
  state.light += sellValue(state.units[at]);
  state.units.splice(at, 1);
  respaceOrbit(state);
  return true;
}

export function reroll(state) {
  const cost = rerollCost(state);
  if (state.light < cost) return false;
  state.light -= cost;
  state.shop.rerolls++;
  rollShop(state);
  return true;
}

export function toggleLock(state, i) {
  const offer = state.shop.offers[i];
  if (!offer || offer.sold) return false;
  state.shop.lock = state.shop.lock === i ? -1 : i;
  return true;
}
