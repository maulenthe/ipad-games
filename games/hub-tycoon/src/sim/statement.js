// The numbers of every report, calculated once here. The panels only show them (Gesellschafter 20.12.: „Zahlen falsch“).
// Rule: every total is the sum of the lines above it, in whole euros.
import { CONFIG } from '../config.js';
import { planeCosts } from './fleet.js';
import { companyValueBreakdown, loanPayment } from './finance.js';
import { serviceQuote } from './state.js';

/** Change of the account that a ledger (day or report period) explains: profit, loan, purchases and sales. */
export function cashChange(ledger) {
  return ledger.profit - (ledger.loanPrincipal ?? 0) - (ledger.invest ?? 0) + (ledger.sales ?? 0) + (ledger.loan ?? 0);
}

/**
 * The report of the last seven days. `lines` add up to `profit`, `cashLines` lead from `cashStart` to `cashEnd`.
 * `routes` are sorted by profit; `network` holds the costs that belong to no route.
 */
export function monthStatement(lastMonth) {
  const t = lastMonth.totals;
  const routes = [...lastMonth.routes].sort((a, b) => b.profit - a.profit || a.id - b.id);
  const sum = key => routes.reduce((total, route) => total + route[key], 0);
  const routesProfit = sum('profit');
  // Aircraft in the hangar: fixed costs of the fleet and the routes that no route carried.
  const hangar = t.maintenance + (t.leasing ?? 0) + t.slots - sum('fixed');
  const network = [['hangar', hangar], ['overhead', t.overhead], ['hubs', t.hubs ?? 0], ['interest', t.loanInterest ?? 0]]
    .filter(([, amount]) => amount !== 0);
  const bonus = t.bonus ?? 0;
  const fixedParts = [['planes', t.maintenance + (t.leasing ?? 0)], ['routes', t.slots], ['hubs', t.hubs ?? 0],
    ['overhead', t.overhead], ['interest', t.loanInterest ?? 0]].filter(([, amount]) => amount !== 0);
  const fixed = fixedParts.reduce((total, [, amount]) => total + amount, 0);
  const change = cashChange(t);
  const cashEnd = lastMonth.cashEnd ?? null; // null: a report saved before v0.74
  const cashLines = [['profit', t.profit], ['invest', -(t.invest ?? 0)], ['sales', t.sales ?? 0], ['loan', t.loan ?? 0],
    ['principal', -(t.loanPrincipal ?? 0)]].filter(([key, amount]) => key === 'profit' || amount !== 0);
  return {
    no: lastMonth.no, delivered: t.delivered, transfers: t.transfers ?? 0,
    revenue: t.revenue, flightCosts: t.fuel, fixed, fixedParts, bonus, profit: t.profit,
    routes, routesProfit, network, networkCosts: network.reduce((total, [, amount]) => total + amount, 0),
    cashStart: cashEnd === null ? null : cashEnd - change, cashEnd, cashLines,
  };
}

/** The 28-day report. revenue + bonus − costs = profit; the routes are sorted by profit. */
export function yearStatement(year) {
  const bonus = year.bonus ?? 0;
  const routes = Object.values(year.routes).map(route => ({ ...route, profit: route.revenue - route.costs }))
    .sort((a, b) => b.profit - a.profit || a.id - b.id);
  const first = (year.number - 1) * CONFIG.time.weeksPerYear;
  return {
    number: year.number, empty: year.lastWeek < year.firstWeek,
    firstDay: year.firstWeek - first, lastDay: year.lastWeek - first,
    revenue: year.revenue, bonus, costs: year.costs, profit: year.revenue + bonus - year.costs,
    startValue: year.startValue, endValue: year.endValue, growth: year.endValue - year.startValue,
    best: routes[0] ?? null, worst: routes.length > 1 ? routes.at(-1) : null,
  };
}

/** What an aircraft in the hangar costs per day of the player: its lease rate. An own aircraft costs nothing there. */
export function hangarCost(state, plane) {
  return plane.leased ? planeCosts(state, plane.type).leaseWeek : 0;
}

/** The finance panel: three numbers on top and the loan as it would be taken or as it runs. */
export function financeStatement(state) {
  const { amount, termWeeks } = CONFIG.economy.loan;
  const balance = state.loanBalance;
  const { principal, interest } = loanPayment(balance || amount);
  return {
    cash: state.cash, profit: state.lastWeek?.profit ?? null, value: companyValueBreakdown(state).total,
    loan: { running: balance > 0, balance: balance || amount, perDay: principal + interest, principal, interest,
      daysLeft: balance > 0 ? Math.ceil(balance / principal) : termWeeks },
  };
}

/** The reputation panel: reputation, service quote in percent (null before the first passengers), travellers lost today. */
export function reputationStatement(state) {
  const quote = serviceQuote(state);
  return {
    reputation: Math.round(state.reputation), max: CONFIG.reputation.max,
    quote: quote === null ? null : Math.round(quote * 100),
    lost: (state.week.gaveUp ?? 0) + (state.week.rejected ?? 0),
    full: state.unlocked.filter(id => state.airports[id].full),
  };
}

/** The end of a chapter: every star with what is still missing for it. A lost game (`loss`) earns no star. */
export function resultStatement(progress, loss = false) {
  const { delivered, targets, value = null, valueTarget = null } = progress;
  const stars = loss ? 0 : progress.stars;
  const all = targets.map((target, index) => ({
      target, earned: index < stars,
      missing: Math.max(0, target - delivered),
      valueMissing: valueTarget !== null && index === targets.length - 1 ? Math.max(0, valueTarget - value) : 0,
  }));
  // `next`: the first star that is still missing, with its number (1–3); null with all stars.
  const nextIndex = all.findIndex(target => !target.earned);
  return { name: progress.name, delivered, stars, value, valueTarget, targets: all,
    next: nextIndex < 0 ? null : { star: nextIndex + 1, ...all[nextIndex] } };
}
