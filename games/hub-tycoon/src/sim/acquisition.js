import { CONFIG } from '../config.js';
import { canServe, planeCosts, resaleAtAge } from './fleet.js';
import { fleetForecast } from './route-forecast.js';

// A single quote drives both the comparison and its recommendation.
// recommend: 'buy', 'lease' or null when neither way is affordable with a gain (QA 09.12.: no blue button for a loss).
export function acquisitionQuote(state, type, route = null) {
  // Bought for the hangar: estimate on the route where the plane helps most (QA 05.12.: „lohnt sich das?“).
  const target = route ?? bestRouteFor(state, type);
  const { purchase, signing, maintenance, leaseWeek } = planeCosts(state, type, route);
  const weeks = CONFIG.fleet.lease.comparisonWeeks;
  const fixedPerDay = lastFixedCosts(state);
  const choices = [false, true].map(leased => {
    const today = leased ? signing : purchase;
    const weekly = maintenance + (leased ? leaseWeek : 0);
    const plan = target ? fleetForecast(state, target, type, { leased }) : null;
    const gain = plan ? plan.after.profit - plan.before.profit : null;
    const cashAfter = state.cash - today;
    // Below one day of fixed costs (yesterday's bill plus this plane), a weak day pushes the cash below zero.
    const tight = fixedPerDay !== null && cashAfter < fixedPerDay + weekly;
    return { leased, today, weekly, gain, cashAfter, tight, affordable: state.cash >= today };
  });
  const [buy, lease] = choices;
  const buyLong = buy.today + buy.weekly * weeks - resaleAtAge(type, weeks);
  const leaseLong = lease.today + lease.weekly * weeks;
  // Prefer a way with a gain that keeps one day of fixed costs in the cash, then any way with a gain.
  const pays = ({ affordable, gain }) => affordable && (gain === null || gain > 0);
  const safe = choices.filter(c => pays(c) && !c.tight);
  const options = safe.length ? safe : choices.filter(pays);
  const pick = options.length === 2 ? (leaseLong < buyLong ? lease : buy) : options[0];
  const recommend = pick ? (pick.leased ? 'lease' : 'buy') : null;
  return { choices, recommend, weeks, route: target, fixedPerDay };
}

/** Fixed costs of the last day of the player (planes, routes, hubs, administration, loan); null before the first. */
function lastFixedCosts({ lastWeek: w }) {
  if (!w) return null;
  return w.maintenance + w.leasing + w.slots + w.hubs + w.overhead + (w.loanInterest ?? 0) + (w.loanPrincipal ?? 0);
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
