import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { openingTutorialReady, scenarioOpeningMinute, scenarioOpeningSeconds, scenarioProgress, unlockedAfterScenario } from '../src/sim/scenarios.js';
import { demandFactor } from '../src/sim/early-game.js';
import { runDays } from './helpers.js';
import { tutorialSteps, tutorialTarget } from '../src/tutorial.js';
import { nextHop } from '../src/sim/network.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

test('Berlin–Paris starts with two cities and one aircraft in the hangar', () => {
  const state = createState(2, 'scenario');
  assert.deepEqual(state.unlocked, CONFIG.scenario.cities);
  assert.equal(state.planes[0].type, CONFIG.scenario.aircraft);
  assert.equal(state.planes[0].route, null);
  assert.deepEqual(tutorialTarget({ step: 1 }, state), { cities: CONFIG.scenario.cities });
  assert.equal(deserialize(serialize(state)).mode, 'scenario');
  assert.equal(createState(2).unlocked.length, CONFIG.cities.startCount);
});

test('the timed scenario rates its passengers once and freezes at the result', () => {
  for (let stars = 0; stars <= CONFIG.scenario.passengers.length; stars++) {
    const state = createState(4, 'scenario');
    state.day = CONFIG.scenario.days - 0.01;
    state.lastDay = CONFIG.scenario.days - 1;
    state.arrivalTick = state.lastDay * CONFIG.demand.arrivalsPerDay;
    state.stats.delivered = CONFIG.scenario.passengers[stars - 1] ?? 0;
    step(state, 0.02 * state.secondsPerDay);
    assert.equal(state.over.reason, 'scenario');
    assert.equal(state.over.stars, stars);
    const before = state.day;
    step(state, 1);
    assert.equal(state.day, before);
  }
});

test('legacy saves preserve their network and continue in free mode', () => {
  const state = createState(2);
  state.saveVersion = 8;
  delete state.mode;
  const restored = deserialize(serialize(state));
  assert.equal(restored.mode, 'free');
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.deepEqual(restored.airports, state.airports);
});

test('Berlin–Paris takes 20–30 minutes, rewards a direct route, and gives idle play no stars', () => {
  const dt = 1 / CONFIG.sim.tickRate;
  function finish(state, second = null) {
    const steps = Math.ceil((CONFIG.scenario.days + 1) * state.secondsPerDay / dt);
    for (let i = 0; i < steps && !state.over; i++) {
      if (second && i === Math.ceil(3 * CONFIG.time.daysPerWeek * state.secondsPerDay / dt)) second();
      step(state, dt);
    }
    assert.equal(state.over?.reason, 'scenario');
    assert.ok(state.tick * dt >= 20 * 60 && state.tick * dt <= 30 * 60);
  }
  for (const seed of [3, 17, 31]) {
    const stars = new Set();
    for (const profile of ['lowCost', 'premium']) {
      const state = createState(seed, 'scenario', false, profile);
      const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
      assert.ok(applyAction(state, { type: 'addPlane', routeId, planeType: CONFIG.scenario.aircraft }).ok);
      finish(state, () => assert.ok(applyAction(state, { type: 'addPlane', routeId, planeType: CONFIG.scenario.aircraft }).ok));
      assert.equal(state.planes.length, 2);
      assert.ok(state.over.stars >= 2, profile + ' seed ' + seed);
      stars.add(state.over.stars);
    }
    assert.equal(stars.size, 1, `both profiles earn the same stars at seed ${seed}`);
    const idle = createState(seed, 'scenario', false, 'lowCost');
    finish(idle);
    assert.equal(idle.over.stars, 0);
  }
});

test('Berlin–Paris teaches only direct routes and Turboprops, with the advanced tutorial steps hidden', () => {
  const state = createState(5, 'scenario');
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.match(applyAction(state, { type: 'buyPlane', planeType: 'narrow' }).reason, /Europanetz/);
  assert.match(applyAction(state, { type: 'addPlane', routeId, planeType: 'narrow' }).reason, /Europanetz/);
  assert.match(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).reason, /Alpenkreuz/);
  assert.match(applyAction(state, { type: 'setPriceTier', routeId, tier: 'low' }).reason, /Alpenkreuz/);
  assert.match(applyAction(state, { type: 'takeLoan' }).reason, /Alpenkreuz/);
  assert.ok(!tutorialSteps(state).some((step) => step.event === 'price'));
});

test('Europanetz allows jets and transfers without opening hub construction or finance', () => {
  const state = createState(5, 'network');
  for (const [a, b] of [['LON', 'PAR'], ['PAR', 'BER']]) assert.ok(applyAction(state, { type: 'openRoute', a, b }).ok);
  const directOnly = { ...state, mode: 'scenario' };
  assert.equal(nextHop(state, 'LON', 'BER'), 'PAR');
  assert.equal(nextHop(directOnly, 'LON', 'BER'), null, 'the routing cache includes chapter availability');
  assert.equal(nextHop(state, 'LON', 'BER'), 'PAR');
  assert.ok(applyAction(state, { type: 'buyPlane', planeType: 'narrow' }).ok);
  assert.match(applyAction(state, { type: 'makeHub', city: 'PAR' }).reason, /Alpenkreuz/);
  assert.match(applyAction(state, { type: 'buyDevelopment', id: 'widebody' }).reason, /Alpenkreuz/);
  assert.match(applyAction(state, { type: 'takeLoan' }).reason, /Alpenkreuz/);
});

