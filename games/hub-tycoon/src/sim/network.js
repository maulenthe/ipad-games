// Which route a traveller takes. Only routes with an aircraft count.
import { CONFIG } from '../config.js';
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

/**
 * Where one more aircraft is needed most: a route without an aircraft that would be used, then the route that is
 * shortest of seats for those who wait. A new aircraft flies there at once – it never waits below while routes exist.
 * { kind: 'empty' | 'busy', route } | null (no route yet)
 */
export function planeNeed(state) {
  // A route without an aircraft counts when it would be used: travellers would take it, or one of its ends has no flown route at all.
  const flown = (c) => state.routes.some((r) => (r.a === c || r.b === c) && state.planes.some((p) => p.route === r.id));
  let empty = null; let wants = 0;
  for (const r of state.routes) {
    if (state.planes.some((p) => p.route === r.id)) continue;
    const n = waitingFor({ ...state, planes: [...state.planes, { route: r.id }] }, r) + (flown(r.a) && flown(r.b) ? 0 : 1000);
    if (n > wants) { wants = n; empty = r; }
  }
  if (empty) return { kind: 'empty', route: empty };
  // The route that is shortest of seats: travellers waiting for it, measured against what its aircraft carry.
  let best = null; let most = -1;
  for (const r of state.routes) {
    const km = distanceKm(r.a, r.b); let power = 0;
    for (const p of state.planes) if (p.route === r.id) { const P = CONFIG.planes[p.type]; power += P.seats / (P.ground * state.ground + km / P.kmPerSec); }
    const n = waitingFor(state, r) / power;
    if (n > most) { most = n; best = r; }
  }
  return best ? { kind: 'busy', route: best } : null;
}
