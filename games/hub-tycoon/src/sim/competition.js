import { CONFIG } from '../config.js';
import { fare } from './flights.js';
import { modelSeatsPerWeek } from './fleet.js';
import { distanceKm } from './geo.js';

const C = CONFIG.competition;

/** Pick one established market and give the player time to adjust. */
export function updateCompetition(state, weekNo) {
  if (state.over || state.competition || !C.modes.includes(state.mode)) return null;
  if (state.competitionPlan) {
    const { a, b, opensOn } = state.competitionPlan;
    if (state.lastDay < opensOn) return null;
    state.competition = { a, b, since: opensOn };
    state.competitionPlan = null;
    return { kind: 'started', a, b };
  }
  if (weekNo < C.firstWeek - C.leadWeeks) return null;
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
  if (!busiest) return null;
  const { a, b } = busiest;
  state.competitionPlan = { a, b, opensOn: state.lastDay + C.leadWeeks * CONFIG.time.daysPerWeek };
  return { kind: 'announced', a, b };
}

export function rivalNotice(state) {
  const plan = state.competitionPlan;
  if (state.over || !plan) return null;
  const weeks = Math.ceil((plan.opensOn - state.lastDay) / CONFIG.time.daysPerWeek);
  return { a: plan.a, b: plan.b, weeks };
}

export function rivalOnRoute(state, a, b) {
  const rival = state.competition;
  return Boolean(rival && ((rival.a === a && rival.b === b) || (rival.a === b && rival.b === a)));
}

export function rivalPrice(a, b) {
  return fare(distanceKm(a, b), C.price, C.profile);
}

/** The rival attracts more direct bookings when its ticket is cheaper, up to its seat supply. */
export function divertedDemand(state, a, b, price, demand) {
  if (!rivalOnRoute(state, a, b)) return 0;
  const distance = distanceKm(a, b);
  const player = fare(distance, price, state.profile);
  const saving = Math.max(0, 1 - rivalPrice(a, b) / player);
  const share = Math.min(C.maxShare, C.baseShare + saving * C.priceWeight);
  return Math.min(demand * share, modelSeatsPerWeek(distance, CONFIG.planes[C.model]) / 2);
}
