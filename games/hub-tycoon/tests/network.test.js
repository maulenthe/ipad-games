// HT-003: transfers, routing and hubs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, waitingTotal } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { itineraries, nextHop } from '../src/sim/network.js';
import { weeklyDemand, transferFactor } from '../src/sim/demand.js';
import { fare } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { DT, act, runDays } from './helpers.js';

function net(pairs, seed = 1) {
  const s = createState(seed);
  s.cash = 50_000_000;
  act(s, { type: 'upgradeAirport', kind: 'terminal', city: 'PAR' });
  const ids = pairs.map(([a, b]) => act(s, { type: 'openRoute', a, b }).routeId);
  return { s, ids };
}

test('routing: direct beats transfer, one change via the common neighbour', () => {
  const { s } = net([['LON', 'PAR'], ['PAR', 'ROM']]);
  const it = itineraries(s, 'LON');
  assert.equal(it.get('PAR').transfers, 0);
  assert.equal(it.get('ROM').transfers, 1);
  assert.equal(it.get('ROM').via, 'PAR');
  assert.equal(nextHop(s, 'LON', 'ROM'), 'PAR');
  assert.equal(nextHop(s, 'LON', 'BER'), null);
});

test('routing: big detours are rejected', () => {
  // Madrid -> Stockholm -> Rome is far longer than Madrid -> Rome.
  const { s } = net([['MAD', 'STO'], ['STO', 'ROM']]);
  assert.equal(nextHop(s, 'MAD', 'ROM'), null);
});

test('routing: at most one change', () => {
  const { s } = net([['MAD', 'PAR'], ['PAR', 'BER'], ['BER', 'STO']]);
  assert.equal(nextHop(s, 'MAD', 'BER'), 'PAR');
  assert.equal(nextHop(s, 'MAD', 'STO'), null);
});

test('passengers spawn for transfer destinations, waiting for the first hop', () => {
  const { s } = net([['LON', 'PAR'], ['PAR', 'ROM']]);
  runDays(s, 3);
  const toRome = s.airports.LON.waiting.filter((b) => b.dest === 'ROM');
  assert.ok(toRome.length > 0);
  assert.ok(toRome.every((b) => b.next === 'PAR'));
});

test('transfer demand is lower than direct demand, higher with a hub', () => {
  const { s } = net([['LON', 'PAR'], ['PAR', 'ROM'], ['PAR', 'MAD']]);
  const it = itineraries(s, 'LON').get('ROM');
  const normal = transferFactor(s, it);
  act(s, { type: 'makeHub', city: 'PAR' });
  const hub = transferFactor(s, itineraries(s, 'LON').get('ROM'));
  assert.ok(normal < 1 && hub > normal);
  assert.ok(weeklyDemand(s, 'LON', 'ROM') > 0);
});

function flyLeg(s, routeId, from) {
  const plane = s.planes.find((p) => p.route === routeId);
  while (!(plane.mode === 'ground' && plane.from === from && plane.wait < 0.05)) step(s, DT);
  while (plane.mode !== 'air') step(s, DT);
  return plane;
}

test('transfer passengers change planes and pay each leg; a hub adds a bonus', () => {
  for (const hub of [false, true]) {
    const { s, ids } = net([['LON', 'PAR'], ['PAR', 'ROM'], ['PAR', 'MAD']], 3);
    if (hub) act(s, { type: 'makeHub', city: 'PAR' });
    s.airports.LON.waiting = [{ dest: 'ROM', next: 'PAR', n: 40, day: 0 }];
    act(s, { type: 'addPlane', routeId: ids[0] });
    const plane = flyLeg(s, ids[0], 'LON');
    const romeOnBoard = plane.load.filter((l) => l.dest === 'ROM').reduce((n, l) => n + l.n, 0);
    assert.ok(romeOnBoard >= 40);
    const leg = fare(distanceKm('LON', 'PAR'));
    const total = plane.load.reduce((n, l) => n + l.n, 0);
    const waitingRome = () => s.airports.PAR.waiting.filter((b) => b.dest === 'ROM').reduce((n, b) => n + b.n, 0);
    // Step until landing; the landing tick must not cross a day boundary (no new spawns in between).
    while (plane.t + 0.02 < 1) step(s, DT);
    const before = waitingRome();
    const cash = s.cash;
    while (plane.mode === 'air') step(s, DT);
    if (s.lastDay === Math.floor(s.day)) {
      assert.equal(waitingRome() - before, romeOnBoard, 'transfer passengers wait in Paris for Rome');
    }
    const expectedBonus = hub ? Math.round(romeOnBoard * leg * CONFIG.network.hubBonus) : 0;
    assert.equal(s.cash - cash, total * leg + expectedBonus);
  }
});

