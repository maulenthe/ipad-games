// The workshop: offers (units and boosts), prices, buying, stars, selling.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { makeUnit, placeAtHome, slotCount, unlocked } from './state.js';
import { recalc } from './mods.js';

const MAX = CONFIG.tier.max;

function inflate(state, price) {
  const dear = state.danger >= 2 ? 1 + CONFIG.danger.price : 1;
  return Math.round(price * (1 + CONFIG.economy.inflation * (state.wave - 1)) * dear);
}

const pools = new Map();
/** Unit types the shop of a core draws from: banned types are out, favoured types are in several times. */
function unitPool(kind) {
  if (!pools.has(kind)) {
    const core = CONFIG.cores[kind], list = [];
    for (const t of Object.keys(CONFIG.units)) {
      if (core.ban && core.ban.includes(t)) continue;
      for (let n = (core.bias && core.bias[t]) || 1; n > 0; n--) list.push(t);
    }
    pools.set(kind, list);
  }
  return pools.get(kind);
}

/** The guided first offers, fitted to the core: its own start unit as the twin, no banned type. */
function firstOffer(state, i) {
  const core = CONFIG.cores[state.kind], t = CONFIG.start.offers[i];
  if (!t) return null;
  if (core.ban && core.ban.includes(t)) return core.swap;
  return t === CONFIG.start.unit && core.start ? core.start[0] : t;
}

/** The unit a bought `type` would make stronger (the weakest one of that type below ★★★★), or undefined. */
export function starTarget(state, type) {
  let target;
  for (const u of state.units) if (u.type === type && u.tier < MAX && (!target || u.tier < target.tier)) target = u;
  return target;
}

export function owned(state, type) { return state.units.some(u => u.type === type); }

/** Price of a unit type now: a new unit costs its price, one more star costs the price times the star factor. */
export function priceOf(state, type) {
  const twin = starTarget(state, type);
  return inflate(state, CONFIG.units[type].price * (twin ? CONFIG.tier.cost[twin.tier - 1] : 1));
}

export function rerollCost(state) {
  return CONFIG.shop.rerollBase + CONFIG.shop.rerollStep * state.shop.rerolls;
}

export function sellValue(unit) { return Math.floor(unit.paid * CONFIG.economy.sellShare); }

/** A random entry of `list` that is not on offer yet (`used`); undefined when every one is. */
function pickNew(state, list, used) {
  const left = list.filter(t => !used.includes(t));
  return left.length ? left[Math.floor(random(state) * left.length)] : undefined;
}

function moduleIds(state) {
  return Object.keys(CONFIG.modules).filter(id => { const d = CONFIG.modules[id];
    return !(d.once && state.modules.some(m => m.id === id)) && state.wave >= (d.from || 0); });
}

/** Fills the offers. Random offers are all different (the guided first shop may show its twin twice). */
export function rollShop(state) {
  const types = unitPool(state.kind), offers = state.shop.offers, used = [];
  offers.length = CONFIG.shop.offers;
  for (let i = 0; i < offers.length; i++) {
    // The first shop the player sees is a guided one (in the first run it opens one wave later).
    const fixed = state.wave === (state.intro ? CONFIG.intro.shop : 1) && state.shop.rerolls === 0 && firstOffer(state, i);
    const id = !fixed && unlocked(state, 'mods') && random(state) < CONFIG.shop.moduleShare && pickNew(state, moduleIds(state), used);
    if (id) {
      offers[i] = { kind: 'mod', type: id, price: inflate(state, CONFIG.modules[id].price), sold: false };
    } else {
      offers[i] = { kind: 'unit', type: fixed || pickNew(state, types, used) || types[0], price: 0, sold: false };
    }
    used.push(offers[i].type);
  }
  repriceShop(state);
}

/** Unit offers cost what one more star costs right now (buying the first of two equal offers makes the second dearer). */
export function repriceShop(state) {
  for (const o of state.shop.offers) if (o.kind === 'unit' && !o.sold) o.price = priceOf(state, o.type);
}

/** Units on the same circle keep even distance on it. */
export function respaceOrbit(state) {
  const rings = new Map();
  for (const u of state.units) {
    if (CONFIG.units[u.type].path !== 'orbit') continue;
    const key = Math.round(u.orbit);
    if (!rings.has(key)) rings.set(key, []);
    rings.get(key).push(u);
  }
  for (const ring of rings.values()) ring.forEach((u, i) => { u.ha = ring[0].ha + (Math.PI * 2 * i) / ring.length; placeAtHome(u); });
}

/** Why the board cannot take an offer, whatever the light: 'slots' (no free slot), 'done' (★★★★ reached) or ''. */
export function boardBlock(state, offer) {
  if (offer.kind !== 'unit') return '';
  if (owned(state, offer.type)) return starTarget(state, offer.type) ? '' : 'done';
  return state.units.length < slotCount(state) ? '' : 'slots';
}

export function canBuy(state, i) {
  const offer = state.shop.offers[i];
  return !!offer && !offer.sold && state.light >= offer.price && !boardBlock(state, offer) && unlocked(state, 'shop');
}

/** Number of the main value of a unit type at `tier` stars (for before → after in the card detail). */
export function powerOf(type, tier) {
  const def = CONFIG.units[type];
  if (def.slow) return `${Math.round(def.slow[tier - 1] * 100)} %`;
  const base = def.ram || def.shot || def.burn || def.pulse || def.cut;
  return Math.round(base * CONFIG.tier.power[tier - 1]);
}

export function buy(state, i) {
  if (!canBuy(state, i)) return false;
  const offer = state.shop.offers[i];
  state.light -= offer.price;
  offer.sold = true;
  if (offer.kind === 'mod') state.modules.push({ id: offer.type });
  else {
    const twin = starTarget(state, offer.type);
    if (twin) { twin.tier++; twin.paid += offer.price; } else {
      const unit = makeUnit(state, offer.type);
      unit.paid = offer.price;
      state.units.push(unit);
    }
    respaceOrbit(state);
  }
  recalc(state);
  repriceShop(state);
  return true;
}

export function sell(state, id) {
  const at = state.units.findIndex(u => u.id === id);
  if (at < 0 || state.units.length < 2) return false; // the last unit stays
  state.light += sellValue(state.units[at]);
  state.units.splice(at, 1);
  respaceOrbit(state);
  recalc(state);
  repriceShop(state);
  return true;
}

export function reroll(state) {
  const cost = rerollCost(state);
  if (state.light < cost || !unlocked(state, 'shop')) return false;
  state.light -= cost;
  state.shop.rerolls++;
  rollShop(state);
  return true;
}
