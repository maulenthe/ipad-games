import { CONFIG } from '../config.js';
import { fare } from './flights.js';
import { modelSeatsPerWeek } from './fleet.js';
import { distanceKm } from './geo.js';

const C = CONFIG.competition;

/** Enter one established market. Keep that route even if the player later leaves it. */
export function chooseRivalRoute(state, weekNo) {
  if (state.over || state.competition || !C.modes.includes(state.mode) || weekNo < C.firstWeek) return null;
  if (state.mode === 'free' && !state.quietStart) return null;
  let busiest = null;
  let passengers = C.minWeeklyPassengers - 1;
  for (const route of state.routes) {
    const served = route.lastWeek?.pax ?? 0;
    if (served <= passengers || distanceKm(route.a, route.b) > CONFIG.planes[C.model].range) continue;
    if (!state.planes.some(plane => plane.route === route.id)) continue;
    busiest = route;
    passengers = served;
  }
  return busiest ? { a: busiest.a, b: busiest.b, since: state.lastDay } : null;
}

export function rivalOnRoute(state, a, b) {
  const rival = state.competition;
  return Boolean(rival && ((rival.a === a && rival.b === b) || (rival.a === b && rival.b === a)));
}

export function rivalPrice(a, b) {
  return fare(distanceKm(a, b), C.tier, C.profile);
}

/** The rival attracts more direct bookings when its ticket is cheaper, up to its seat supply. */
export function divertedDemand(state, a, b, tier, demand) {
  if (!rivalOnRoute(state, a, b)) return 0;
  const distance = distanceKm(a, b);
  const player = fare(distance, tier, state.profile);
  const saving = Math.max(0, 1 - rivalPrice(a, b) / player);
  const share = Math.min(C.maxShare, C.baseShare + saving * C.priceWeight);
  return Math.min(demand * share, modelSeatsPerWeek(distance, CONFIG.planes[C.model]) / 2);
}
