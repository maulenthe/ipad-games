import { CONFIG } from '../config.js';
import { planeResale, weeklyLeaseFee } from './fleet.js';

export function companyValueBreakdown(state) {
  let fleet = 0;
  let airports = 0;
  for (const plane of state.planes) {
    fleet += planeResale(state, plane);
  }
  for (const airport of Object.values(state.airports)) {
    for (const [kind, { price, asset }] of Object.entries(CONFIG.airports.upgrades)) {
      if (asset === false) continue;
      const level = airport.upgrades[kind] ?? 0;
      airports += price * level * (level + 1) / 2;
    }
  }
  return { cash: state.cash, fleet, airports, loan: state.loanBalance,
    total: state.cash + fleet + airports - state.loanBalance };
}

export function initCompany(state, starTarget = null) {
  state.company = { history: [], best: null, starTarget };
  recordCompanyValue(state);
  return state;
}

export function recordCompanyValue(state) {
  const { company } = state;
  const { total } = companyValueBreakdown(state);
  const week = Math.round(state.day / CONFIG.time.daysPerWeek);
  const sample = { week, value: total };
  if (company.history.at(-1)?.week === week) company.history[company.history.length - 1] = sample;
  else company.history.push(sample);
  if (company.history.length > CONFIG.economy.valueHistoryWeeks) company.history.shift();
  company.best = Math.max(total, company.best ?? total);
}

export function usesFreePlayOverhead(state) {
  return state.mode === 'free' && state.quietStart;
}

export function weeklyOverhead(state) {
  const E = CONFIG.economy;
  if (usesFreePlayOverhead(state)) {
    return E.overheadBase + Math.max(0, state.planes.length - E.freeIncludedPlanes) * E.overheadPerPlane;
  }
  return state.profile === 'classic' ? E.overheadPerWeek : E.overheadBase + state.planes.length * E.overheadPerPlane;
}

export function loanPayment(balance) {
  if (!balance) return { principal: 0, interest: 0 };
  const loan = CONFIG.economy.loan;
  return {
    principal: Math.min(balance, Math.ceil(loan.amount / loan.termWeeks)),
    interest: Math.round(balance * loan.interestPerWeek),
  };
}

export function weeklyLeasing(state) {
  return state.planes.reduce((sum, plane) => sum + (plane.leased ? weeklyLeaseFee(plane.type) : 0), 0);
}

export function routeProfit({ revenue, fuel, fixed }) {
  return revenue - fuel - fixed;
}

/** Compare recorded weekly results, on the same basis as the route's weekly statement. */
export function weakestRoute(routes) {
  let weakest = null;
  for (const { id, a, b, lastWeek } of routes) {
    if (!lastWeek) continue;
    const loss = -routeProfit(lastWeek);
    if (loss > (weakest?.loss ?? 0)) weakest = { kind: 'route', id, a, b, loss };
  }
  return weakest;
}

export function bankruptcyCause(state) {
  const week = state.lastWeek;
  // Old ledgers contain per-route results but no individual hangar costs.
  const directLoss = week && (Object.hasOwn(week, 'lossSource') ? week.lossSource : weakestRoute(state.routes));
  if (directLoss) return directLoss;
  const { principal, interest } = loanPayment(state.loanBalance);
  const regularCosts = [
    { kind: 'overhead', loss: weeklyOverhead(state) },
    { kind: 'loan', loss: principal + interest },
    { kind: 'hubs', loss: state.hubs.length * CONFIG.network.hubFeePerWeek },
  ];
  const largest = regularCosts.reduce((max, entry) => entry.loss > max.loss ? entry : max);
  return largest.loss > 0 ? largest : null;
}

export function bankruptcyForecast(state) {
  if (state.over) return null;
  const grace = CONFIG.economy.bankruptWeeks;
  if (state.cash < 0) return Math.max(1, grace - state.negativeWeeks);
  if (!state.lastWeek) return null;
  const { profit, loanInterest = 0, leasing = 0 } = state.lastWeek;
  const payment = loanPayment(state.loanBalance);
  const overhead = weeklyOverhead(state);
  const pastOverhead = state.lastWeek.overhead ?? overhead;
  // Substitute current finance and administration costs into the last operating result.
  const currentCosts = payment.principal + payment.interest + weeklyLeasing(state) + overhead;
  const loss = currentCosts - (profit + loanInterest + leasing + pastOverhead);
  return loss > 0 ? Math.floor(state.cash / loss) + grace : null;
}

export function bankruptcyWarning(state) {
  const forecast = bankruptcyForecast(state);
  if (forecast === null || state.cash < 0) return forecast;
  if (forecast > CONFIG.economy.bankruptcyWarningWeeks) return null;
  const { daysPerWeek } = CONFIG.time;
  const forecastDay = (Math.floor(state.lastDay / daysPerWeek) + forecast) * daysPerWeek;
  if (Number.isFinite(state.scenarioEndDay) && forecastDay > state.scenarioEndDay) return null;
  return forecast;
}
