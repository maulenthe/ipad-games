// What the game should explain right now. Pure: reads the state, returns a step as data, holds no words and draws nothing.
// main.js keeps the clock of a step (CONFIG.guide: hold, time, nudge), texts.js holds its sentence, render.js and ui.js its mark.
//
// A step: { id, cities?: [from, to], plane?, route?, city? }
import { CONFIG } from './config.js';
import { distanceKm } from './sim/geo.js';
import { nextRoute, reachable } from './sim/network.js';
import { hallOf, levelOf } from './sim/state.js';
import { buildPrice, planePrice } from './sim/actions.js';

const isParked = (p) => p.route === null && p.at === null;
const planesOn = (state, route) => state.planes.filter((p) => p.route === route.id);

/** Travellers at both ends that want to take this route. */
function crowdOn(state, route) {
  let n = 0;
  for (const id of [route.a, route.b]) for (const dest of state.cities[id].waiting) if (nextRoute(state, id, dest) === route) n += 1;
  return n;
}

/** Travellers at the ends of a route who have no way at all. */
function strandedAt(state, route) {
  let n = 0;
  for (const id of [route.a, route.b]) for (const dest of state.cities[id].waiting) if (!reachable(state, id, dest)) n += 1;
  return n;
}

/**
 * The aircraft that is missed least: from the route with the most aircraft, then the fewest travellers.
 * The last aircraft of a route moves only if more than `need` travellers wait for it elsewhere – so the guide never sends one aircraft to and fro.
 */
function spare(state, target, need = 0) {
  let best = null; let bestScore = -Infinity;
  for (const route of state.routes) {
    if (route.id === target.id) continue;
    const planes = planesOn(state, route);
    if (!planes.length) continue;
    const crowd = crowdOn(state, route);
    if (planes.length < 2 && crowd + 4 > need) continue;
    const score = planes.length * 100 - crowd;
    if (score > bestScore) { bestScore = score; best = planes.find((p) => !p.to) ?? planes[0]; }
  }
  return best;
}

/** A new city without a route, and its nearest neighbour. */
function alone(state) {
  const ids = Object.keys(state.cities);
  const id = ids.find((c) => !state.routes.some((r) => r.a === c || r.b === c));
  if (!id || ids.length < 2) return null;
  const near = ids.filter((c) => c !== id).sort((x, y) => distanceKm(id, x) - distanceKm(id, y))[0];
  return [near, id];
}

/** The fullest airport whose ring runs, and the route its travellers wait for. */
function trouble(state) {
  const hot = Object.keys(state.cities).filter((id) => state.cities[id].ring > 0)
    .sort((x, y) => state.cities[y].ring - state.cities[x].ring)[0];
  if (!hot) return null;
  const count = new Map();
  for (const dest of state.cities[hot].waiting) { const r = nextRoute(state, hot, dest); if (r) count.set(r, (count.get(r) ?? 0) + 1); }
  const route = [...count].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
  return { city: hot, route };
}

/** What every level asks for when it is missing: a first route, a route to a new city, a use for a free aircraft, an aircraft for a route. */
function basics(state) {
  const ids = Object.keys(state.cities);
  if (!state.routes.length) return ids.length > 1 ? { id: 'route', cities: [ids[0], ids[1]] } : null;
  const lonely = alone(state);
  if (lonely) return { id: 'city', cities: lonely };
  const empty = state.routes.find((r) => !planesOn(state, r).length);
  const parked = state.planes.find(isParked);
  if (parked) {
    const route = empty ?? state.routes.reduce((x, y) => (crowdOn(state, y) > crowdOn(state, x) ? y : x));
    return { id: 'park', plane: parked.id, route: route.id };
  }
  if (empty) {
    const plane = spare(state, empty, strandedAt(state, empty));
    if (!plane) return null;
    const hot = [empty.a, empty.b].filter((id) => state.cities[id].ring > 0).sort((x, y) => state.cities[y].ring - state.cities[x].ring)[0];
    return hot ? { id: 'ring', city: hot, plane: plane.id, route: empty.id } : { id: 'empty', plane: plane.id, route: empty.id };
  }
  return null;
}

/** An airport overflows although its route is flown: one more aircraft for that route. */
function rescue(state, from = 0) {
  const t = trouble(state);
  if (!t?.route || state.cities[t.city].ring < from) return null;
  const plane = spare(state, t.route);
  return plane ? { id: 'ring', city: t.city, plane: plane.id, route: t.route.id } : null;
}

/**
 * The guided first flight. `seen` holds the ids of sentences that only stand for a while and are over.
 * Order: goal → first move → what it does → reward → danger → how to lose and to win.
 */
export function introStep(state, seen) {
  if (state.over || state.choice) return null;
  if (!state.routes.length && !seen.has('goal')) return { id: 'goal', city: Object.keys(state.cities)[0] };
  const need = basics(state);
  // What the first route does comes before the spare aircraft: one thing at a time.
  if (need && need.id !== 'park') return need;
  if (!state.delivered) return { id: 'fly', plane: state.planes.find((p) => p.route !== null)?.id ?? null };
  if (!seen.has('shape')) {
    const city = Object.keys(state.cities).reduce((x, y) => (state.cities[y].waiting.length > state.cities[x].waiting.length ? y : x));
    if (state.cities[city].waiting.length) return { id: 'shape', city };
  }
  if (need) return need;
  const t = trouble(state);
  if (t && !seen.has('lose')) return { id: 'lose', city: t.city };
  const help = rescue(state, 0.3);
  if (help) return help;
  if (!seen.has('win') && (seen.has('lose') || state.delivered * 2 >= levelOf(state).goal)) return { id: 'win' };
  return null;
}

/**
 * A level after the guided flight. `tips` holds what was said before, `idle` the seconds since the player last did something.
 * New things are said once, at their first moment. What is missing shows itself again after CONFIG.guide.nudge seconds.
 */
export function levelStep(state, tips, idle) {
  if (state.over || state.choice) return null;
  const level = levelOf(state);
  const fresh = (id) => !tips[id];
  const need = basics(state);
  // The basics of the guided flight come back only when the player waits.
  if (need && (idle >= CONFIG.guide.nudge || (fresh(need.id) && Object.hasOwn(CONFIG.tips, need.id)))) return need;
  if (fresh('ring')) { const help = rescue(state); if (help) return help; }
  if (level.money !== undefined && fresh('cash')) return { id: 'cash' };
  if (level.shop?.includes('jumbo') && fresh('jumbo')) return { id: 'jumbo' };
  if (state.rush && fresh('rush')) return { id: 'rush', city: state.rush.city };
  if (level.build && fresh('build') && !state.built && state.cash >= buildPrice(state, 'terminal')) {
    const ids = Object.keys(state.cities);
    const city = ids.reduce((x, y) => (state.cities[y].waiting.length / hallOf(state, y) > state.cities[x].waiting.length / hallOf(state, x) ? y : x));
    if (state.cities[city].waiting.length >= hallOf(state, city) * CONFIG.airport.rushAt) return { id: 'build', city };
  }
  if (level.shop && fresh('buy') && !state.bought && state.routes.length) {
    const type = level.shop.find((t) => state.cash >= planePrice(state, t));
    if (type) return { id: 'buy', type };
  }
  if (level.shop && state.bought && fresh('dearer')) return { id: 'dearer', type: level.shop[0] };
  if (fresh('profit')) { const route = state.routes.find((r) => r.profit !== 0); if (route) return { id: 'profit', route: route.id }; }
  return null;
}
