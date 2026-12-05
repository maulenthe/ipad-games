// SLC-022 Feldzug-Karte – Probe Kapitel I (CEO 05.12.): the campaign as a net of maps. Every won map is a node and
// supplies one thing (CONFIG.campaignNet.supply); before a start the player takes ONE delivery from a won neighbour as a
// start bonus. Pure and deterministic: the meta save (stars) comes in as an argument, the match gets the delivery as
// an action at tick 0 (actions.js 'supply').
import { CONFIG } from '../config.js';
import { hqCap } from './tech.js';
import { t } from '../i18n.js';

const F = CONFIG.campaignNet;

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
 * The delivery of map `from` won with `n` stars: { from, stars, kind: 'good' | 'gold' | 'fp', good, n }, or null
 * (no supply on this map or not won).
 */
export function supplyOf(from, n) {
  const s = F.supply[from];
  const f = F.starFactor[Math.max(0, Math.min(3, n | 0))] ?? 0;
  if (!s || !f) return null;
  const kind = s.good ? 'good' : s.gold ? 'gold' : 'fp';
  return { from, stars: n | 0, kind, good: s.good ?? null, n: Math.round(s.n * f) };
}

/** Deliveries offered before a start on mapId: one per won neighbour, best stars first, then campaign order. */
export function supplyOffers(stars, mapId) {
  const out = [];
  for (const id of frontNeighbours(mapId)) {
    const o = supplyOf(id, bestStars(stars, id));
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
 * a neighbour of this map. { ok } or { ok: false, reason }.
 */
export function applySupply(state, from, stars) {
  if (state.rules !== 'campaign' || state.tick !== 0 || state.daily) return { ok: false, reason: t('Lieferung nur beim Start') };
  if (!frontNeighbours(state.mapId).includes(from)) return { ok: false, reason: t('Keine Verbindung zu dieser Karte') };
  const o = supplyOf(from, stars);
  if (!o) return { ok: false, reason: t('Keine Lieferung') };
  if (o.kind === 'gold') state.gold += o.n;
  else if (o.kind === 'fp') state.fp += o.n;
  else {
    const hq = state.buildings.find((b) => b.type === 'hq' && !b.outpost);
    hq.store[o.good] = Math.min(hqCap(state, hq), (hq.store[o.good] ?? 0) + o.n);
  }
  return { ok: true };
}

/** What a delivery brings, short: „+30 Bolzen im HQ“, „+45 Gold“, „+45 FP“. */
export function deliveryWhat(o) {
  if (o.kind === 'gold') return t('+{n} Gold', { n: o.n });
  if (o.kind === 'fp') return t('+{n} FP', { n: o.n });
  return t('+{n} {good} im HQ', { n: o.n, good: CONFIG.goods[o.good]?.name ?? o.good });
}

/** One line for toast and button: „Lieferung aus Kohlental: +30 Bolzen im HQ“. */
export function deliveryLine(o) {
  return t('Lieferung aus {map}: {what}', { map: CONFIG.maps[o.from]?.name ?? o.from, what: deliveryWhat(o) });
}
