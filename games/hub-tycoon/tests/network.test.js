import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createGame, step } from '../src/sim/state.js';
import { applyAction, planePrice } from '../src/sim/actions.js';
import { nextRoute, onTheWay, reachable } from '../src/sim/network.js';
import { DT, run, quiet } from './helpers.js';

const open = (s, a, b) => applyAction(s, { type: 'openRoute', a, b });
const move = (s, plane, route) => applyAction(s, { type: 'movePlane', plane, route });

test('a drawn route starts a free aircraft at once and brings travellers to their goal', () => {
  const s = quiet(createGame('scenario'));
  s.cities.BER.waiting.push('PAR', 'PAR');
  assert.equal(open(s, 'BER', 'PAR').plane, s.planes[0].id);
  run(s, 12);
  assert.equal(s.delivered, 2);
  assert.equal(s.cities.BER.waiting.length, 0);
});

test('the same route cannot be drawn twice, and the level limits the number of routes', () => {
  const s = quiet(createGame('scenario'));
  open(s, 'BER', 'PAR');
  assert.equal(open(s, 'PAR', 'BER').ok, false);
  assert.equal(open(s, 'PAR', 'PAR').ok, false);
  s.time = 200; run(s, 0.1); s.choice = null;
  for (const [a, b] of [['BER', 'MUC'], ['BER', 'LON'], ['BER', 'AMS'], ['PAR', 'MUC'], ['PAR', 'LON']]) assert.ok(open(s, a, b).ok);
  const no = open(s, 'PAR', 'AMS');
  assert.deepEqual([no.reason, no.n], ['maxRoutes', 6]);
});

test('travellers change aircraft, and a route without aircraft counts for nobody', () => {
  const s = quiet(createGame('network'));
  open(s, 'LON', 'PAR');
  const second = open(s, 'PAR', 'BER').route;
  s.cities.LON.waiting.push('BER');
  assert.ok(onTheWay(s, 'LON', 'PAR', 'BER'));
  assert.equal(nextRoute(s, 'PAR', 'BER').id, second);
  run(s, 30);
  assert.equal(s.delivered, 1);
  assert.ok(move(s, s.planes.find((p) => p.route === second).id, null).ok);
  assert.equal(reachable(s, 'LON', 'BER'), false);
});

test('an aircraft moved in the air lands first, then flies to its new route', () => {
  const s = quiet(createGame('scenario'));
  const a = open(s, 'BER', 'PAR'); run(s, 16);
  const b = open(s, 'BER', 'MUC');
  const plane = s.planes[0];
  while (!(plane.to === 'PAR' && plane.t > 0.2)) step(s, DT);
  assert.equal(move(s, plane.id, b.route).afterLanding, true);
  assert.equal(plane.to, 'PAR');
  while (plane.at !== 'PAR') step(s, DT);
  while (plane.at === 'PAR') step(s, DT);
  assert.ok(['BER', 'MUC'].includes(plane.at));
  assert.equal(plane.route, b.route);
  assert.equal(move(s, plane.id, b.route).ok, false);
  assert.ok(a.ok);
});

test('moving on the ground loses nobody: travellers wait at the airport again', () => {
  const s = quiet(createGame('scenario'));
  s.cities.PAR.waiting.push('BER');
  const { route, plane } = open(s, 'BER', 'PAR');
  run(s, CONFIG.hangarStart + 0.2);
  applyAction(s, { type: 'closeRoute', route });
  const p = s.planes.find((x) => x.id === plane);
  run(s, 12);
  assert.equal(p.at, null);
  assert.equal(p.route, null);
  assert.equal(s.delivered + s.cities.PAR.waiting.length + s.cities.BER.waiting.length + p.load.length, 1);
});

test('two aircraft on one route keep their distance', () => {
  const s = quiet(createGame('scenario'));
  const { route } = open(s, 'BER', 'PAR');
  move(s, s.planes[1].id, route);
  run(s, 2.2);
  const [x, y] = s.planes;
  assert.ok(x.to && !y.to, 'the second one waits for the gap');
});

