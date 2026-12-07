// SLC-022 Feldzug-Karte – Probe Kapitel I (CEO 05.12.): the campaign as a net of maps. Every won map is a node and
// supplies one kit (CONFIG.campaignNet.supply); before a start the player takes ONE delivery from a won neighbour as a
// start bonus. Pure and deterministic: the meta save (stars) comes in as an argument, the match gets the delivery as
// an action at tick 0 (actions.js 'supply'). Scheibe 3 (QA-Spaß 05.12.): a delivery is a kit that changes the opening –
// free buildings (state.kits, used by buildCost and the build action) or a free first Weiche (techCost and research).
import { CONFIG } from '../config.js';
import { hqCap } from './tech.js';
import { isAvailable } from './buildings.js';
import { t, low, int } from '../i18n.js';

const F = CONFIG.campaignNet;
const SWITCH = 'switch'; // kit id of the free first Weiche

/**
 * Can a kit of `type` be used on campaign map `mapId`? (pure, the same as isAvailable at tick 0 of a campaign match).
 * A building bound to other maps fits only with `kitAnywhere` (the kit brings it along, e.g. the Seilbahn).
 */
export function kitFits(mapId, type) {
  const c = CONFIG.maps[mapId]?.campaign ?? {};
  if (type === SWITCH) return (c.tech ?? []).some((id) => CONFIG.tech.nodes[id]?.probe);
  const d = CONFIG.buildings[type];
  if (!d) return false;
  if (d.maps && !d.maps.includes(mapId) && !d.kitAnywhere) return false;
  return !d.tech || !c.tech || c.tech.includes(d.tech) || (c.startTech ?? []).includes(d.tech);
}

/** Does any building of map `mapId` make or use `good`? (An iron delivery is worth nothing on a map without iron.) */
export function goodFits(mapId, good) {
  for (const [type, d] of Object.entries(CONFIG.buildings)) {
    if (d.kitAnywhere && !d.maps?.includes(mapId)) continue;
    const r = d.recipe;
    const uses = (r && (good in r.in || good in r.out)) || d.tower?.ammo === good;
    if (uses && kitFits(mapId, type)) return true;
  }
  return false;
}

/** Maps linked to mapId on the campaign net (both directions), in campaign order. */
export function frontNeighbours(mapId) {
  const out = new Set();
  for (const [a, b] of F.links) {
    if (a === mapId) out.add(b);
    if (b === mapId) out.add(a);
  }
  return CONFIG.campaign.order.filter((id) => out.has(id));
}

/** Best stars of a map over all difficulties (0 = never won). `stars` = meta.stars. */
export function bestStars(stars, mapId) {
  let best = 0;
  for (const m of Object.values(stars?.[mapId] ?? {})) {
    if (!m?.win) continue;
    best = Math.max(best, 1 + (m.lives ? 1 : 0) + (m.challenge ? 1 : 0));
  }
  return best;
}

/**
 * The delivery of map `from` won with `n` stars, or null (no supply on this map or not won):
 * { from, stars, name, kits: { type | 'switch': count }, plus: null | { kind: 'good' | 'gold' | 'fp', good, n }, gold }.
 * With `to` (the map it goes to; Lieferungen Kapitel II/III): what cannot be built or used there comes as gold – a kit
 * at its build cost, a good 1 gold each (`gold`, `swapped` = the kits that became gold).
 */
export function supplyOf(from, n, to = null) {
  const s = F.supply[from];
  const stars = Math.max(0, Math.min(3, n | 0));
  if (!s || !stars) return null;
  const kits = { ...s.kits };
  const f = F.plusFactor[stars] ?? 0;
  let plus = null;
  if (s.plus && f) {
    if (s.plus.kit) kits[s.plus.kit] = (kits[s.plus.kit] ?? 0) + s.plus.n * f;
    else plus = { kind: s.plus.good ? 'good' : s.plus.gold ? 'gold' : 'fp', good: s.plus.good ?? null, n: Math.round(s.plus.n * f) };
  }
  const o = { from, stars, name: s.name, kits, plus, gold: 0, swapped: [] };
  return to ? fitTo(o, to) : o;
}

function fitTo(o, to) {
  for (const [type, k] of Object.entries(o.kits)) {
    if (kitFits(to, type)) continue;
    o.gold += (CONFIG.buildings[type]?.cost ?? 0) * k;
    o.swapped.push(type);
    delete o.kits[type];
  }
  if (o.plus?.kind === 'good' && !goodFits(to, o.plus.good)) {
    o.gold += o.plus.n;
    o.plus = null;
  }
  return o;
}

/** Deliveries offered before a start on mapId: one per won neighbour, best stars first, then campaign order. */
export function supplyOffers(stars, mapId) {
  const out = [];
  for (const id of frontNeighbours(mapId)) {
    const o = supplyOf(id, bestStars(stars, id), mapId);
    if (o) out.push(o);
  }
  return out.sort((a, b) => b.stars - a.stars);
}

/**
 * The delivery a start takes when the player does not pick one: the one from the map played last (the „Weiter“ of the
 * end screen brings the delivery of the map just won), else the best one. null without offers.
 */
export function defaultSupply(offers, lastMap = null) {
  return offers.find((o) => o.from === lastMap) ?? offers[0] ?? null;
}

/**
 * Puts the delivery of `from` (won with `stars`) into a fresh campaign match. Only before the first tick and only from
 * a neighbour of this map. Kits of buildings the map does not offer are dropped. { ok } or { ok: false, reason }.
 */
