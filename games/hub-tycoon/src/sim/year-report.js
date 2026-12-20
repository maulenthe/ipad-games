import { CONFIG } from '../config.js';
import { companyValueBreakdown } from './finance.js';

const costFields = ['fuel', 'maintenance', 'leasing', 'slots', 'hubs', 'overhead', 'loanInterest'];

function newYearReport(previousWeek, value) {
  const number = Math.floor(previousWeek / CONFIG.time.weeksPerYear) + 1;
  return {
    number,
    firstWeek: previousWeek + 1,
    lastWeek: previousWeek,
    startValue: value,
    endValue: value,
    revenue: 0,
    bonus: 0, // milestone, city and wish rewards: part of the profit, not of the ticket revenue
    costs: 0,
    routes: {},
  };
}

export function initYearReport(state) {
  const previousWeek = Math.floor(state.day / CONFIG.time.daysPerWeek);
  state.year = newYearReport(previousWeek, companyValueBreakdown(state).total);
  state.lastYear = null;
  return state;
}

export function recordYearRoute(year, route, ledger) {
  const costs = ledger.fuel + ledger.fixed;
  if (!ledger.revenue && !costs) return;
  const routeYear = year.routes[route.id] ??= {
    id: route.id, a: route.a, b: route.b, colorIndex: route.colorIndex, revenue: 0, costs: 0,
  };
  routeYear.revenue += ledger.revenue;
  routeYear.costs += costs;
}

export function settleYearWeek(state, week, ledger) {
  const year = state.year;
  if (week < year.firstWeek || week <= year.lastWeek) return;
  year.lastWeek = week;
  year.revenue += ledger.revenue;
  year.bonus += ledger.bonus ?? 0;
  year.costs += costFields.reduce((sum, key) => sum + ledger[key], 0);
  year.endValue = state.company.history.at(-1).value;
  for (const route of state.routes) recordYearRoute(year, route, route.lastWeek);
  if (week % CONFIG.time.weeksPerYear === 0) {
    state.lastYear = year;
    state.year = newYearReport(week, year.endValue);
  }
}
