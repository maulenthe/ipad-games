import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { bankruptcyCause, bankruptcyForecast, bankruptcyWarning, loanPayment, routeProfit, weeklyOverhead } from '../src/sim/finance.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createNewGame, monthSettlement, routeAdd, weekSettlement } from '../src/sim/state.js';
import { planeCosts } from '../src/sim/fleet.js';
import { act, runDays } from './helpers.js';

test('a loan pays out once and weekly interest reduces profit, while principal only reduces cash', () => {
  const state = createNewGame('free', 42, 'lowCost');
  const { amount, termWeeks } = CONFIG.economy.loan;
  const startingCash = state.cash;
  assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
  assert.equal(state.cash, startingCash + amount);
  assert.equal(state.loanBalance, amount);
  assert.equal(applyAction(state, { type: 'takeLoan' }).ok, false);
  const payment = loanPayment(amount);
  const first = state.cash;
  state.day = CONFIG.time.daysPerWeek;
  weekSettlement(state);
  assert.equal(state.loanBalance, amount - payment.principal);
  assert.equal(state.lastWeek.loanInterest, payment.interest);
  assert.equal(state.lastWeek.loanPrincipal, payment.principal);
  assert.equal(state.cash - first, state.lastWeek.profit - payment.principal);
  monthSettlement(state);
  assert.equal(state.lastMonth.totals.loanInterest, payment.interest);
  assert.equal(state.lastMonth.totals.profit, state.lastWeek.profit);

  for (let week = 2; week <= termWeeks; week++) {
    state.day = week * CONFIG.time.daysPerWeek;
    state.week.delivered = 1;
    weekSettlement(state);
  }
  assert.equal(state.loanBalance, 0);
  assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
});

test('the estimate counts the first negative close and the insolvency grace period', () => {
  const state = createNewGame('free', 42, 'premium');
  assert.equal(bankruptcyForecast(state), null);
  state.lastWeek = { profit: -10_000, loanInterest: 0 };
  state.cash = 30_000;
  assert.equal(bankruptcyForecast(state), CONFIG.economy.bankruptWeeks + 3);
  assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
  const payment = loanPayment(state.loanBalance);
  const loss = 10_000 + payment.principal + payment.interest;
  assert.equal(bankruptcyForecast(state), Math.floor(state.cash / loss) + CONFIG.economy.bankruptWeeks);
  state.cash = -1;
  state.negativeWeeks = 1;
  assert.equal(bankruptcyForecast(state), 1);
  state.over = { reason: 'bankrupt', day: 7 };
  assert.equal(bankruptcyForecast(state), null);
});

test('only a close within the warning horizon and before the scenario ends turns a forecast into a warning', () => {
  const state = createNewGame('network', 42);
  const { daysPerWeek } = CONFIG.time;
  const horizon = CONFIG.economy.bankruptcyWarningWeeks;
  state.lastDay = daysPerWeek + 3;
  state.lastWeek = { profit: -10_000 };
  state.cash = (horizon + 1 - CONFIG.economy.bankruptWeeks) * 10_000;
  assert.equal(bankruptcyForecast(state), horizon + 1);
  assert.equal(bankruptcyWarning(state), null);
  state.cash -= 10_000;
  const closingDay = (horizon + 1) * daysPerWeek;
  state.scenarioEndDay = closingDay - 1;
  assert.equal(bankruptcyWarning(state), null);
  state.scenarioEndDay = closingDay;
  assert.equal(bankruptcyWarning(state), horizon);
  state.cash = -1;
  state.scenarioEndDay = state.lastDay + 1;
  assert.equal(bankruptcyWarning(state), CONFIG.economy.bankruptWeeks);
});

test('a negative closing balance updates the warning without emitting a second notice', () => {
  const state = createNewGame('free', 42);
  state.cash = -1;
  state.day = state.lastDay = CONFIG.time.daysPerWeek;
  weekSettlement(state);
  assert.equal(bankruptcyWarning(state), 1);
  assert.equal(state.over, null);
  assert.ok(state.events.every(({ text }) => !/pleite/i.test(text)));
  state.day = state.lastDay = 2 * CONFIG.time.daysPerWeek;
  weekSettlement(state);
  assert.equal(state.over?.reason, 'bankrupt');
  assert.equal(bankruptcyWarning(state), null);
});

