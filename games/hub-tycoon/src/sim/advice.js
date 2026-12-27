// What would help: after a lost level, and before a reward is chosen. Pure, no words (texts.js: end.advice, perkNow).
import { CONFIG } from '../config.js';
import { flightProfit, hallOf, levelOf, otherEnd } from './state.js';
import { planePrice } from './actions.js';
import { nextRoute, planeNeed, reachable, waitingFor } from './network.js';
import { distanceKm } from './geo.js';

/** { code: 'noWay' | 'parked' | 'rich' | 'thin' | 'crowded', city?, n?, plane?, planes? } or null for a level that was not lost by an airport. */
export function advise(state) {
  const id = state.over?.city;
  if (!id) return null;
  const { waiting } = state.cities[id];
  const count = (key) => {
    const map = new Map();
    for (const dest of waiting) { const k = key(dest); if (k) map.set(k, (map.get(k) ?? 0) + 1); }
    return [...map].sort((x, y) => y[1] - x[1])[0] ?? null;
  };
  const stranded = waiting.filter((dest) => !reachable(state, id, dest)).length;
  if (stranded * 2 >= waiting.length) {
    const [city, n] = count((dest) => (reachable(state, id, dest) ? null : dest));
    return { code: 'noWay', city, n };
  }
  if (state.planes.some((p) => p.route === null && p.at === null)) return { code: 'parked' };
  const type = levelOf(state).shop?.find((t) => state.cash >= planePrice(state, t));
  if (type) return { code: 'rich', n: state.cash, plane: type };
  // The route most of them waited for, with what flew there: the advice knows the situation (blind test 3).
  const [route, n] = count((dest) => nextRoute(state, id, dest));
  const planes = state.planes.filter((p) => p.route === route.id).length;
  return { code: planes > 1 ? 'crowded' : 'thin', city: otherEnd(route, id), n, planes };
}

/** Seats per minute that these aircraft carry on one route: every leg takes the flight and the time on the ground. */
export function seatsPerMinute(state, a, b, types) {
  const km = distanceKm(a, b);
  let seats = 0;
  for (const type of types) { const P = CONFIG.planes[type]; seats += (P.seats * 60) / (km / P.kmPerSec + P.ground * state.ground); }
  return Math.round(seats);
}

const flown = (state, route) => state.planes.filter((p) => p.route === route.id).map((p) => p.type);

/**
 * What a reward would change in the game as it stands. Every card speaks of itself: its own numbers, never the same sentence twice.
 * Aircraft fly at once where the need is greatest (network.js planeNeed).
 * { code: 'empty', a, b, per } | { code: 'busy', a, b, from, to } | { code: 'none' }
 * | { code: 'hall', city, n, from, to } | { code: 'ground', plane, from, to } | { code: 'cash', from, total, plane?, lacks? }
 */
export function perkEffect(state, id) {
  const perk = CONFIG.perks[id];
  if (perk.planes) {
    const need = planeNeed(state);
    if (!need) return { code: 'none' };
    const { a, b } = need.route;
    if (need.kind === 'empty') return { code: 'empty', a, b, per: seatsPerMinute(state, a, b, perk.planes) };
    const now = flown(state, need.route);
    return { code: 'busy', a, b, from: seatsPerMinute(state, a, b, now), to: seatsPerMinute(state, a, b, [...now, ...perk.planes]) };
  }
  if (perk.hall) {
    const city = Object.keys(state.cities).reduce((x, y) => (state.cities[y].waiting.length / hallOf(state, y) > state.cities[x].waiting.length / hallOf(state, x) ? y : x));
    return { code: 'hall', city, n: state.cities[city].waiting.length, from: hallOf(state, city), to: hallOf(state, city) + perk.hall };
  }
  if (perk.ground) {
    const count = {};
    for (const p of state.planes) count[p.type] = (count[p.type] ?? 0) + 1;
    const plane = Object.keys(count).reduce((x, y) => (count[y] > count[x] ? y : x));
    const from = CONFIG.planes[plane].ground * state.ground;
    return { code: 'ground', plane, from, to: from * perk.ground };
  }
  // Money: what it newly pays for – not what the till could buy anyway.
  const total = state.cash + perk.cash;
  const shop = [...levelOf(state).shop].sort((x, y) => planePrice(state, y) - planePrice(state, x)); // dearest first
  const fresh = shop.find((t) => planePrice(state, t) > state.cash && planePrice(state, t) <= total);
  if (fresh) return { code: 'cash', from: state.cash, total, plane: fresh, lacks: 0 };
  const far = shop.reverse().find((t) => planePrice(state, t) > total); // the cheapest one still out of reach
  return far ? { code: 'cash', from: state.cash, total, plane: far, lacks: planePrice(state, far) - total } : { code: 'cash', from: state.cash, total, plane: null, lacks: 0 };
}

