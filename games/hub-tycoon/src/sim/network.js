// Which route a traveller takes. Only routes with an aircraft count.
import { distanceKm } from './geo.js';

const CHANGE_KM = 500; // changing aircraft feels as long as this detour
const cache = new WeakMap();

function build(state) {
  const ids = Object.keys(state.cities);
  const cost = {};
  for (const a of ids) { cost[a] = {}; for (const b of ids) cost[a][b] = a === b ? 0 : Infinity; }
  for (const r of state.routes) {
    if (!state.planes.some((p) => p.route === r.id)) continue;
    cost[r.a][r.b] = cost[r.b][r.a] = distanceKm(r.a, r.b) + CHANGE_KM;
  }
  for (const k of ids) for (const a of ids) for (const b of ids) {
    if (cost[a][k] + cost[k][b] < cost[a][b]) cost[a][b] = cost[a][k] + cost[k][b];
  }
  return { net: state.net, cost };
}

function costs(state) {
  let entry = cache.get(state);
  if (!entry || entry.net !== state.net) { entry = build(state); cache.set(state, entry); }
  return entry.cost;
}

export const reachable = (state, from, dest) => costs(state)[from][dest] < Infinity;

/** True if flying from `from` to `to` brings a traveller on the best way to `dest`. */
export function onTheWay(state, from, to, dest) {
  const cost = costs(state);
  return cost[from][dest] < Infinity && distanceKm(from, to) + CHANGE_KM + cost[to][dest] <= cost[from][dest] + 1e-6;
}

/** Travellers at both ends who wait for this route. */
export function waitingFor(state, route) {
  let n = 0;
  for (const id of [route.a, route.b]) for (const dest of state.cities[id].waiting) if (nextRoute(state, id, dest) === route) n += 1;
  return n;
}

/** The route a traveller waiting in `from` will take, or null. */
export function nextRoute(state, from, dest) {
  for (const r of state.routes) {
    if (r.a === from ? onTheWay(state, from, r.b, dest) : r.b === from && onTheWay(state, from, r.a, dest)) return r;
  }
  return null;
}
