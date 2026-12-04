import { CONFIG } from '../config.js';
import { planeCosts, resaleAtAge } from './fleet.js';
import { fleetForecast } from './route-forecast.js';

// A single quote drives both the comparison and its recommendation.
export function acquisitionQuote(state, type, route = null) {
  const { purchase, signing, maintenance, leaseWeek } = planeCosts(state, type, route);
  const weeks = CONFIG.fleet.lease.comparisonWeeks;
  const choices = [false, true].map(leased => {
    const today = leased ? signing : purchase;
    const weekly = maintenance + (leased ? leaseWeek : 0);
    const plan = route ? fleetForecast(state, route, type, { leased }) : null;
    const gain = plan ? plan.after.profit - plan.before.profit : null;
    return { leased, today, weekly, gain, affordable: state.cash >= today };
  });
  const [buy, lease] = choices;
  const buyLong = buy.today + buy.weekly * weeks - resaleAtAge(type, weeks);
  const leaseLong = lease.today + lease.weekly * weeks;
  const recommendLease = !buy.affordable || (lease.affordable && leaseLong < buyLong);
  return { choices, recommendLease, weeks };
}