test('Alpenkreuz starts with airport upgrades and unlocks finance after a minute', () => {
  const state = createState(5, 'alpine');
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'ZRH' });
  assert.ok(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).ok);
  assert.match(applyAction(state, { type: 'takeLoan' }).reason, /ersten Spielminute/);
  assert.match(applyAction(state, { type: 'setPriceTier', routeId, tier: 'low' }).reason, /ersten Spielminute/);
  runDays(state, CONFIG.scenarioOpening.secondsPerMinute / state.secondsPerDay);
  assert.ok(applyAction(state, { type: 'setPriceTier', routeId, tier: 'low' }).ok);
  assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
});

test('v14 campaigns and free games retain all previously available tools', () => {
  const old = createState(5, 'scenario');
  old.saveVersion = 14;
  delete old.chapterRules;
  const restored = deserialize(serialize(old));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.chapterRules, false);
  assert.ok(tutorialSteps(restored).some((step) => step.event === 'price'));
  for (const state of [restored, createState(5, 'free')]) {
    assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
    assert.ok(applyAction(state, { type: 'buyPlane', planeType: 'narrow' }).ok);
    assert.ok(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).ok);
  }
});

test('scenario progress shows the active star threshold and rounds the remaining partial day up', () => {
  const state = createState(2, 'scenario');
  assert.equal(scenarioProgress(createState(2, 'free')), null);
  const [first, second, third] = CONFIG.scenario.passengers;
  state.stats.delivered = second;
  state.day = CONFIG.scenario.days - 0.25;
  assert.deepEqual(scenarioProgress(state), {
    name: CONFIG.scenario.name, delivered: second, stars: 2, targets: [first, second, third], remaining: 1,
    value: CONFIG.economy.startCash + CONFIG.planes.turboprop.price * CONFIG.planes.turboprop.resale,
    valueTarget: CONFIG.scenario.valueTarget,
  });
  state.stats.delivered = third + 1;
  state.day = CONFIG.scenario.days;
  assert.equal(scenarioProgress(state).stars, 3);
  assert.equal(scenarioProgress(state).remaining, 0);
});

test('scenarios unlock in order with one star and a later replay never relocks them', () => {
  assert.deepEqual(Object.keys(CONFIG.scenarios), ['scenario', 'network', 'alpine', 'transatlantic']);
  assert.equal(unlockedAfterScenario(0, 'scenario', 0), 0);
  assert.equal(unlockedAfterScenario(0, 'scenario', 1), 1);
  assert.equal(unlockedAfterScenario(1, 'network', 1), 2);
  assert.equal(unlockedAfterScenario(2, 'scenario', 0), 2);
  assert.equal(unlockedAfterScenario(2, 'alpine', 0), 2);
  assert.equal(unlockedAfterScenario(2, 'alpine', 1), 3);
  assert.equal(unlockedAfterScenario(3, 'transatlantic', 3), 3);
  const alpine = createState(2, 'alpine');
  assert.deepEqual(alpine.unlocked, CONFIG.scenarios.alpine.cities);
  assert.ok(alpine.unlocked.every((id) => alpine.airports[id]));
  assert.ok(applyAction(alpine, { type: 'openRoute', a: 'BER', b: 'ZRH' }).ok);
});

test('a v13 Berlin–Paris save keeps the old pace while new scenarios use their configured pace', () => {
  const legacy = createState(3, 'scenario');
  legacy.saveVersion = 13;
  delete legacy.secondsPerDay;
  const loaded = deserialize(serialize(legacy));
  assert.equal(loaded.secondsPerDay, CONFIG.time.secondsPerDay);
  assert.equal(createState(3, 'scenario').secondsPerDay, CONFIG.scenario.secondsPerDay);
});

test('scenario opening spreads hints across minutes while new airports follow their own cadence', () => {
  const state = createState(2, 'alpine');
  const initialCities = state.unlocked.length;
  assert.deepEqual(tutorialTarget({ step: 1 }, state).cities, CONFIG.scenarios.alpine.cities.slice(0, 2));
  assert.equal(demandFactor(state), CONFIG.scenarioOpening.startDemand);
  assert.equal(openingTutorialReady(state, 'price'), false);
  runDays(state, 120 / state.secondsPerDay);
  assert.equal(scenarioOpeningMinute(state), 2);
  assert.equal(openingTutorialReady(state, 'price'), true);
  assert.equal(openingTutorialReady(state, 'passengers', { minute: 2, event: 'price' }), false);
  runDays(state, 60 / state.secondsPerDay);
  assert.equal(openingTutorialReady(state, 'passengers', { minute: 2, event: 'price' }), true);
  assert.equal(openingTutorialReady(state, 'report'), false);
  runDays(state, (scenarioOpeningSeconds - 182) / state.secondsPerDay);
  assert.equal(state.unlocked.length, initialCities + CONFIG.scenarios.alpine.extraCities);
  assert.ok(state.reputation > 0);
  assert.equal(openingTutorialReady(state, 'report'), true);
  runDays(state, 4 / state.secondsPerDay);
  assert.equal(state.unlocked.length, initialCities + CONFIG.scenarios.alpine.extraCities);
  assert.equal(scenarioOpeningMinute(state), null);
  assert.equal(demandFactor(state), 1);
});

test('an unfinished v13 Alpenkreuz keeps its old deadline and airport schedule', () => {
  const state = createState(2, 'alpine');
  state.saveVersion = 13;
  state.day = 200;
  state.nextUnlockDay = 210;
  delete state.scenarioEndDay;
  delete state.secondsPerDay;
  delete state.scenarioOpening;
  delete state.gentleDemand;
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.nextUnlockDay, 210);
  assert.equal(loaded.scenarioEndDay, CONFIG.scenarios.alpine.legacyDays);
  assert.equal(scenarioProgress(loaded).remaining, CONFIG.scenarios.alpine.legacyDays - 200);
  assert.equal(scenarioOpeningMinute(loaded), null);
  assert.equal(loaded.gentleDemand, false);
});