export function applySupply(state, from, stars) {
  if (state.rules !== 'campaign' || state.tick !== 0 || state.daily) return { ok: false, reason: t('Lieferung nur beim Start') };
  if (!frontNeighbours(state.mapId).includes(from)) return { ok: false, reason: t('Keine Verbindung zu dieser Karte') };
  const o = supplyOf(from, stars, state.mapId);
  if (!o) return { ok: false, reason: t('Keine Lieferung') };
  state.kits ??= {};
  state.gold += o.gold;
  for (const [type, n] of Object.entries(o.kits)) {
    state.kits[type] = (state.kits[type] ?? 0) + n;
    if (type === SWITCH || isAvailable(state, type)) continue;
    delete state.kits[type]; // a rule of this match (modifier) shuts it: its worth as gold, like fitTo
    state.gold += (CONFIG.buildings[type]?.cost ?? 0) * n;
  }
  const p = o.plus;
  if (p?.kind === 'gold') state.gold += p.n;
  else if (p?.kind === 'fp') state.fp += p.n;
  else if (p) {
    const hq = state.buildings.find((b) => b.type === 'hq' && !b.outpost);
    hq.store[p.good] = Math.min(hqCap(state, hq), (hq.store[p.good] ?? 0) + p.n);
  }
  return { ok: true };
}

/** Free builds of `type` left in this match (0 without a kit). */
export function kitsLeft(state, type) {
  return state.kits?.[type] ?? 0;
}

/** Free first Weichen left (Forschungsakte). */
export function switchKits(state) {
  return state.kits?.[SWITCH] ?? 0;
}

/** Uses one kit of `type` (build or 'switch'). Returns true when one was there. */
export function useKit(state, type) {
  if (!(state.kits?.[type] > 0)) return false;
  state.kits[type] -= 1;
  if (!state.kits[type]) delete state.kits[type];
  return true;
}

/** Gold the kit buildings would cost without the kit (the worth shown in the choice; Weichen and goods not counted). */
export function kitWorth(o) {
  let n = 0;
  for (const [type, k] of Object.entries(o.kits)) n += (CONFIG.buildings[type]?.cost ?? 0) * k;
  return n;
}

/**
 * POLISH 3 (QA 05.12.): every delivery names its worth – „Wert 160 Gold“, „Wert 150 FP“ (a free Weiche counts its FP
 * price), „Wert 90 Gold + 50 FP“. Goods in the HQ are not counted (the line „+20 Granaten im HQ“ names them).
 */
export function worthText(o) {
  const p = o.plus;
  const gold = kitWorth(o) + (o.gold ?? 0) + (p?.kind === 'gold' ? p.n : 0);
  const switchFp = Math.min(...Object.values(CONFIG.tech.nodes).filter((n) => n.pair).map((n) => n.cost));
  const fp = (o.kits[SWITCH] ?? 0) * switchFp + (p?.kind === 'fp' ? p.n : 0);
  if (gold && fp) return t('Wert {g} Gold + {f} FP', { g: int(gold), f: int(fp) });
  if (fp) return t('Wert {n} FP', { n: int(fp) });
  return gold ? t('Wert {n} Gold', { n: int(gold) }) : '';
}

function kitText(type, n) {
  if (type === SWITCH) return n === 1 ? t('1 Weiche gratis') : t('{n} Weichen gratis', { n });
  const d = CONFIG.buildings[type];
  return t('{n}× {name} gratis', { n, name: d?.short ?? d?.name ?? type });
}

function swapText(o) {
  const names = o.swapped.map((type) => (type === SWITCH ? t('Weiche') : CONFIG.buildings[type]?.short ?? type));
  return names.length ? names.join(', ') : CONFIG.goods[F.supply[o.from]?.plus?.good]?.name ?? '';
}

/** What a delivery brings, short: „2× Depot gratis“, „1× Armbrust gratis · +20 Bolzen im HQ“. */
export function deliveryWhat(o) {
  const parts = Object.entries(o.kits).map(([type, n]) => kitText(type, n));
  const p = o.plus;
  if (o.gold) parts.push(t('+{n} Gold statt {what}', { n: o.gold, what: swapText(o) }));
  if (p?.kind === 'gold') parts.push(t('+{n} Gold', { n: p.n }));
  else if (p?.kind === 'fp') parts.push(t('+{n} FP', { n: p.n }));
  else if (p) parts.push(t('+{n} {good} im HQ', { n: p.n, good: low(CONFIG.goods[p.good]?.name ?? p.good) }));
  return parts.join(' · ');
}

/** Name of the kit (CONFIG text, English by the overlay): „Depot-Kolonne“. */
export function deliveryName(o) {
  return o.name;
}

/** One line what the kit changes in the opening. */
export function deliveryPlan(o) {
  if (o.swapped?.length && !Object.keys(o.kits).length) return t('Der Bausatz passt nicht auf diese Karte. Du bekommst seinen Wert in Gold.');
  return F.supply[o.from]?.plan ?? '';
}

/** One line for toast and button: „Lieferung aus Kohlental: Armbrust-Trupp – 1× Armbrust gratis“. */
export function deliveryLine(o) {
  return t('Lieferung aus {map}: {name} – {what}', { map: CONFIG.maps[o.from]?.name ?? o.from, name: deliveryName(o), what: deliveryWhat(o) });
}
