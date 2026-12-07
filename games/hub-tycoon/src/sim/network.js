// Route network: passengers take the shortest way and change planes until they arrive. Pure + deterministic.
// The routing table is derived from the routes (never stored in the save) and cached per network layout.
import { CONFIG } from '../config.js';
import { distanceKm } from './geo.js';
import { chapterIncludes } from './scenarios.js';

const N = CONFIG.network;
let cacheKey = '';
let cacheTable = null;
let cacheOffers = null;

function signature(state, transfers) {
  const parts = state.routes.map((r) => (r.a < r.b ? `${r.a}${r.b}` : `${r.b}${r.a}`)).sort();
  return `${parts.join(',')}|${transfers}`;
}

export function isHub(state, city) {
  return state.hubs.includes(city);
}

/**
 * Shortest way from every city to every city it can reach: { next, via, stops, dist, transfers }.
 * `stops` are the airports where the passenger changes planes, `via` is the first of them.
 * Every step of a shortest way is itself the start of a shortest way, so a passenger who follows
 * `next` airport by airport always arrives.
 */
function buildTable(state, transfers) {
  const adj = new Map();
  for (const r of state.routes) {
    if (!adj.has(r.a)) adj.set(r.a, []);
    if (!adj.has(r.b)) adj.set(r.b, []);
    adj.get(r.a).push(r.b);
    adj.get(r.b).push(r.a);
  }
  for (const list of adj.values()) list.sort();
  const cities = [...adj.keys()].sort();
  const table = new Map();
  for (const from of cities) {
    const row = new Map();
    if (!transfers) {
      for (const k of adj.get(from)) row.set(k, { next: k, via: null, stops: [], dist: distanceKm(from, k), transfers: 0 });
      table.set(from, row);
      continue;
    }
    // Dijkstra on a small graph: pick the nearest open city by a linear scan.
    const dist = new Map([[from, 0]]);
    const before = new Map();
    const open = new Set(cities);
    while (open.size) {
      let at = null;
      for (const city of open) if (dist.has(city) && (at === null || dist.get(city) < dist.get(at))) at = city;
      if (at === null) break;
      open.delete(at);
      for (const k of adj.get(at)) {
        const d = dist.get(at) + distanceKm(at, k);
        if (open.has(k) && (!dist.has(k) || d < dist.get(k))) { dist.set(k, d); before.set(k, at); }
      }
    }
    for (const dest of cities) {
      if (dest === from || !dist.has(dest)) continue;
      const stops = [];
      for (let at = before.get(dest); at !== from; at = before.get(at)) stops.unshift(at);
      row.set(dest, { next: stops[0] ?? dest, via: stops[0] ?? null, stops, dist: dist.get(dest), transfers: stops.length });
    }
    table.set(from, row);
  }
  return table;
}

function table(state) {
  const transfers = N.maxTransfers >= 1 && chapterIncludes(state, 'transfers');
  const key = signature(state, transfers);
  if (key !== cacheKey) {
    cacheKey = key;
    cacheTable = buildTable(state, transfers);
    // Trips a city sells: no more than `maxTransfers` changes and no big detour.
    cacheOffers = new Map();
    for (const [from, row] of cacheTable) {
      cacheOffers.set(from, new Map([...row].filter(([dest, it]) =>
        it.transfers <= N.maxTransfers && it.dist <= N.maxDetour * distanceKm(from, dest))));
    }
  }
  return cacheTable;
}

/** All destinations that travellers from `from` book: Map dest -> itinerary. */
export function itineraries(state, from) {
  table(state);
  return cacheOffers.get(from) ?? new Map();
}

/** Next airport on the way from `from` to `dest`, or null if the network no longer connects them. */
export function nextHop(state, from, dest) {
  return table(state).get(from)?.get(dest)?.next ?? null;
}

/** Route object between two adjacent cities. */
export function routeBetween(state, a, b) {
  return state.routes.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) ?? null;
}
