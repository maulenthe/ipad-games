// What would help: after a lost level, and before a reward is chosen. Pure, no words (texts.js: end.advice, perkNow).
import { CONFIG } from '../config.js';
import { hallOf, levelOf, otherEnd } from './state.js';
import { planePrice } from './actions.js';
import { nextRoute, reachable, waitingFor } from './network.js';
import { distanceKm } from './geo.js';

/** { code: 'noWay' | 'parked' | 'rich' | 'thin', city?, n?, plane? } or null for a level that was not lost by an airport. */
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
  const [route] = count((dest) => nextRoute(state, id, dest));
  return { code: 'thin', city: otherEnd(route, id) };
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
 * Aircraft go where the need is greatest: a city without a route first, then a route without an aircraft, then the fullest route.
 * { code: 'new', city, to, per } | { code: 'empty', a, b, per } | { code: 'busy', a, b, from, to } | { code: 'none' }
 * | { code: 'hall', city, n, from, to } | { code: 'ground', plane, from, to } | { code: 'cash', from, total, plane?, lacks? }
 */
export function perkEffect(state, id) {
  const perk = CONFIG.perks[id];
  if (perk.planes) {
    const ids = Object.keys(state.cities);
    const parked = state.planes.filter((p) => p.route === null).length;
    const lonely = parked ? null : ids.find((c) => !state.routes.some((r) => r.a === c || r.b === c));
    if (lonely && ids.length > 1) {
      const to = ids.filter((c) => c !== lonely).sort((x, y) => distanceKm(lonely, x) - distanceKm(lonely, y))[0];
      return { code: 'new', city: lonely, to, per: seatsPerMinute(state, lonely, to, perk.planes) };
    }
    const empty = state.routes.find((r) => !flown(state, r).length);
    if (empty) return { code: 'empty', a: empty.a, b: empty.b, per: seatsPerMinute(state, empty.a, empty.b, perk.planes) };
    let best = null; let most = -1;
    for (const r of state.routes) { const n = waitingFor(state, r); if (n > most) { most = n; best = r; } }
    if (!best) return { code: 'none' };
    const now = flown(state, best);
    return { code: 'busy', a: best.a, b: best.b, from: seatsPerMinute(state, best.a, best.b, now), to: seatsPerMinute(state, best.a, best.b, [...now, ...perk.planes]) };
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
