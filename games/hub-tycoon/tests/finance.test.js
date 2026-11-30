import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { bankruptcyForecast, loanPayment, weeklyOverhead } from '../src/sim/finance.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createNewGame, monthSettlement, weekSettlement } from '../src/sim/state.js';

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
