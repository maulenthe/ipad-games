import { CONFIG } from '../config.js';
import { fare } from './flights.js';
import { modelSeatsPerWeek } from './fleet.js';
import { distanceKm } from './geo.js';

const C = CONFIG.competition;

/**
 * Once per day of the player. An active rival counts the days the player is not dearer and gives up after
 * `beatDays`. Without a rival: pick one established market and give the player time to adjust.
 */
export function updateCompetition(state, weekNo) {
  if (state.over || !C.modes.includes(state.mode)) return null;
  const rival = state.competition;
  if (rival) {
    rival.cheapDays = notDearer(state, rival.a, rival.b) ? (rival.cheapDays ?? 0) + 1 : 0;
    if (rival.cheapDays < C.beatDays) return null;
    state.competition = null;
    state.rivalBackOn = weekNo + C.returnDays;
    return { kind: 'gaveUp', a: rival.a, b: rival.b };
  }
  if (state.competitionPlan) {
    const { a, b, opensOn } = state.competitionPlan;
    if (state.lastDay < opensOn) return null;
    state.competition = { a, b, since: opensOn, cheapDays: 0 };
    state.competitionPlan = null;
    return { kind: 'started', a, b };
  }
  if (weekNo < C.firstWeek - C.leadWeeks || weekNo < (state.rivalBackOn ?? 0)) return null;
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

/** Percent by which the player's ticket is dearer than the rival's (0 when it is not dearer). */
export function dearerPercent(state, a, b, price) {
  return Math.max(0, Math.round((fare(distanceKm(a, b), price, state.profile) / rivalPrice(a, b) - 1) * 100));
}

/** The player flies the pair with at least one aircraft and is not dearer than the rival. */
function notDearer(state, a, b) {
  const route = state.routes.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  return Boolean(route && state.planes.some(plane => plane.route === route.id) && dearerPercent(state, a, b, route.price) === 0);
}

/** Days the player still has to stay not dearer until the rival gives up. */
export function rivalDaysLeft(state) {
  return state.competition ? C.beatDays - (state.competition.cheapDays ?? 0) : null;
}

/** For every percent the player is dearer, 1 % of the direct bookings go to the rival – up to its seats. */
export function divertedDemand(state, a, b, price, demand) {
  if (!rivalOnRoute(state, a, b)) return 0;
  const share = Math.min(C.maxShare, dearerPercent(state, a, b, price) / 100 * C.priceWeight);
  return Math.min(demand * share, modelSeatsPerWeek(distanceKm(a, b), CONFIG.planes[C.model]) / 2);
}
