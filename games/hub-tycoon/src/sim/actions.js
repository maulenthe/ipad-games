// The only way to change the state from outside: applyAction(state, action) -> { ok, reason?, ... }
import { CONFIG } from '../config.js';
import { addPlane, levelOf, placePlane, planeById, routeById, unload } from './state.js';
import { planeNeed } from './network.js';

// A refusal names its reason as a code (and a number, if it has one); the words stand in texts.js.
const no = (reason, n = 0) => ({ ok: false, reason, n });

/** Thousand euros; every aircraft bought makes every type dearer by its fixed step. */
export const planePrice = (state, type) => CONFIG.planes[type].price + CONFIG.planes[type].step * state.bought;

/** Thousand euros; every step built makes the next one dearer. */
export const buildPrice = (state, what) => CONFIG.build[what].price + CONFIG.build[what].step * state.built;

const ACTIONS = {
  /** Draw a route. A free aircraft starts on it at once. */
  openRoute(state, { a, b }) {
    if (!Object.hasOwn(state.cities, a) || !Object.hasOwn(state.cities, b) || a === b) return no('ends');
    if (state.routes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))) return no('exists');
    const { maxRoutes } = levelOf(state);
    if (state.routes.length >= maxRoutes) return no('maxRoutes', maxRoutes);
    let color = 0;
    while (state.routes.some((r) => r.color === color)) color += 1;
    const route = { id: state.nextId++, a, b, color, profit: 0 };
    state.routes.push(route);
    state.net += 1;
    const free = state.planes.find((p) => p.route === null);
    if (free) ACTIONS.movePlane(state, { plane: free.id, route: route.id });
    return { ok: true, route: route.id, plane: free?.id ?? null };
  },

  /** Its aircraft return to the hangar; those in the air land first. */
  closeRoute(state, { route: id }) {
    if (!routeById(state, id)) return no('gone');
    for (const plane of state.planes) if (plane.route === id) ACTIONS.movePlane(state, { plane: plane.id, route: null });
    state.routes = state.routes.filter((r) => r.id !== id);
    state.net += 1;
    return { ok: true };
  },

  /** Put an aircraft on a route, or into the hangar (route null). In the air it lands first. */
  movePlane(state, { plane: planeId, route: routeId }) {
    const plane = planeById(state, planeId);
    const route = routeId === null ? null : routeById(state, routeId);
    if (!plane || (routeId !== null && !route)) return no('cannot');
    if (plane.route === routeId) return no(route ? 'here' : 'parked');
    plane.route = routeId;
    state.net += 1;
    if (plane.to) return { ok: true, afterLanding: true };
    if (plane.at === null) placePlane(state, plane, route);
    else {
      unload(state, plane);
      if (!route) plane.at = null;
    }
    return { ok: true, afterLanding: false };
  },

  buyPlane(state, { plane: type }) {
    if (!levelOf(state).shop?.includes(type)) return no('notHere');
    const price = planePrice(state, type);
    if (state.cash < price) return no('short', price - state.cash);
    state.cash -= price;
    state.bought += 1;
    // Like a reward: the new aircraft flies at once where one is needed most; without such a route it waits below.
    const need = planeNeed(state);
    const route = need?.route.id ?? null;
    const plane = addPlane(state, type);
    if (route !== null) ACTIONS.movePlane(state, { plane: plane.id, route });
    return { ok: true, plane: plane.id, route };
  },

  /** Extend one airport: more seats or a shorter stay, only there. */
  build(state, { city: id, what }) {
    const city = Object.hasOwn(state.cities, id) ? state.cities[id] : null; const step = Object.hasOwn(CONFIG.build, what) ? CONFIG.build[what] : null;
    if (!levelOf(state).build || !city || !step) return no('notHere');
    if (city[what] >= step.max) return no('built');
    const price = buildPrice(state, what);
    if (state.cash < price) return no('short', price - state.cash);
    state.cash -= price;
    state.built += 1;
    city[what] += 1;
    return { ok: true };
  },

  /** The weekend reward: one of two. */
  choose(state, { index }) {
    const perk = Number.isInteger(index) && Object.hasOwn(CONFIG.perks, state.choice?.[index] ?? '') ? CONFIG.perks[state.choice[index]] : null;
    if (!perk) return no('pick');
    // A new aircraft flies at once where the card said it would (network.js planeNeed); without such a route it waits below.
    const need = perk.planes ? planeNeed(state) : null;
    const route = need?.route.id ?? null;
    for (const type of perk.planes ?? []) { const plane = addPlane(state, type); if (route !== null) ACTIONS.movePlane(state, { plane: plane.id, route }); }
    state.hall += perk.hall ?? 0;
    state.ground *= perk.ground ?? 1;
    if (state.cash !== null) state.cash += perk.cash ?? 0;
    state.choice = null;
    return { ok: true, route };
  },
};

export function applyAction(state, action) {
  if (state.over) return no('over');
  return Object.hasOwn(ACTIONS, action.type) ? ACTIONS[action.type](state, action) : no('unknown');
}
