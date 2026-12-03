import { CONFIG } from '../config.js';

const E = CONFIG.earlyGame;

/** The first steps of a new airline. The clock and the demand are the same as in the rest of the game. */
export function openingActive(state) {
  return Boolean(state.quietStart) && state.planes.filter(plane => plane.route !== null).length < E.guideUntilPlanes;
}

/** Next step of the first minutes: 'route' → 'assign' → 'firstFlight' → 'save' → 'secondPlane'. */
export function openingGoal(state) {
  if (!openingActive(state) || state.over) return null;
  if (!state.routes.length) return 'route';
  if (!state.planes.some(plane => plane.route !== null)) return 'assign';
  if (state.stats.flights < 2) return 'firstFlight';
  const hangar = state.planes.some(plane => plane.route === null);
  return hangar || state.cash >= CONFIG.planes[E.aircraft].price ? 'secondPlane' : 'save';
}
