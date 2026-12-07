// Route network: itineraries with up to `maxTransfers` changes, hub preference. Pure + deterministic.
// The routing table is derived from the routes (never stored in the save) and cached per network layout.
import { CONFIG } from '../config.js';
import { distanceKm } from './geo.js';
import { chapterIncludes } from './scenarios.js';

const N = CONFIG.network;
let cacheKey = '';
let cacheTable = null;

function signature(state, transfers) {
  const parts = state.routes.map((r) => (r.a < r.b ? `${r.a}${r.b}` : `${r.b}${r.a}`)).sort();
  return `${parts.join(',')}|${[...state.hubs].sort().join(',')}|${transfers}`;
}

export function isHub(state, city) {
  return state.hubs.includes(city);
}

/**
 * Best itinerary per (from, dest): { next, via, dist, transfers }.
 * Passengers prefer short trips, a hub as the transfer point, and reject big detours.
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
  const table = new Map();
  for (const from of [...adj.keys()].sort()) {
    const row = new Map();
    for (const k of adj.get(from)) row.set(k, { next: k, via: null, dist: distanceKm(from, k), transfers: 0 });
    if (transfers) {
      for (const k of adj.get(from)) {
        const d1 = distanceKm(from, k);
        const weight = isHub(state, k) ? N.hubPathWeight : 1;
        for (const dest of adj.get(k)) {
          if (dest === from || row.get(dest)?.transfers === 0) continue;
          const dist = d1 + distanceKm(k, dest);
          if (dist > N.maxDetour * distanceKm(from, dest)) continue;
          const old = row.get(dest);
          if (!old || dist * weight < old.dist * (isHub(state, old.via) ? N.hubPathWeight : 1)) {
            row.set(dest, { next: k, via: k, dist, transfers: 1 });
          }
        }
      }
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
  }
  return cacheTable;
}

/** All destinations reachable from `from`: Map dest -> itinerary. */
export function itineraries(state, from) {
  return table(state).get(from) ?? new Map();
}

/** Next airport on the way from `from` to `dest`, or null if the network no longer connects them. */
export function nextHop(state, from, dest) {
  return itineraries(state, from).get(dest)?.next ?? null;
}

/** Route object between two adjacent cities. */
export function routeBetween(state, a, b) {
  return state.routes.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) ?? null;
}
