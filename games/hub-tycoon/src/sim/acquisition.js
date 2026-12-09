import { CONFIG } from '../config.js';
import { canServe, planeCosts, resaleAtAge } from './fleet.js';
import { fleetForecast } from './route-forecast.js';

// A single quote drives both the comparison and its recommendation.
export function acquisitionQuote(state, type, route = null) {
  // Bought for the hangar: estimate on the route where the plane helps most (QA 05.12.: „lohnt sich das?“).
  const target = route ?? bestRouteFor(state, type);
  const { purchase, signing, maintenance, leaseWeek } = planeCosts(state, type, route);
  const weeks = CONFIG.fleet.lease.comparisonWeeks;
  const choices = [false, true].map(leased => {
    const today = leased ? signing : purchase;
    const weekly = maintenance + (leased ? leaseWeek : 0);
    const plan = target ? fleetForecast(state, target, type, { leased }) : null;
    const gain = plan ? plan.after.profit - plan.before.profit : null;
    return { leased, today, weekly, gain, affordable: state.cash >= today };
  });
  const [buy, lease] = choices;
  const buyLong = buy.today + buy.weekly * weeks - resaleAtAge(type, weeks);
  const leaseLong = lease.today + lease.weekly * weeks;
  const recommendLease = !buy.affordable || (lease.affordable && leaseLong < buyLong);
  return { choices, recommendLease, weeks, route: target };
}

function bestRouteFor(state, type) {
  const model = CONFIG.planes[type];
  let best = null;
  let bestGain = -Infinity;
  for (const route of state.routes) {
    if (!canServe(route, model)) continue;
    const { before, after } = fleetForecast(state, route, type);
    if (after.profit - before.profit > bestGain) { best = route; bestGain = after.profit - before.profit; }
  }
  return best;
}