test('a full hall runs the red ring, a relieved one runs it back, a full ring loses the level', () => {
  const s = quiet(createGame('scenario'));
  s.cities.PAR.waiting = Array(CONFIG.airport.hall + 1).fill('BER');
  run(s, 5);
  const high = s.cities.PAR.ring;
  assert.ok(high > 0.2 && high < 0.25);
  s.cities.PAR.waiting.pop();
  run(s, 1);
  assert.ok(s.cities.PAR.ring < high);
  assert.ok(s.peak >= high);
  s.cities.PAR.waiting.push('BER');
  run(s, CONFIG.airport.ringSeconds);
  assert.deepEqual([s.over.won, s.over.city, s.over.stars], [false, 'PAR', 0]);
});

test('the weekend stops the clock until one of two rewards is chosen', () => {
  const s = quiet(createGame('scenario'));
  run(s, CONFIG.weekSeconds + 1);
  assert.equal(s.choice.length, 2);
  const t = s.time; run(s, 2);
  assert.equal(s.time, t);
  // The reward only stops the clock: a route the player finishes in that moment counts (blind test 3: it was lost without a word).
  assert.notEqual(open(s, 'BER', 'PAR').reason, 'choose');
  const planes = s.planes.length;
  assert.equal(applyAction(s, { type: 'choose', index: 5 }).ok, false);
  assert.ok(applyAction(s, { type: 'choose', index: 0 }).ok);
  assert.equal(s.planes.length, planes + 1);
  run(s, 1);
  assert.ok(s.time > t);
});

test('every reward of every level does something', () => {
  for (const level of CONFIG.levels) for (const pair of level.weekends) {
    assert.notEqual(pair[0], pair[1]);
    for (const id of pair) {
      const s = createGame(level.id); s.choice = [id, id];
      const before = [s.planes.length, s.hall, s.ground, s.cash].join();
      applyAction(s, { type: 'choose', index: 0 });
      assert.notEqual([s.planes.length, s.hall, s.ground, s.cash].join(), before, `${level.id}: ${id}`);
    }
  }
});

test('levels 1 and 2 know no money; from level 3 full flights earn and empty ones cost', () => {
  assert.equal(createGame('scenario').cash, null);
  assert.equal(createGame('network').cash, null);
  assert.equal(applyAction(createGame('network'), { type: 'buyPlane', plane: 'prop' }).ok, false);
  const s = quiet(createGame('alpine'));
  const { route: id } = open(s, 'ZRH', 'PAR');
  const route = s.routes.find((r) => r.id === id);
  run(s, 6);
  assert.ok(route.profit < 0);
  s.cities.ZRH.waiting = Array(6).fill('PAR'); s.cities.PAR.waiting = Array(6).fill('ZRH');
  const cash = s.cash;
  run(s, 12);
  assert.ok(route.profit > 0 && s.cash > cash);
});

test('without money the player cannot buy, but never goes below zero or loses for it', () => {
  const s = quiet(createGame('alpine'));
  s.cash = 0;
  open(s, 'ZRH', 'PAR'); run(s, 20);
  assert.equal(s.cash, 0);
  assert.equal(s.over, null);
  assert.deepEqual(applyAction(s, { type: 'buyPlane', plane: 'prop' }), { ok: false, reason: 'short', n: planePrice(s, 'prop') });
  s.cash = 1000;
  const first = planePrice(s, 'prop');
  assert.ok(applyAction(s, { type: 'buyPlane', plane: 'prop' }).ok);
  assert.equal(s.cash, 1000 - first);
  assert.ok(planePrice(s, 'prop') > first);
});

test('a crowd is announced before it arrives', () => {
  const s = quiet(createGame('network'));
  while (!s.rush) step(s, DT);
  const { city } = s.rush;
  run(s, CONFIG.rush.warnSeconds - 0.5);
  assert.equal(s.cities[city].waiting.length, 0);
  run(s, 6);
  assert.ok(s.cities[city].waiting.length >= 7);
});

test('an unknown action changes nothing', () => {
  const s = createGame('scenario'); const before = JSON.stringify(s);
  assert.equal(applyAction(s, { type: 'constructor' }).ok, false);
  assert.equal(applyAction(s, { type: 'takeLoan' }).ok, false);
  assert.equal(JSON.stringify(s), before);
});
