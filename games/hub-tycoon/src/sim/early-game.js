import { CONFIG } from '../config.js';
import { scenarioOpeningMinute, scenarioOpeningSeconds } from './scenarios.js';

const E = CONFIG.earlyGame;

/** The quieter opening fades out once the first expansion city appears. */
export function openingActive(state) {
  return state.quietStart && state.lastDay < E.firstUnlockDay;
}

export function clockFactor(state) {
  return openingActive(state) ? E.speedFactor : 1;
}

export function demandFactor(state) {
  if (scenarioOpeningMinute(state) !== null) {
    const start = CONFIG.scenarioOpening.startDemand;
    return start + (1 - start) * state.day * state.secondsPerDay / scenarioOpeningSeconds;
  }
  if (!openingActive(state)) return 1;
  return E.demandFactor + (1 - E.demandFactor) * (state.day / E.firstUnlockDay);
}

export function openingGoal(state) {
  if (!openingActive(state) || state.over) return null;
  if (!state.routes.length) return 'route';
  if (!state.planes.some(plane => plane.route !== null)) return 'assign';
  if (!state.lastWeek) return 'week';
  if (state.planes.length < 2) {
    const profitable = state.routes.some(({ lastWeek }) => lastWeek && lastWeek.revenue > lastWeek.fuel + lastWeek.fixed);
    return profitable ? 'secondPlane' : 'checkRoute';
  }
  return null;
}
