import { CONFIG } from '../config.js';
import { canServe, planeCosts, resaleAtAge } from './fleet.js';
import { fleetForecast } from './route-forecast.js';

// A single quote drives both the comparison and its recommendation (Gesellschafter 20.12.: „lohnt es sich?“).
// The numbers are the route's plan before and after (`fleetForecast` → `routeWeek`, the calculation of the route panel);
// tests/numbers.test.js holds that plan against the day ledger of the simulation.
// route = null: nothing to estimate yet. `best` and `worst` name the own routes where this model helps most and least.
// recommend: 'buy', 'lease' or null when no way is affordable with a gain and a cash above zero tomorrow.
export function acquisitionQuote(state, type, route = null) {
  const { purchase, signing, maintenance, leaseWeek } = planeCosts(state, type, route);
  const weeks = CONFIG.fleet.lease.comparisonWeeks;
  const flow = lastCashFlow(state);
  const choices = [false, true].map(leased => {
    const today = leased ? signing : purchase;
    const weekly = maintenance + (leased ? leaseWeek : 0);
    const plan = route ? fleetForecast(state, route, type, { leased }) : null;
    const gain = plan ? plan.after.profit - plan.before.profit : null;
    const cashAfter = state.cash - today;
    // Tomorrow repeats yesterday plus this plane (QA-Spaß 09.12.: „Gefahr oder nur Hinweis?“). null before the first day.
    const nextDay = flow === null ? null : flow + (gain ?? -weekly);
    const short = nextDay !== null && cashAfter + nextDay < 0;
    return { leased, today, weekly, gain, cashAfter, nextDay, short, affordable: state.cash >= today,
      // Profit of the route per day before → after, its load, and the days until the gain has earned today's price.
      before: plan?.before.profit ?? null, after: plan?.after.profit ?? null,
      loadBefore: plan?.before.load ?? null, loadAfter: plan?.after.load ?? null,
      payback: gain > 0 ? Math.ceil(today / gain) : null,
      // The honest forecast is a span (CEO 20.12.): from the day as it is today to the day with the best reputation.
      ...span(plan, today) };
  });
  const [buy, lease] = choices;
  const buyLong = buy.today + buy.weekly * weeks - resaleAtAge(type, weeks);
  const leaseLong = lease.today + lease.weekly * weeks;
  // Only a way with a gain that keeps the cash above zero tomorrow; with both, the cheaper one over the comparison.
  const options = choices.filter(c => c.affordable && (c.gain === null || c.gain > 0) && !c.short);
  const pick = options.length === 2 ? (leaseLong < buyLong ? lease : buy) : options[0];
  const recommend = pick ? (pick.leased ? 'lease' : 'buy') : null;
  const ranking = route ? [] : routeGains(state, type);
  return { choices, recommend, weeks, route, ranking, best: ranking[0] ?? null, worst: ranking.length > 1 ? ranking.at(-1) : null };
}

/** Upper end of the forecast. It equals the lower end when the reputation is at its best and no terminal is full. */
function span(plan, today) {
  if (!plan) return { afterBest: null, gainBest: null, paybackBest: null, fullTerminals: [] };
  const afterBest = Math.max(plan.after.profit, plan.best.profit);
  const gainBest = afterBest - plan.before.profit;
  return { afterBest, gainBest, paybackBest: gainBest > 0 ? Math.ceil(today / gainBest) : null, fullTerminals: plan.after.fullTerminals };
}

/** Cash change of the last day after all costs and the loan payment; null before the first day. */
function lastCashFlow({ lastWeek: w }) {
  return w ? w.profit - (w.loanPrincipal ?? 0) : null;
}

/** Every own route this model can fly with the gain of one bought aircraft per day, the best first. */
export function routeGains(state, type) {
  const model = CONFIG.planes[type];
  return state.routes.filter(route => canServe(route, model)).map(route => {
    const { before, after } = fleetForecast(state, route, type);
    return { route, gain: after.profit - before.profit, before: before.profit, after: after.profit };
  }).sort((a, b) => b.gain - a.gain || a.route.id - b.route.id);
}
