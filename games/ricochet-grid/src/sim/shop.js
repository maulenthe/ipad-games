// The workshop: offers (units and modules), prices, buying, merging, selling.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { makeUnit, placeAtHome, slotCount, unlocked } from './state.js';
import { recalc, sellShare } from './mods.js';

const TOP = 1 << (CONFIG.tier.max - 1); // parts of a tier IV unit

function inflate(state, price, cut = 0) {
  const m = state.rt.m, dear = state.danger >= 2 ? 1 + CONFIG.danger.price : 1;
  return Math.round(price * (1 + CONFIG.economy.inflation * (state.wave - 1)) * dear * Math.max(0.3, 1 - (m.discount || 0) - cut));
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

/** Price of a unit type in the current wave (prices rise with the wave). */
export function priceOf(state, type) {
  // Tree node "Guss": parts for a unit the player owns are cheaper.
  return inflate(state, CONFIG.units[type].price, owned(state, type) ? state.rt.m.partDiscount || 0 : 0);
}

export function rerollCost(state) {
  return Math.max(0, CONFIG.shop.rerollBase + CONFIG.shop.rerollStep * state.shop.rerolls + (state.rt.m.rerollAdd || 0));
}

export function sellValue(state, unit) { return Math.floor(unit.paid * sellShare(state)); }

/** What a module brings when sold: the stock its value, a loan nothing (it cannot be sold), others their share. */
export function moduleValue(state, mod) {
  if (mod.id === 'stock') return mod.value;
  if (mod.id === 'loan') return -1;
  return Math.floor(mod.paid * sellShare(state));
}

function pickModule(state) {
  // Legendary modules wait in the archive ("Tresor") until the player has opened it.
  const ids = Object.keys(CONFIG.modules).filter(id => !(CONFIG.modules[id].once && state.modules.some(m => m.id === id))
    && (CONFIG.modules[id].rarity < 3 || state.rt.m.legend));
  let total = 0;
  const weight = (id) => { const r = CONFIG.rarity[CONFIG.modules[id].rarity]; return Math.max(0, r.base + r.perWave * state.wave); };
  for (const id of ids) total += weight(id);
  let roll = random(state) * total;
  for (const id of ids) { roll -= weight(id); if (roll < 0) return id; }
  return ids[ids.length - 1];
}

export function offerCount(state) { return Math.max(2, CONFIG.shop.offers + (state.rt.m.offers || 0)); }

/** Fills the offers. A locked offer stays where it is. */
export function rollShop(state) {
  const types = unitPool(state.kind);
  const { offers, lock } = state.shop;
  offers.length = offerCount(state);
  for (let i = 0; i < offers.length; i++) {
    if (i === lock && offers[i] && !offers[i].sold) continue;
    // The first shop the player sees is a guided one (in the first run it opens one wave later).
    const fixed = state.wave === (state.intro ? CONFIG.intro.shop : 1) && state.shop.rerolls === 0 && firstOffer(state, i);
    if (!fixed && unlocked(state, 'mods') && random(state) < CONFIG.shop.moduleShare) {
      const id = pickModule(state);
      offers[i] = { kind: 'mod', type: id, price: inflate(state, CONFIG.modules[id].price), sold: false };
    } else {
      const type = fixed || types[Math.floor(random(state) * types.length)];
      offers[i] = { kind: 'unit', type, price: priceOf(state, type), sold: false };
    }
  }
  if (lock >= 0 && offers[lock].sold) state.shop.lock = -1;
  // Hehler: one offer of this roll at half price.
  if (state.rt.m.deal) {
    const open = offers.filter((o, i) => i !== state.shop.lock && o.price > 1);
    if (open.length) { const o = open[Math.floor(random(state) * open.length)]; o.price = Math.ceil(o.price * CONFIG.shop.hehlerCut); o.deal = true; }
  }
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
  // With two units of a type (core "Pendel") the part goes to the one that has fewer.
  let target;
  for (const u of state.units) if (u.type === type && u.copies < TOP && (!target || u.copies < target.copies)) target = u;
  return target;
}

export function owned(state, type) {
  return state.units.some(u => u.type === type);
}

/** Why the board cannot take an offer, whatever the light: 'slots' (no free slot), 'done' (its unit is complete) or ''. */
export function boardBlock(state, offer) {
  if (offer.kind !== 'unit') return '';
  if (owned(state, offer.type)) return mergeTarget(state, offer.type) ? '' : 'done';
  return state.units.length < slotCount(state) ? '' : 'slots';
}

/**
 * Buying help in the first waves: the one unit offer that fits the board best. A merge beats a role the board
 * misses, that beats one more part; what the player can pay comes first, the cheaper offer wins a tie.
 * Returns { i, why: 'merge' | 'role' | 'more' } or null (no unit on offer that the board can take).
 */
export function fitOffer(state) {
  if (state.wave > CONFIG.fitUntil || !unlocked(state, 'shop')) return null;
  const have = new Set(state.units.map(u => CONFIG.units[u.type].role));
  let best = null, top = -1;
  state.shop.offers.forEach((o, i) => {
    if (o.sold || o.kind !== 'unit' || boardBlock(state, o)) return;
    const role = CONFIG.units[o.type].role;
    const why = mergeResult(state, o.type) ? 'merge' : have.has(role) ? 'more' : 'role';
    const score = (state.light >= o.price ? 1000 : 0) + (why === 'merge' ? 300 : why === 'role' ? 200 - 10 * CONFIG.roleNeed.indexOf(role) : 100) - o.price / 100;
    if (score > top) { top = score; best = { i, why }; }
  });
  return best;
}

export function canBuy(state, i) {
  const offer = state.shop.offers[i];
  return !!offer && !offer.sold && state.light >= offer.price && !boardBlock(state, offer) && unlocked(state, 'shop');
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
  if (offer.kind === 'mod') {
    state.modules.push({ id: offer.type, paid: offer.price, value: offer.price });
    if (offer.type === 'loan') { state.light += CONFIG.loan.gain; state.loans.push(CONFIG.loan.waves); }
  } else {
    const twin = mergeTarget(state, offer.type);
    if (!twin) {
      const unit = makeUnit(state, offer.type);
      unit.paid = offer.price;
      state.units.push(unit);
    } else {
      twin.copies++; twin.paid += offer.price;
      twin.tier = tierOf(twin.copies);
    }
    respaceOrbit(state);
  }
  recalc(state);
  return true;
}

export function sell(state, id) {
  const at = state.units.findIndex(u => u.id === id);
  if (at < 0) return false;
  state.light += sellValue(state, state.units[at]);
  state.units.splice(at, 1);
  respaceOrbit(state);
  recalc(state);
  return true;
}

/** Sells the module at index `i` of state.modules. A loan stays until it is paid. */
export function sellModule(state, i) {
  const mod = state.modules[i];
  if (!mod || moduleValue(state, mod) < 0) return false;
  state.light += moduleValue(state, mod);
  state.modules.splice(i, 1);
  recalc(state);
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

export function toggleLock(state, i) {
  const offer = state.shop.offers[i];
  if (!offer || offer.sold) return false;
  state.shop.lock = state.shop.lock === i ? -1 : i;
  return true;
}
