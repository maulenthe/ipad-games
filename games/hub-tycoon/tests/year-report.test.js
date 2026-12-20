import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { createProgress, recordMilestones } from '../src/sim/progress.js';
import { weekSettlement } from './funded.js';
import { act } from './helpers.js';

function open(state, a, b) {
  const { routeId } = act(state, { type: 'openRoute', a, b });
  return state.routes.find(route => route.id === routeId);
}

function settle(state, week) {
  state.day = week * CONFIG.time.daysPerWeek;
  weekSettlement(state);
}

test('month includes milestone bonuses in the sum of daily operating profits', () => {
  const state = createState(2);
  state.week.bonus = 10_000;
  state.cash += state.week.bonus;
  settle(state, 1);
  assert.equal(state.year.bonus, 10_000);
  assert.equal(state.year.revenue + state.year.bonus - state.year.costs, state.lastWeek.profit);
  assert.equal(state.year.bonusComplete, true);
});

test('v31 reports mark old bonus totals as incomplete and keep later bonuses', () => {
  const state = createState(2);
  state.saveVersion = 31;
  delete state.year.bonus;
  delete state.year.bonusComplete;
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.year.bonusComplete, false);
  loaded.week.bonus = 1500;
  settle(loaded, 1);
  assert.equal(loaded.year.bonus, 1500);
  assert.equal(loaded.year.bonusComplete, false);
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});

test('a real milestone remains in the closed month and matches daily profit', () => {
  const state = createState(2);
  state.progress = createProgress();
  state.stats.delivered = CONFIG.milestones[0].passengers;
  const reached = recordMilestones(state);
  assert.ok(reached.length > 0);
  let dailyProfit = 0;
  for (let week = 1; week <= CONFIG.time.weeksPerYear; week++) {
    settle(state, week);
    dailyProfit += state.lastWeek.profit;
  }
  assert.equal(state.lastYear.bonus, reached.reduce((sum, step) => sum + step.reward, 0));
  assert.equal(state.lastYear.revenue + state.lastYear.bonus - state.lastYear.costs, dailyProfit);
  assert.equal(state.year.bonus, 0);
  assert.equal(state.year.bonusComplete, true);
});

test('year-to-date totals include the registered costs and company value', () => {
  const state = createState(2);
  const route = open(state, 'LON', 'PAR');
  const initialValue = state.year.startValue;
  for (const [week, revenue] of [[1, 18_000], [2, 20_000]]) {
    state.week.revenue = route.week.revenue = revenue;
    state.week.fuel = route.week.fuel = 3000;
    state.cash += revenue - state.week.fuel;
    settle(state, week);
  }
  const { year } = state;
  assert.equal(year.revenue, 38_000);
  assert.equal(year.costs, 6000 + 2 * (CONFIG.economy.overheadPerWeek + CONFIG.economy.slotFeePerWeek));
  assert.equal(year.routes[route.id].revenue, 38_000);
  assert.equal(year.routes[route.id].costs, 6000 + 2 * CONFIG.economy.slotFeePerWeek);
  assert.equal(year.startValue, initialValue);
  assert.equal(year.endValue, companyValueBreakdown(state).total);
  assert.equal(year.lastWeek, 2);
});

test('a closed route retains this week’s actual revenue and expenses in its year', () => {
  const state = createState(2);
  const route = open(state, 'LON', 'PAR');
  route.week.revenue = state.week.revenue = 10_000;
  route.week.fuel = state.week.fuel = 4000;
  act(state, { type: 'closeRoute', routeId: route.id });
  settle(state, 1);
  assert.equal(state.year.routes[route.id].revenue, 10_000);
  assert.equal(state.year.routes[route.id].costs, 4000);
  assert.equal(state.year.revenue, 10_000);
});

test('the end-of-year week belongs to the closing report and the next year starts from its value', () => {
  const state = createState(2);
  const lastWeek = CONFIG.time.weeksPerYear;
  state.day = (lastWeek - 1) * CONFIG.time.daysPerWeek;
  state.year.lastWeek = lastWeek - 1;
  state.year.revenue = 7000;
  state.week.revenue = 6000;
  settle(state, lastWeek);
  const closed = structuredClone(state.lastYear);
  assert.equal(closed.number, 1);
  assert.equal(closed.revenue, 13_000);
  assert.equal(closed.lastWeek, lastWeek);
  assert.equal(state.year.number, 2);
  assert.equal(state.year.firstWeek, lastWeek + 1);
  assert.equal(state.year.startValue, closed.endValue);
  settle(state, lastWeek + 1);
  assert.deepEqual(state.lastYear, closed);
  assert.equal(state.year.revenue, 0);
  assert.equal(state.year.lastWeek, lastWeek + 1);
});

test('v19 starts a partial year while preserving the last monthly report and current finances', () => {
  const state = createState(2);
  const route = open(state, 'LON', 'PAR');
  settle(state, CONFIG.report.weeksPerMonth);
  state.saveVersion = 19;
  delete state.year;
  delete state.lastYear;
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.year.firstWeek, CONFIG.report.weeksPerMonth + 1);
  assert.equal(loaded.year.revenue, 0);
  assert.equal(loaded.lastYear, null);
  assert.deepEqual(loaded.lastMonth, state.lastMonth);
  assert.deepEqual(loaded.routes[0], route);
  assert.equal(loaded.cash, state.cash);
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});
