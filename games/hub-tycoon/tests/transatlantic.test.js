import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { reachableAcross, routeOpeningReason } from '../src/sim/actions.js';
import { nextCity } from '../src/sim/city-rhythm.js';
import { developmentReason } from '../src/sim/development.js';
import { canServe, planeUnlocked } from '../src/sim/fleet.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { migrate } from '../src/sim/migrate.js';
import { chapterRestriction, oceanSlots, scenarioProgress } from '../src/sim/scenarios.js';
import { transferFactor, weeklyDemand } from '../src/sim/demand.js';
import { CITY } from '../src/sim/geo.js';
import { itineraries } from '../src/sim/network.js';
import { createNewGame as newGame } from '../src/sim/state.js';
import { step, waitingTotal } from '../src/sim/state.js';
import { createNewGame } from './funded.js';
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

// Bots for the chapter. All of them use both landing rights the same way; only `network` adds feeders and hubs.
//   idle: does nothing · one: London–New York with one bought Widebody · direct: both landing rights, a Widebody
//   every week while the money lasts · network: like direct, plus feeders to London and New York and two hubs.
function play(strategy, profile = 'classic') {
  const state = newGame('transatlantic', 3, profile);
  const ocean = [];
  const open = (x, y) => act(state, { type: 'openRoute', a: x, b: y }).routeId;
  const lease = (routeId, planeType) => act(state, { type: 'addPlane', routeId, planeType, leased: true });
  if (strategy !== 'idle') {
    ocean.push(open(a, b));
    act(state, { type: 'addPlane', routeId: ocean[0], planeType: 'widebody', leased: strategy !== 'one' });
  }
  if (strategy === 'network') {
    for (const [x, y] of [['PAR', 'LON'], ['AMS', 'LON'], ['JFK', 'BOS'], ['JFK', 'ORD']]) lease(open(x, y), 'narrow');
  }
  let nextBuy = 7;
  while (!state.over) {
    if (strategy === 'network' && state.hubs.length < 2 && state.day >= 7) {
      for (const city of [a, b]) {
        if (state.hubs.includes(city)) continue;
        const terminal = CONFIG.airports.upgrades.terminal.price;
        if (state.airports[city].upgrades.terminal === 0 && state.cash >= terminal) act(state, { type: 'upgradeAirport', city, kind: 'terminal' });
        if (state.airports[city].upgrades.terminal > 0 && state.cash >= CONFIG.network.hubCost) act(state, { type: 'makeHub', city });
      }
    }
    if ((strategy === 'direct' || strategy === 'network') && state.day >= nextBuy && state.cash >= 1_300_000) {
      if (ocean.length < chapter.longHaul.slots) ocean.push(open('LON', 'ORD'));
      const routeId = ocean.find(id => !state.planes.some(p => p.route === id))
        ?? ocean[Math.floor(state.day / 7) % ocean.length];
      act(state, { type: 'addPlane', routeId, planeType: 'widebody', leased: false });
      nextBuy = state.day + 7;
    }
    step(state, DT);
    assert.ok(state.tick * DT <= 30 * 60, 'chapter reaches a result within 30 minutes');
  }
  return state;
}

test('only a Widebody crosses the ocean, and the chapter grants two landing rights', () => {
  const state = createNewGame('transatlantic', 5);
  assert.equal(chapter.cities.filter(city => CITY[city].lon < CONFIG.map.oceanLon).length, 3, 'three cities in America');
  act(state, { type: 'openRoute', a: 'LON', b: 'JFK' });
  act(state, { type: 'openRoute', a: 'PAR', b: 'BOS' });
  assert.deepEqual(oceanSlots(state), { used: 2, max: chapter.longHaul.slots });
  assert.match(routeOpeningReason(state, 'LON', 'ORD'), /Landerechte/);
  assert.equal(routeOpeningReason(state, 'PAR', 'LON'), null, 'feeders stay free');
  assert.equal(routeOpeningReason(state, 'JFK', 'ORD'), null);
});

