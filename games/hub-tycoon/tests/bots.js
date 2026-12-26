// Bots for the balance tests. `active` plays like a person: at most one action every 2 seconds.
import { CONFIG } from '../src/config.js';
import { createGame, step, levelOf, hallOf } from '../src/sim/state.js';
import { applyAction, buildPrice, planePrice } from '../src/sim/actions.js';
import { distanceKm } from '../src/sim/geo.js';
import { reachable, nextRoute } from '../src/sim/network.js';

const DT = 1 / CONFIG.sim.tickRate;

/** Travellers per seat that want to take this route now. */
function pressure(state, route) {
  let waiting = 0;
  for (const id of [route.a, route.b]) {
    const city = state.cities[id];
    for (const dest of city.waiting) if (nextRoute(state, id, dest) === route) waiting += 1 + 3 * city.ring;
  }
  let power = 0;
  for (const p of state.planes) if (p.route === route.id) {
    const type = CONFIG.planes[p.type];
    power += type.seats / (type.ground * state.ground + distanceKm(route.a, route.b) / type.kmPerSec);
  }
  return { waiting, power, planes: state.planes.filter((p) => p.route === route.id).length, need: power ? waiting / power : Infinity };
}

/** The action a careful player would take now, or null. */
export function nextMove(state) {
  if (state.choice) {
    const wish = ['jet', 'jumbo', 'prop2', 'prop', 'cash', 'crew', 'hall'];
    const [a, b] = state.choice;
    return { type: 'choose', index: wish.indexOf(a) <= wish.indexOf(b) ? 0 : 1 };
  }
  const ids = Object.keys(state.cities);
  const free = state.planes.find((p) => p.route === null && p.at === null);
  const list = state.routes.map((route) => ({ route, ...pressure(state, route) }));
  const served = list.filter((r) => r.planes).sort((x, y) => y.need - x.need);

  // 1. Connect a new city with its nearest neighbour.
  const lost = ids.find((id) => !state.routes.some((r) => r.a === id || r.b === id));
  if (lost && state.routes.length < levelOf(state).maxRoutes) {
    const near = ids.filter((id) => id !== lost).sort((x, y) => distanceKm(lost, x) - distanceKm(lost, y))[0];
    return { type: 'openRoute', a: lost, b: near };
  }
  // 2. A route without aircraft, or the fullest one, gets the free or the least needed aircraft.
  const empty = list.find((r) => !r.planes);
  const worst = empty ?? served[0];
  if (free && worst) return { type: 'movePlane', plane: free.id, route: worst.route.id };
  const type = ['jumbo', 'jet', 'prop'].find((t) => levelOf(state).shop?.includes(t) && state.cash >= planePrice(state, t));
  if (type) return { type: 'buyPlane', plane: type };
  const from = (r) => state.planes.find((p) => p.route === r.route.id).id;
  const spare = served.filter((r) => r.planes > 1).at(-1);
  if (worst && spare && spare !== worst && (empty || worst.need > spare.need * 2 + 4)) {
    return { type: 'movePlane', plane: from(spare), route: worst.route.id };
  }
  // 3. Nobody spare: lend the aircraft of the calmest route to stranded travellers.
  const stranded = ids.reduce((n, id) => n + state.cities[id].waiting.filter((d) => !reachable(state, id, d)).length, 0);
  if (empty && stranded > 14 && served.length) {
    const calm = served.reduce((x, y) => (y.waiting < x.waiting ? y : x));
    return { type: 'movePlane', plane: from(calm), route: empty.route.id };
  }
  return null;
}

/** Building where the ring runs: a bigger hall first, then the second runway. */
export function buildMove(state) {
  if (!levelOf(state).build || state.choice || state.built > state.bought + 1) return null;
  const hot = Object.keys(state.cities).filter((id) => state.cities[id].waiting.length >= hallOf(state, id) - 1)
    .sort((x, y) => state.cities[y].ring - state.cities[x].ring);
  for (const city of hot) for (const what of ['terminal', 'runway']) {
    if (state.cities[city][what] < CONFIG.build[what].max && state.cash >= buildPrice(state, what)) return { type: 'build', city, what };
  }
  return null;
}

export const noBuildMove = (state) => { const move = nextMove(state); return Boolean(move) && applyAction(state, move).ok; };

export function activeMove(state) {
  const move = buildMove(state) ?? nextMove(state);
  return Boolean(move) && applyAction(state, move).ok;
}

/** After the first route: only takes the first card at the weekend. */
export function passiveMove(state) {
  if (state.choice) return applyAction(state, { type: 'choose', index: 0 });
  if (!state.routes.length) { const [a, b] = Object.keys(state.cities); return applyAction(state, { type: 'openRoute', a, b }); }
  return false;
}

/** Something worth doing right now: decide, connect, use a free aircraft, buy, or help a filling airport. */
export function occasion(state) {
  const ids = Object.keys(state.cities);
  return Boolean(state.choice || state.rush
    || ids.some((id) => state.cities[id].waiting.length >= hallOf(state, id) * CONFIG.airport.rushAt)
    || ids.some((id) => !state.routes.some((r) => r.a === id || r.b === id))
    || state.planes.some((p) => p.route === null)
    || levelOf(state).shop?.some((type) => state.cash >= planePrice(state, type)));
}

export function play(levelId, seed, move = activeMove, { every = 2, until = 1200 } = {}) {
  const state = createGame(levelId, seed);
  let actions = 0; let next = 0; let quiet = 0; let longestQuiet = 0; let clock = 0; let rings = 0; let seen = 0;
  while (!state.over && clock < until) {
    if (clock >= next) { next = clock + every; if (move(state)) actions += 1; }
    step(state, DT);
    clock += DT;
    for (const e of state.events) if (e.id > seen) { seen = e.id; if (e.type === 'ring') rings += 1; }
    quiet = occasion(state) ? 0 : quiet + DT;
    longestQuiet = Math.max(longestQuiet, quiet);
  }
  return { state, actions, rings, longestQuiet, clock };
}