test('stranded transfer passengers count as unhappy when the onward route is closed', () => {
  const { s, ids } = net([['LON', 'PAR'], ['PAR', 'ROM']], 3);
  s.airports.LON.waiting = [{ dest: 'ROM', next: 'PAR', n: 30, day: 0 }];
  act(s, { type: 'addPlane', routeId: ids[0] });
  const plane = flyLeg(s, ids[0], 'LON');
  act(s, { type: 'closeRoute', routeId: ids[1] });
  const gaveUp = s.stats.gaveUp;
  while (plane.mode === 'air') step(s, DT);
  assert.ok(s.stats.gaveUp - gaveUp >= 30);
});

test('waiting passengers are re-routed when a better connection opens', () => {
  const { s } = net([['LON', 'PAR'], ['PAR', 'ROM']], 3);
  s.airports.LON.waiting = [{ dest: 'ROM', next: 'PAR', n: 10, day: 0 }];
  act(s, { type: 'openRoute', a: 'LON', b: 'ROM' });
  runDays(s, 1);
  const b = s.airports.LON.waiting.find((w) => w.dest === 'ROM' && w.day === 0);
  assert.equal(b.next, 'ROM');
});

test('makeHub needs enough routes and money, costs a weekly fee', () => {
  const { s } = net([['LON', 'PAR'], ['PAR', 'ROM']]);
  assert.equal(applyAction(s, { type: 'makeHub', city: 'PAR' }).ok, false, 'needs 3 routes');
  act(s, { type: 'openRoute', a: 'PAR', b: 'MAD' });
  s.cash = CONFIG.network.hubCost - 1;
  assert.equal(applyAction(s, { type: 'makeHub', city: 'PAR' }).ok, false, 'needs money');
  s.cash = 10_000_000;
  act(s, { type: 'makeHub', city: 'PAR' });
  assert.deepEqual(s.hubs, ['PAR']);
  assert.equal(applyAction(s, { type: 'makeHub', city: 'PAR' }).ok, false, 'only once');
  runDays(s, 7);
  assert.equal(s.lastWeek.hubs, CONFIG.network.hubFeePerWeek);
});

test('service quote drives reputation: unhappy passengers pull it down', () => {
  const s = createState(1);
  s.reputation = 80;
  s.service = { happy: 100, unhappy: 100 };
  runDays(s, 1);
  assert.ok(s.reputation < 80);
  const t = createState(1);
  t.reputation = 40;
  t.service = { happy: 1000, unhappy: 0 };
  runDays(t, 1);
  assert.ok(t.reputation > 40);
});

test('save v4 (v0.3.0) migrates to transfers + hubs', () => {
  const s = createState(5);
  act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  runDays(s, 2);
  const v4 = JSON.parse(serialize(s));
  v4.saveVersion = 4;
  delete v4.hubs; delete v4.service;
  for (const ap of Object.values(v4.airports)) for (const b of ap.waiting) { b.from = 'LON'; delete b.next; }
  const m = deserialize(JSON.stringify(v4));
  assert.deepEqual(m.hubs, []);
  assert.ok(m.airports.LON.waiting.every((b) => b.next === b.dest));
  runDays(m, 10);
  assert.ok(waitingTotal(m.airports.LON) >= 0);
});
