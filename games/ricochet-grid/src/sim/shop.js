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

/**
 * Equal units merge: every bought twin is one more part of the same unit.
 * 2 parts = tier II, 4 = III, 8 = IV (two units of a tier make the next tier, and no slot is needed to wait).
 */
export function tierOf(copies) {
  return Math.min(CONFIG.tier.max, 1 + Math.floor(Math.log2(copies)));
}

/** The unit a bought `type` would merge into, or undefined (not owned, or already complete). */
export function mergeTarget(state, type) {
  return state.units.find(u => u.type === type && u.copies < 1 << (CONFIG.tier.max - 1));
}

export function owned(state, type) {
  return state.units.some(u => u.type === type);
}

export function canBuy(state, i) {
  const offer = state.shop.offers[i];
  return !!offer && !offer.sold && state.light >= offer.price
    && (owned(state, offer.type) ? !!mergeTarget(state, offer.type) : state.units.length < CONFIG.slots);
}

/** Tier a unit of `type` reaches when the player buys one more part (0 = no new tier with this part). */
export function mergeResult(state, type) {
  const twin = mergeTarget(state, type);
  if (!twin) return 0;
  const next = tierOf(twin.copies + 1);
  return next > twin.tier ? next : 0;
}

const STATS = [['shot', 'Schuss'], ['burn', 'Brand'], ['pulse', 'Welle'], ['beam', 'Strahl'], ['cut', 'Schnitt']];
function mainStat(def) {
  if (def.slow) return 'slow';
  if (def.bonus) return 'bonus';
  const hit = STATS.find(([key]) => def[key] > (def.ram || 0));
  return hit ? hit[0] : 'ram';
}

/** Name of the main number of a unit type. */
export function powerLabel(type) {
  const key = mainStat(CONFIG.units[type]);
  return key === 'slow' ? 'Bremse' : key === 'bonus' ? 'Zugabe' : key === 'ram' ? 'Rammen' : STATS.find(([k]) => k === key)[1];
}

/** Main number of a unit type at a tier as text (for before → after on the card). */
export function powerOf(type, tier) {
  const def = CONFIG.units[type], key = mainStat(def);
  if (key === 'slow' || key === 'bonus') return `${Math.round(def[key][tier - 1] * 100)} %`;
  return Math.round(def[key] * CONFIG.tier.power[tier - 1]);
}

export function buy(state, i) {
  if (!canBuy(state, i)) return false;
  const offer = state.shop.offers[i];
  state.light -= offer.price;
  offer.sold = true;
  if (state.shop.lock === i) state.shop.lock = -1;
  const twin = mergeTarget(state, offer.type);
  if (!twin) {
    const unit = makeUnit(state, offer.type);
    unit.paid = offer.price;
    state.units.push(unit);
  } else {
    twin.copies++; twin.paid += offer.price;
    twin.tier = tierOf(twin.copies);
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