/** Cost of one flight and the travellers it needs for a profit (null: none even when full). Only in levels with money. */
function flightMoney(state, type, a, b) {
  if (levelOf(state).money === undefined) return null;
  const km = distanceKm(a, b); const { seats } = CONFIG.planes[type];
  let even = null;
  for (let n = 1; n <= seats && even === null; n++) if (flightProfit(type, km, n) > 0) even = n;
  return { cost: -flightProfit(type, km, 0), even, seats };
}

/**
 * What it means to put this aircraft on this route – before it is done (blind test 3: costs, the way of the travellers
 * and the loss of a last aircraft showed only afterwards).
 * { waiting, type, money: { cost, even, seats } | null, ferry (seconds until it is there), last: { a, b, n } | null }
 * route null: only `last` counts (the aircraft is lifted, or goes back below).
 */
export function movePreview(state, planeId, routeId) {
  const plane = state.planes.find((p) => p.id === planeId);
  const route = state.routes.find((r) => r.id === routeId) ?? null;
  if (!plane) return null;
  const old = state.routes.find((r) => r.id === plane.route) ?? null;
  // The game as it would be after the move: travellers choose their way anew (a route counts only with an aircraft).
  const after = { ...state, planes: state.planes.map((p) => (p === plane ? { ...p, route: route && route !== old ? route.id : null } : p)) };
  const alone = old && old !== route && state.planes.filter((p) => p.route === old.id).length === 1;
  const last = alone ? { a: old.a, b: old.b, n: lostWays(state, after) } : null;
  if (!route || route === old) return { waiting: 0, type: plane.type, money: null, ferry: 0, last };
  // The way there: from where it stands (or lands) to the nearer end of the route.
  const from = plane.to ?? plane.at;
  const km = from === null || from === route.a || from === route.b ? 0 : Math.min(distanceKm(from, route.a), distanceKm(from, route.b));
  const rest = plane.to ? (1 - plane.t) * distanceKm(plane.at, plane.to) : 0;
  return { waiting: waitingFor(after, route), type: plane.type, money: flightMoney(state, plane.type, route.a, route.b),
    ferry: Math.round((km + rest) / CONFIG.planes[plane.type].kmPerSec), last };
}

/** Travellers who have a way now and none after the move. */
function lostWays(state, after) {
  let n = 0;
  for (const id in state.cities) for (const dest of state.cities[id].waiting) if (reachable(state, id, dest) && !reachable(after, id, dest)) n += 1;
  return n;
}

/** A new route before it is drawn: the aircraft that will fly it (the first free one, as openRoute takes it), its money, and who would take it. */
export function routePreview(state, a, b) {
  const free = state.planes.find((p) => p.route === null);
  // Who would take it: the game with this route and an aircraft on it.
  const route = { id: -1, a, b };
  const flown = free ? state.planes.map((p) => (p === free ? { ...p, route: -1 } : p)) : [...state.planes, { route: -1 }];
  const waiting = waitingFor({ ...state, routes: [...state.routes, route], planes: flown }, route);
  return { type: free?.type ?? null, money: free ? flightMoney(state, free.type, a, b) : null, waiting };
}
