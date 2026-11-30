import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { companyValueBreakdown, recordCompanyValue } from '../src/sim/finance.js';
import { planeCosts, planeResale, resaleAtAge } from '../src/sim/fleet.js';
import { scenarioProgress } from '../src/sim/scenarios.js';
import { createNewGame, SAVE_VERSION } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { act, runDays } from './helpers.js';

test('company value includes owned planes at resale, airport investments at cost, and subtracts loans', () => {
  const state = createNewGame('free', 7);
  const { purchase, signing } = planeCosts(state, 'turboprop');
  const resale = resaleAtAge('turboprop', 0);
  const value = () => companyValueBreakdown(state).total;
  const start = value();
  assert.equal(start, CONFIG.economy.startCash + resaleAtAge('turboprop', Infinity));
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
  state.cash = CONFIG.scenario.valueTarget - planeResale(state, state.planes[0]) - 1;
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

test('purchase and a week in the hangar cost operations plus a small first-week depreciation', () => {
  const state = createNewGame('free', 7);
  const type = 'turboprop';
  const value = () => companyValueBreakdown(state).total;
  const before = value();
  const { planeId } = act(state, { type: 'buyPlane', planeType: type });
  const plane = state.planes.find(p => p.id === planeId);
  const purchase = CONFIG.planes[type].price;
  const firstValue = resaleAtAge(type, 0);
  assert.equal(before - value(), purchase - firstValue);
  runDays(state, CONFIG.time.daysPerWeek);
  const spending = state.lastWeek.maintenance + state.lastWeek.overhead;
  const current = planeResale(state, plane);
  assert.equal(current, resaleAtAge(type, 1));
  assert.ok(current < firstValue);
  assert.equal(before - value(), spending + purchase - current);
  assert.ok(before - value() - spending < purchase * 0.06);
  const beforeSale = value();
  const cash = state.cash;
  act(state, { type: 'sellPlane', planeId });
  assert.equal(state.cash - cash, current);
  assert.equal(value(), beforeSale);
});

test('owned aircraft only age down to their model floor, including after loading', () => {
  const state = createNewGame('free', 11);
  const type = 'turboprop';
  const { planeId } = act(state, { type: 'buyPlane', planeType: type });
  const weeks = CONFIG.fleet.depreciation.weeksToFloor + 10;
  state.day = weeks * CONFIG.time.daysPerWeek;
  const loaded = deserialize(serialize(state));
  const owned = loaded.planes.find(p => p.id === planeId);
  assert.equal(owned.acquiredDay, 0);
  assert.equal(planeResale(loaded, owned), CONFIG.planes[type].price * CONFIG.planes[type].resale);
});

test('v20 migration keeps the old aircraft value, historic reports and leasing terms', () => {
  const state = createNewGame('free', 9);
  const { planeId } = act(state, { type: 'buyPlane', planeType: 'turboprop', leased: true });
  for (const plane of state.planes) delete plane.acquiredDay;
  state.saveVersion = 20;
  const baseline = companyValueBreakdown(state);
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.ok(loaded.planes.every(plane => plane.acquiredDay === null));
  assert.equal(planeResale(loaded, loaded.planes.find(plane => plane.id === planeId)), 0);
  assert.deepEqual(companyValueBreakdown(loaded), baseline);
  assert.deepEqual(loaded.company, state.company);
  assert.deepEqual(loaded.year, state.year);
});