test('taking two Atlantic leases at once triggers the warning before the airline goes bankrupt', () => {
  for (const profile of ['lowCost', 'premium']) {
    const state = createNewGame('transatlantic', 17, profile);
    const [a, b] = state.unlocked;
    const { routeId } = act(state, { type: 'openRoute', a, b });
    for (let i = 0; i < 2; i++) act(state, { type: 'addPlane', routeId, planeType: 'widebody', leased: true });
    let warned = false;
    while (!state.over && state.lastDay < state.scenarioEndDay) {
      runDays(state, 1);
      warned ||= bankruptcyWarning(state) !== null;
    }
    assert.ok(warned, profile);
    assert.equal(state.over?.reason, 'bankrupt', profile);
  }
});

test('free play includes the first two aircraft and old accounts have no loan', () => {
  const state = createNewGame('free', 42, 'premium');
  const E = CONFIG.economy;
  assert.equal(weeklyOverhead(state), E.overheadBase);
  assert.ok(applyAction(state, { type: 'buyPlane', model: 'turboprop' }).ok);
  assert.equal(weeklyOverhead(state), E.overheadBase);
  assert.ok(applyAction(state, { type: 'buyPlane', model: 'turboprop' }).ok);
  assert.equal(weeklyOverhead(state), E.overheadBase + E.overheadPerPlane);
  const old = JSON.parse(serialize(state));
  old.saveVersion = 12;
  old.quietStart = false;
  delete old.loanBalance;
  delete old.week.loanInterest;
  delete old.month.loanPrincipal;
  const migrated = deserialize(JSON.stringify(old));
  assert.equal(weeklyOverhead(migrated), E.overheadPerWeek);
  assert.equal(migrated.loanBalance, 0);
  assert.equal(migrated.week.loanInterest, 0);
  assert.equal(migrated.month.loanPrincipal, 0);
});


test('the insolvency estimate uses current administration costs and preserves the previous result', () => {
  const state = createNewGame('free', 7);
  state.lastWeek = { profit: -12_000, overhead: 20_000 };
  state.cash = 20_000;
  assert.equal(bankruptcyForecast(state), null);
  assert.equal(state.lastWeek.profit, -12_000);
  assert.equal(state.lastWeek.overhead, 20_000);
});


test('the bankruptcy warning names the largest weekly route loss using the accounting result', () => {
  const state = createNewGame('free', 42);
  act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'openRoute', a: 'BER', b: 'LON' });
  const [weak, other] = state.routes;
  routeAdd(weak, 'fuel', 24_000);
  routeAdd(other, 'revenue', 40_000);
  state.day = CONFIG.time.daysPerWeek;
  weekSettlement(state);
  monthSettlement(state);
  state.cash = 5_000;
  assert.ok(bankruptcyForecast(state) <= CONFIG.economy.bankruptcyWarningWeeks);
  const worst = state.lastMonth.routes.reduce((a, b) => a.profit < b.profit ? a : b);
  assert.equal(worst.id, weak.id);
  assert.deepEqual(bankruptcyCause(state), { kind: 'route', id: worst.id, a: weak.a, b: weak.b, loss: -worst.profit });
  assert.equal(-bankruptcyCause(state).loss, routeProfit(weak.lastWeek));

  state.saveVersion = 22;
  delete state.competitionPlan;
  delete state.lastWeek.lossSource;
  const migrated = deserialize(serialize(state));
  assert.deepEqual(migrated.lastMonth, state.lastMonth);
  assert.deepEqual(bankruptcyCause(migrated), bankruptcyCause(state));
});

test('an idle lease can be the largest loss and the warning keeps the closed week snapshot', () => {
  const state = createNewGame('free', 42);
  const { routeId } = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  act(state, { type: 'addPlane', routeId, planeId: state.planes[0].id });
  act(state, { type: 'buyPlane', planeType: 'turboprop', leased: true });
  const leased = state.planes.at(-1);
  assert.equal(leased.leased, true);
  assert.equal(leased.route, null);
  const { maintenance, leaseWeek } = planeCosts(state, leased.type, null);
  routeAdd(state.routes[0], 'revenue', 100_000);
  state.day = CONFIG.time.daysPerWeek;
  weekSettlement(state);
  const expected = { kind: 'hangar', id: leased.id, type: leased.type, loss: maintenance + leaseWeek };
  assert.deepEqual(bankruptcyCause(state), expected);
  act(state, { type: 'sellPlane', planeId: leased.id });
  assert.deepEqual(bankruptcyCause(deserialize(serialize(state))), expected);
});

test('a loss from administration alone is distinguishable from losing routes', () => {
  const state = createNewGame('free', 42);
  state.lastWeek = { profit: -2_000, lossSource: null };
  assert.deepEqual(bankruptcyCause(state), { kind: 'overhead', loss: weeklyOverhead(state) });
});
