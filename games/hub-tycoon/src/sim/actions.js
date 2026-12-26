// The only way to change the state from outside: applyAction(state, action) -> { ok, reason?, ... }
import { CONFIG } from '../config.js';
import { addPlane, levelOf, placePlane, planeById, routeById, unload } from './state.js';

const no = (reason) => ({ ok: false, reason });

/** Thousand euros; every aircraft bought makes the next one dearer. */
export const planePrice = (state, type) => Math.round(CONFIG.planes[type].price * (1 + CONFIG.priceStep * state.bought));

/** Thousand euros; every step built makes the next one dearer. */
export const buildPrice = (state, what) => Math.round(CONFIG.build[what].price * (1 + CONFIG.buildStep * state.built));

const ACTIONS = {
  /** Draw a route. A free aircraft starts on it at once. */
  openRoute(state, { a, b }) {
    if (!state.cities[a] || !state.cities[b] || a === b) return no('Ziehe von Flughafen zu Flughafen.');
    if (state.routes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))) return no('Diese Route gibt es schon.');
    const { maxRoutes } = levelOf(state);
    if (state.routes.length >= maxRoutes) return no(`Mehr als ${maxRoutes} Routen gehen nicht. Tippe eine an und schließe sie.`);
    let color = 0;
    while (state.routes.some((r) => r.color === color)) color += 1;
    const route = { id: state.nextId++, a, b, color, profit: 0, last: null };
    state.routes.push(route);
    state.net += 1;
    const free = state.planes.find((p) => p.route === null);
    if (free) ACTIONS.movePlane(state, { plane: free.id, route: route.id });
    return { ok: true, route: route.id, plane: free?.id ?? null };
  },

  /** Its aircraft return to the hangar; those in the air land first. */
  closeRoute(state, { route: id }) {
    if (!routeById(state, id)) return no('Diese Route gibt es nicht mehr.');
    for (const plane of state.planes) if (plane.route === id) ACTIONS.movePlane(state, { plane: plane.id, route: null });
    state.routes = state.routes.filter((r) => r.id !== id);
    state.net += 1;
    return { ok: true };
  },

  /** Put an aircraft on a route, or into the hangar (route null). In the air it lands first. */
  movePlane(state, { plane: planeId, route: routeId }) {
    const plane = planeById(state, planeId);
    const route = routeId === null ? null : routeById(state, routeId);
    if (!plane || (routeId !== null && !route)) return no('Das geht gerade nicht.');
    if (plane.route === routeId) return no(route ? 'Es fliegt schon hier.' : 'Es steht schon im Hangar.');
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
    if (!levelOf(state).shop?.includes(type)) return no('Das gibt es in diesem Level nicht.');
    const price = planePrice(state, type);
    if (state.cash < price) return no(`Es fehlen ${Math.ceil(price - state.cash)} Tsd. €.`);
    state.cash -= price;
    state.bought += 1;
    return { ok: true, plane: addPlane(state, type).id };
  },

  /** Extend one airport: more seats or a shorter stay, only there. */
  build(state, { city: id, what }) {
    const city = state.cities[id]; const step = Object.hasOwn(CONFIG.build, what) ? CONFIG.build[what] : null;
    if (!levelOf(state).build || !city || !step) return no('Das geht in diesem Level nicht.');
    if (city[what] >= step.max) return no('Das ist schon fertig ausgebaut.');
    const price = buildPrice(state, what);
    if (state.cash < price) return no(`Es fehlen ${Math.ceil(price - state.cash)} Tsd. €.`);
    state.cash -= price;
    state.built += 1;
    city[what] += 1;
    return { ok: true };
  },

  /** The weekend reward: one of two. */
  choose(state, { index }) {
    const perk = CONFIG.perks[state.choice?.[index]];
    if (!perk) return no('Wähle eine der beiden Karten.');
    for (const type of perk.planes ?? []) addPlane(state, type);
    state.hall += perk.hall ?? 0;
    state.ground *= perk.ground ?? 1;
    if (state.cash !== null) state.cash += perk.cash ?? 0;
    state.choice = null;
    return { ok: true };
  },
};

export function applyAction(state, action) {
  if (state.over) return no('Das Level ist vorbei.');
  if (state.choice && action.type !== 'choose') return no('Wähle zuerst deine Belohnung.');
  return Object.hasOwn(ACTIONS, action.type) ? ACTIONS[action.type](state, action) : no('Unbekannte Aktion.');
}
