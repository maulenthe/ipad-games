import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { companyValueBreakdown, recordCompanyValue } from '../src/sim/finance.js';
import { planeCosts } from '../src/sim/fleet.js';
import { scenarioProgress } from '../src/sim/scenarios.js';
import { createNewGame, SAVE_VERSION } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { act, runDays } from './helpers.js';

test('company value includes owned planes at resale, airport investments at cost, and subtracts loans', () => {
  const state = createNewGame('free', 7);
  const { purchase, resale, signing } = planeCosts(state, 'turboprop');
  const value = () => companyValueBreakdown(state).total;
  const start = value();
  assert.equal(start, CONFIG.economy.startCash + resale);
  act(state, { type: 'buyPlane', planeType: 'turboprop' });
  assert.equal(value(), start - purchase + resale);
  act(state, { type: 'buyPlane', planeType: 'turboprop', leased: true });
  assert.equal(value(), start - purchase + resale - signing);
  const beforeLoan = value();
  act(state, { type: 'takeLoan' });
  assert.equal(value(), beforeLoan);
  assert.equal(companyValueBreakdown(state).loan, CONFIG.economy.loan.amount);
  const beforeBuild = value();
  act(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' });
  act(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' });
  assert.equal(value(), beforeBuild);
  assert.equal(companyValueBreakdown(state).airports, 3 * CONFIG.airports.upgrades.terminal.price);
});

test('weekly settlement records value and retains a bounded chart and all-time best', () => {
  const state = createNewGame('free', 7);
  const start = state.company.best;
  runDays(state, CONFIG.time.daysPerWeek);
  assert.deepEqual(state.company.history[1], { week: 1, value: companyValueBreakdown(state).total });
  const weeks = CONFIG.economy.valueHistoryWeeks;
  for (let i = 2; i <= weeks + 1; i++) {
    state.day = i * CONFIG.time.daysPerWeek;
    recordCompanyValue(state);
  }
  assert.equal(state.company.history.length, weeks);
  assert.equal(state.company.history[0].week, 2);
  assert.equal(state.company.best, start);
});

test('the third campaign star requires passengers and value, while legacy games keep their goal', () => {
  const state = createNewGame('scenario', 7);
  state.stats.delivered = CONFIG.scenario.passengers.at(-1);
  state.cash = CONFIG.scenario.valueTarget - planeCosts(state, 'turboprop').resale - 1;
  assert.equal(scenarioProgress(state).stars, 2);
  state.cash += 1;
  assert.equal(scenarioProgress(state).stars, 3);
  state.cash -= 1;
  state.day = 16;
  state.saveVersion = 17;
  delete state.company;
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.company.starTarget, null);
  assert.deepEqual(loaded.company.history, [{ week: 2, value: companyValueBreakdown(loaded).total }]);
  assert.equal(scenarioProgress(loaded).stars, 3);
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});

test('economically different starting routes earn all three Berlin–Paris stars', () => {
  for (const profile of ['lowCost', 'premium']) {
    const state = createNewGame('scenario', 17, profile);
    const primary = act(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
    const assign = (routeId) => act(state, { type: 'addPlane', routeId, planeType: 'turboprop' });
    assign(primary);
    runDays(state, CONFIG.cities.rhythm.firstDay);
    assign(primary);
    if (profile === 'premium') {
      assign(act(state, { type: 'openRoute', a: 'AMS', b: 'PAR' }).routeId);
    }
    runDays(state, CONFIG.scenario.days - state.lastDay);
    assert.equal(state.over.reason, 'scenario');
    assert.equal(state.over.stars, 3, profile);
    assert.ok(state.day * state.secondsPerDay >= 20 * 60 && state.day * state.secondsPerDay <= 30 * 60);
  }
});
