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

/** All orbiters share one ring and keep even distance on it. */
export function respaceOrbit(state) {
  const ring = state.units.filter(u => CONFIG.units[u.type].path === 'orbit');
  ring.forEach((u, i) => { u.ha = ring[0].ha + (Math.PI * 2 * i) / ring.length; placeAtHome(u); });
}

export function buy(state, i) {
  const offer = state.shop.offers[i];
  if (!offer || offer.sold || state.light < offer.price || state.units.length >= CONFIG.slots) return false;
  state.light -= offer.price;
  offer.sold = true;
  if (state.shop.lock === i) state.shop.lock = -1;
  const unit = makeUnit(state, offer.type);
  unit.paid = offer.price;
  state.units.push(unit);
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
