import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { routeOpeningReason } from '../src/sim/actions.js';
import { nextCity } from '../src/sim/city-rhythm.js';
import { developmentReason } from '../src/sim/development.js';
import { canServe, planeUnlocked } from '../src/sim/fleet.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { chapterRestriction, scenarioProgress } from '../src/sim/scenarios.js';
import { createNewGame, step, waitingTotal } from '../src/sim/state.js';
import { act, DT, runDays } from './helpers.js';

const chapter = CONFIG.scenarios.transatlantic;
const [a, b] = chapter.cities;

test('only Transatlantik starts with both Atlantic airports and allows a Widebody from day one', () => {
  const state = createNewGame('transatlantic', 5, 'premium');
  assert.deepEqual(state.unlocked, chapter.cities);
  assert.ok(waitingTotal(state.airports[a]) > 0 && waitingTotal(state.airports[b]) > 0);
  assert.equal(nextCity(state), null);
  const route = { a, b };
  assert.equal(canServe(route, CONFIG.planes.turboprop), false);
  assert.equal(canServe(route, CONFIG.planes.narrow), false);
  assert.equal(canServe(route, CONFIG.planes.widebody), true);
  assert.equal(planeUnlocked(state, CONFIG.planes.widebody), true);
  assert.equal(developmentReason(state, 'widebody'), 'Bereits entwickelt');
  assert.equal(chapterRestriction(state, 'finance'), null);
  const europe = createNewGame('alpine', 5, 'premium');
  assert.equal(planeUnlocked(europe, CONFIG.planes.widebody), false);
  assert.ok(routeOpeningReason(europe, a, b));
  const free = createNewGame('free');
  for (const city of CONFIG.cities.list) {
    if (!city.chapterOnly) free.airports[city.id] ??= {};
  }
  assert.equal(nextCity(free), null, 'New York is reserved for the chapter');
});

test('opening bookings last long enough to board after the normal short-haul cutoff', () => {
  const state = createNewGame('transatlantic', 5);
  runDays(state, CONFIG.demand.patienceDays + 1);
  assert.equal(waitingTotal(state.airports[a]), chapter.longHaul.waitingAtStart);
  runDays(state, chapter.longHaul.patienceDays - CONFIG.demand.patienceDays);
  assert.equal(waitingTotal(state.airports[a]), 0);
});

function play(seed, profile, strategy) {
  const state = createNewGame('transatlantic', seed, profile);
  const leased = strategy === 'lease';
  const grow = strategy === 'own' || leased;
  let routeId;
  let firstArrival = null;
  if (strategy !== 'idle') {
    routeId = act(state, { type: 'openRoute', a, b }).routeId;
    act(state, { type: 'addPlane', routeId, planeType: 'widebody', leased });
  }
  while (!state.over) {
    if (grow && state.day >= 28) {
      for (const city of state.unlocked) {
        if (state.airports[city].upgrades.terminal === 0 && state.cash >= CONFIG.airports.upgrades.terminal.price + 250_000) {
          act(state, { type: 'upgradeAirport', city, kind: 'terminal' });
        }
      }
    }
    const reserve = leased ? 750_000 : 1_550_000;
    if (grow && state.planes.length === 1 && state.day >= 84 && state.cash >= reserve) {
      act(state, { type: 'addPlane', routeId, planeType: 'widebody', leased });
      if (profile === 'premium') act(state, { type: 'setPriceTier', routeId, tier: 'low' });
    }
    step(state, DT);
    if (firstArrival === null && state.stats.delivered > 0) firstArrival = state.tick * DT;
    assert.ok(state.tick * DT <= 30 * 60, 'chapter reaches a result within 30 minutes');
  }
  return { state, firstArrival };
}

test('a staged Widebody fleet wins in 20–30 minutes with either buying or leasing', () => {
  for (const profile of ['lowCost', 'premium']) {
    for (const strategy of ['own', 'lease']) {
      for (const seed of [3, 17, 31]) {
        const label = profile + ' · ' + strategy + ' · ' + seed;
        const { state, firstArrival } = play(seed, profile, strategy);
        assert.equal(state.over.reason, 'scenario', label);
        assert.equal(state.over.stars, 3, label);
        assert.equal(scenarioProgress(state).delivered, state.stats.delivered);
        assert.ok(state.tick * DT >= 20 * 60, label);
        assert.ok(firstArrival > 0 && firstArrival < 60, label);
        assert.ok(state.planes.every(plane => plane.leased === (strategy === 'lease')));
        assert.ok(state.cash > 0, label);
      }
    }
  }
});

test('an idle airline loses and a single departure schedule falls short of the third star', () => {
  const { state: idle } = play(5, 'lowCost', 'idle');
  assert.equal(idle.over.reason, 'reputation');
  assert.equal(scenarioProgress(idle).stars, 0);
  const { state: onePlane } = play(5, 'lowCost', 'one');
  assert.equal(onePlane.over.reason, 'scenario');
  assert.equal(onePlane.over.stars, 1);
});

test('an in-flight transatlantic game and a prior European save resume with their own routes and deadlines', () => {
  const flight = createNewGame('transatlantic', 17, 'premium');
  const { routeId } = act(flight, { type: 'openRoute', a, b });
  act(flight, { type: 'addPlane', routeId, planeType: 'widebody', leased: true });
  runDays(flight, 4);
  assert.equal(flight.planes[0].mode, 'air');
  assert.deepEqual(deserialize(serialize(flight)), flight);
  const archived = createNewGame('alpine', 7, 'lowCost');
  assert.deepEqual(deserialize(serialize(archived)), archived);
});
