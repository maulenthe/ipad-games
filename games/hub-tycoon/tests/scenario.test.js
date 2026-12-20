import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { bestStars, careerStations, scenarioProgress, unlockedAfterScenario } from '../src/sim/scenarios.js';
import { resultStatement } from '../src/sim/statement.js';
import { runDays } from './helpers.js';
import { tutorialSteps, tutorialTarget } from '../src/tutorial.js';
import { nextHop } from '../src/sim/network.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

test('Berlin–Paris starts with two cities and one aircraft in the hangar', () => {
  const state = createState(2, 'scenario');
  assert.deepEqual(state.unlocked, CONFIG.scenario.cities);
  assert.equal(state.planes[0].type, CONFIG.scenario.aircraft);
  assert.equal(state.planes[0].route, null);
  assert.deepEqual(tutorialTarget({ step: 0 }, state), { cities: CONFIG.scenario.cities });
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

test('Berlin–Paris teaches only direct routes and Turboprops, with the advanced tutorial steps hidden', () => {
  const state = createState(5, 'scenario');
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.match(applyAction(state, { type: 'buyPlane', planeType: 'narrow' }).reason, /Europanetz/);
  assert.match(applyAction(state, { type: 'addPlane', routeId, planeType: 'narrow' }).reason, /Europanetz/);
  assert.match(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).reason, /Alpenkreuz/);
  assert.ok(applyAction(state, { type: 'setPrice', routeId, price: 80 }).ok, 'the ticket price is a lever in every chapter');
  assert.match(applyAction(state, { type: 'takeLoan' }).reason, /Alpenkreuz/);
  assert.deepEqual(tutorialSteps(state).map((step) => step.event), ['route', 'watch']);
});

test('Europanetz allows jets and transfers without opening hub construction or finance', () => {
  const state = createState(5, 'network');
  state.cash = CONFIG.economy.sandboxCash;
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

test('Alpenkreuz starts with airport upgrades, ticket prices and finance', () => {
  const state = createState(5, 'alpine');
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'ZRH' });
  assert.ok(applyAction(state, { type: 'upgradeAirport', city: 'BER', kind: 'terminal' }).ok);
  assert.ok(applyAction(state, { type: 'setPrice', routeId, price: 80 }).ok);
  assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
});

test('v14 campaigns and free games retain all previously available tools', () => {
  const old = createState(5, 'scenario');
  old.saveVersion = 14;
  delete old.chapterRules;
  const restored = deserialize(serialize(old));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.chapterRules, false);
  for (const state of [restored, createState(5, 'free')]) {
    assert.ok(applyAction(state, { type: 'takeLoan' }).ok);
    state.cash = CONFIG.planes.narrow.price + CONFIG.airports.upgrades.terminal.price;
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

test('every game uses one clock, also a migrated v13 Berlin–Paris save', () => {
  const legacy = createState(3, 'scenario');
  legacy.saveVersion = 13;
  delete legacy.secondsPerDay;
  const loaded = deserialize(serialize(legacy));
  assert.equal(loaded.secondsPerDay, CONFIG.time.secondsPerDay);
  assert.equal(createState(3, 'scenario').secondsPerDay, CONFIG.time.secondsPerDay);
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
  assert.equal(loaded.gentleDemand, undefined);
  assert.equal(loaded.secondsPerDay, CONFIG.time.secondsPerDay);
});

test('the career shows every chapter as a station with one sentence, its stars and its lock (Gesellschafter 20.12.)', () => {
  const stations = careerStations(1, { scenario: 2, network: 9 });
  assert.deepEqual(stations.map(station => station.mode), Object.keys(CONFIG.scenarios));
  assert.deepEqual(stations.map(station => station.open), [true, true, false, false]);
  assert.deepEqual(stations.map(station => station.stars), [2, 3, 0, 0], 'never more stars than the chapter has');
  const first = stations[0];
  assert.equal(first.goal, `Bringe ${CONFIG.scenario.passengers[0].toLocaleString('de-DE')} Passagiere in ${CONFIG.scenario.days / CONFIG.time.daysPerWeek} Tagen ans Ziel.`);
  assert.match(stations[3].goal, /über den Atlantik\.$/);
  for (const station of stations) {
    assert.equal(station.goal.split('. ').length, 1, 'one sentence');
    assert.deepEqual(station.targets, CONFIG.scenarios[station.mode].passengers);
    assert.ok(station.minutes >= 6 && station.minutes <= 25);
  }
  assert.deepEqual(careerStations().map(station => station.open), [true, false, false, false]);
});

test('the best star count of a chapter is kept and never falls', () => {
  let stars = bestStars(undefined, 'scenario', 1);
  stars = bestStars(stars, 'scenario', 3);
  stars = bestStars(stars, 'scenario', 0);
  stars = bestStars(stars, 'network', 2);
  assert.deepEqual(stars, { scenario: 3, network: 2 });
  assert.deepEqual(bestStars(stars, 'free', 3), stars, 'the free game has no stars');
});

test('the end of a chapter names the next star and what is missing for it', () => {
  const state = createState(1, 'alpine');
  const [one, two] = CONFIG.scenarios.alpine.passengers;
  state.stats.delivered = one + 10;
  const result = resultStatement(scenarioProgress(state));
  assert.equal(result.stars, 1);
  assert.deepEqual([result.next.star, result.next.missing], [2, two - one - 10]);
  state.stats.delivered = 10 * two;
  const top = resultStatement(scenarioProgress(state));
  assert.equal(top.next === null, top.stars === 3);
  assert.equal(resultStatement(scenarioProgress(state), true).next.star, 1, 'a lost chapter starts again at the first star');
});
