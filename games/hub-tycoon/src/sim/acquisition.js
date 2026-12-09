import { CONFIG } from '../config.js';
import { canServe, planeCosts, resaleAtAge } from './fleet.js';
import { fleetForecast } from './route-forecast.js';

// A single quote drives both the comparison and its recommendation.
// recommend: 'buy', 'lease' or null when no way is affordable with a gain and a cash above zero tomorrow.
export function acquisitionQuote(state, type, route = null) {
  // Bought for the hangar: estimate on the route where the plane helps most (QA 05.12.: „lohnt sich das?“).
  const target = route ?? bestRouteFor(state, type);
  const { purchase, signing, maintenance, leaseWeek } = planeCosts(state, type, route);
  const weeks = CONFIG.fleet.lease.comparisonWeeks;
  const flow = lastCashFlow(state);
  const choices = [false, true].map(leased => {
    const today = leased ? signing : purchase;
    const weekly = maintenance + (leased ? leaseWeek : 0);
    const plan = target ? fleetForecast(state, target, type, { leased }) : null;
    const gain = plan ? plan.after.profit - plan.before.profit : null;
    const cashAfter = state.cash - today;
    // Tomorrow repeats yesterday plus this plane (QA-Spaß 09.12.: „Gefahr oder nur Hinweis?“). null before the first day.
    const nextDay = flow === null ? null : flow + (gain ?? -weekly);
    const short = nextDay !== null && cashAfter + nextDay < 0;
    return { leased, today, weekly, gain, cashAfter, nextDay, short, affordable: state.cash >= today };
  });
  const [buy, lease] = choices;
  const buyLong = buy.today + buy.weekly * weeks - resaleAtAge(type, weeks);
  const leaseLong = lease.today + lease.weekly * weeks;
  // Only a way with a gain that keeps the cash above zero tomorrow; with both, the cheaper one over the comparison.
  const options = choices.filter(c => c.affordable && (c.gain === null || c.gain > 0) && !c.short);
  const pick = options.length === 2 ? (leaseLong < buyLong ? lease : buy) : options[0];
  const recommend = pick ? (pick.leased ? 'lease' : 'buy') : null;
  return { choices, recommend, weeks, route: target };
}

/** Cash change of the last day after all costs and the loan payment; null before the first day. */
function lastCashFlow({ lastWeek: w }) {
  return w ? w.profit - (w.loanPrincipal ?? 0) : null;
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
