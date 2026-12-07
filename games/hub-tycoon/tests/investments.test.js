import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradePrice } from '../src/sim/airport.js';
import { applyAction } from '../src/sim/actions.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { companyValueBreakdown } from '../src/sim/finance.js';
import { airportUpgradeEffect, weeklyTravellers } from '../src/sim/investments.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { act } from './helpers.js';

function prepareRoute(state) {
  state.cash = 10_000_000;
  const { routeId } = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' });
  return state.routes.find(route => route.id === routeId);
}

function upgrade(state, city, kind) {
  return act(state, { type: 'upgradeAirport', city, kind });
}

test('city marketing grows local demand only and is an operating expense', () => {
  const state = createState(1);
  const route = prepareRoute(state);
  const outbound = weeklyDemand(state, 'LON', 'PAR', route.price);
  const inbound = weeklyDemand(state, 'PAR', 'LON', route.price);
  const price = upgradePrice('LON', state.airports.LON.upgrades, 'marketing');
  const quote = airportUpgradeEffect(state, 'LON', 'marketing');
  assert.equal(quote.before, weeklyTravellers(state, 'LON'));
  const value = companyValueBreakdown(state).total;
  upgrade(state, 'LON', 'marketing');
  assert.equal(weeklyTravellers(state, 'LON'), quote.after, 'the card promised this number');
  assert.equal(weeklyDemand(state, 'LON', 'PAR', route.price), outbound * (1 + CONFIG.airports.marketingDemand));
  assert.equal(weeklyDemand(state, 'PAR', 'LON', route.price), inbound);
  assert.equal(companyValueBreakdown(state).total, value - price);
  assert.equal(applyAction(state, { type: 'upgradeAirport', city: 'LON', kind: 'marketing' }).ok, false);
});

test('v26 saves get the building costs of gates, lounge and hangar back', () => {
  const old = createState(42);
  old.saveVersion = 26;
  Object.assign(old.airports.LON.upgrades, { gates: 2, lounge: 1, hangar: 1 });
  old.week.loungeRevenue = 0;
  const { gates, lounge, hangar } = CONFIG.airports.retiredUpgrades;
  const loaded = deserialize(serialize(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual(loaded.airports.LON.upgrades, { terminal: 0, runway: 0, marketing: 0 });
  assert.equal(loaded.cash, old.cash + 3 * gates + lounge + hangar);
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});

test('airport cards show one number before and after, and the upgrade delivers it', () => {
  const state = createState(7);
  const route = prepareRoute(state);
  for (let n = 0; n < 2; n++) act(state, { type: 'addPlane', routeId: route.id, planeType: 'turboprop' });
  const airport = state.airports.LON;
  for (const kind of Object.keys(CONFIG.airports.upgrades)) {
    const quote = airportUpgradeEffect(state, 'LON', kind);
    assert.ok(quote.after > quote.before, `${kind}: ${quote.before} → ${quote.after}`);
    assert.equal(airport.upgrades[kind], 0, 'the preview does not build the upgrade');
    const cash = state.cash;
    const cost = upgradePrice('LON', airport.upgrades, kind);
    upgrade(state, 'LON', kind);
    assert.equal(cash - state.cash, cost, kind);
    assert.equal(airportUpgradeEffect(state, 'LON', kind).before, quote.after, kind);
  }
  assert.equal(airportUpgradeEffect(state, 'LON', 'terminal').before, 420);
  assert.equal(upgradePrice('LON', airport.upgrades, 'marketing'), null);
});