test('a hub at both ends turns feeder travellers into ocean travellers', () => {
  const state = createNewGame('transatlantic', 5);
  for (const [x, y] of [['LON', 'JFK'], ['PAR', 'LON'], ['AMS', 'LON'], ['JFK', 'BOS'], ['JFK', 'ORD']]) act(state, { type: 'openRoute', a: x, b: y });
  const booked = () => weeklyDemand(state, 'PAR', 'BOS') * transferFactor(state, itineraries(state, 'PAR').get('BOS'));
  const before = booked();
  assert.ok(before > 0, 'Paris books trips to Boston with two changes');
  for (const city of ['LON', 'JFK']) {
    act(state, { type: 'upgradeAirport', city, kind: 'terminal' });
    act(state, { type: 'makeHub', city });
  }
  assert.ok(itineraries(state, 'PAR').get('BOS').stops.every(stop => state.hubs.includes(stop)));
  assert.ok(booked() > 2 * before, 'more travellers book the trip once both changes are at hubs');
});

test('stars: idle loses, one Widebody earns one star, both landing rights two, feeders and hubs three', () => {
  assert.ok(!play('idle').over.stars);
  const one = play('one');
  const direct = play('direct');
  const network = play('network');
  assert.equal(one.over.stars, 1, `one: ${one.stats.atlantic}`);
  assert.equal(direct.over.stars, 2, `direct: ${direct.stats.atlantic}`);
  assert.equal(network.over.stars, 3, `network: ${network.stats.atlantic}`);
  for (const profile of ['lowCost', 'premium']) {
    const plain = play('direct', profile);
    const fed = play('network', profile);
    assert.equal(plain.over.stars, 2, `${profile} direct: ${plain.stats.atlantic}`);
    assert.equal(fed.over.stars, 3, `${profile} network: ${fed.stats.atlantic}`);
  }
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

test('a save from before the landing rights keeps its ocean travellers', () => {
  const old = createNewGame('transatlantic', 2);
  old.saveVersion = 28;
  old.stats.delivered = 4_000;
  delete old.stats.atlantic;
  assert.equal(migrate(old).stats.atlantic, 4_000, 'the old chapter only flew London–New York');
  const europe = createNewGame('alpine', 2);
  europe.saveVersion = 28;
  europe.stats.delivered = 900;
  delete europe.stats.atlantic;
  assert.equal(migrate(europe).stats.atlantic, 0);
});

test('a route dragged to the screen edge reaches the lens edge (Europe view opens the ocean)', async () => {
  const { createCamera, setViewport, nearEdge } = await import('../src/engine/camera.js');
  const cam = createCamera();
  setViewport(cam, 1180, 820);
  const px = CONFIG.camera.lensEdgePx;
  assert.ok(px >= 44, 'the edge strip is at least one finger wide');
  assert.equal(nearEdge(cam, 590, 410, px), false);
  assert.equal(nearEdge(cam, px, 410, px), true); // west edge, towards New York
  assert.equal(nearEdge(cam, 1180 - px, 410, px), true);
  assert.equal(nearEdge(cam, 590, 820 - px + 1, px), true);
});

test('after the edge jump only cities across the ocean with a free landing right glow', () => {
  const state = createNewGame('transatlantic', 5, 'premium');
  assert.deepEqual(reachableAcross(state, 'LON').sort(), ['BOS', 'JFK', 'ORD']);
  assert.deepEqual(reachableAcross(state, 'JFK').sort(), ['AMS', 'LON', 'PAR']);
  act(state, { type: 'openRoute', a: 'LON', b: 'JFK' });
  assert.deepEqual(reachableAcross(state, 'LON').sort(), ['BOS', 'ORD']);
  act(state, { type: 'openRoute', a: 'PAR', b: 'BOS' });
  assert.deepEqual(reachableAcross(state, 'AMS'), [], 'both landing rights used: nothing glows');
});
