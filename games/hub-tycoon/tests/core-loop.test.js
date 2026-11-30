// HT-001 core loop: demand, flights, economy, reputation, game over.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, isOver, waitingTotal, weekSettlement } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { capacity, overloaded, queueStatus, weeklyDemand } from '../src/sim/demand.js';
import { fare } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { DT, act, playBot, runDays } from './helpers.js';

test('game starts with 6 cities, start cash and neutral reputation', () => {
  const s = createState(1);
  assert.deepEqual(s.unlocked, ['LON', 'PAR', 'BER', 'MAD', 'ROM', 'STO']);
  assert.equal(s.cash, CONFIG.economy.startCash);
  assert.equal(s.reputation, CONFIG.reputation.start);
});

test('queue status groups by final destination and reports days before reputation falls', () => {
  const state = createState(7);
  const airport = state.airports.LON;
  const cap = capacity('LON', state);
  airport.waiting.push(
    { dest: 'BER', next: 'PAR', n: 40 }, { dest: 'PAR', next: 'PAR', n: 60 },
    { dest: 'BER', next: 'BER', n: cap - 100 },
  );
  airport.overload = CONFIG.airports.overloadGraceDays - 1;
  assert.deepEqual(queueStatus(airport, cap), {
    waiting: cap, full: true, overloadDaysLeft: 1, destinations: [['BER', cap - 60], ['PAR', 60]],
  });
  airport.overload += 1;
  assert.equal(queueStatus(airport, cap).overloadDaysLeft, 0);
  airport.waiting.shift();
  assert.equal(queueStatus(airport, cap).full, false);
  assert.equal(queueStatus(airport, cap).overloadDaysLeft, null);
});

test('a new city is unlocked every 3 weeks', () => {
  const s = createState(1);
  runDays(s, CONFIG.cities.unlockEveryDays - 1);
  assert.equal(s.unlocked.length, 6);
  // Avoid idle-week game over interfering: the check is about unlocks only.
  runDays(s, 1);
  assert.equal(s.unlocked.length, 7);
  assert.equal(s.unlocked[6], 'AMS');
  assert.ok(s.airports.AMS);
  assert.ok(s.events.some((e) => e.text.includes('Amsterdam')));
});

test('opening a route costs money and rejects duplicates / locked cities', () => {
  const s = createState(1);
  act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  assert.equal(s.cash, CONFIG.economy.startCash - CONFIG.economy.routeOpenCost);
  assert.equal(applyAction(s, { type: 'openRoute', a: 'PAR', b: 'LON' }).ok, false);
  assert.equal(applyAction(s, { type: 'openRoute', a: 'LON', b: 'LON' }).ok, false);
  assert.equal(applyAction(s, { type: 'openRoute', a: 'LON', b: 'IST' }).ok, false);
});

test('cannot buy what you cannot afford', () => {
  const s = createState(1);
  s.cash = CONFIG.planes.narrow.price - 1;
  const r = applyAction(s, { type: 'buyPlane', planeType: 'narrow' });
  assert.equal(r.ok, false);
  assert.ok(r.reason.includes('Geld'));
  assert.equal(s.planes.length, 0);
});

test('passengers only spawn for connected destinations, deterministically by seed', () => {
  const make = () => {
    const s = createState(42);
    act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
    runDays(s, 3);
    return s;
  };
  const a = make();
  const b = make();
  assert.deepEqual(a.airports, b.airports);
  assert.ok(waitingTotal(a.airports.LON) > 0);
  assert.ok(a.airports.LON.waiting.every((w) => w.dest === 'PAR'));
  assert.equal(waitingTotal(a.airports.BER), 0);
});

test('bigger and closer city pairs have more demand', () => {
  const s = createState(1);
  assert.ok(weeklyDemand(s, 'LON', 'PAR') > weeklyDemand(s, 'LON', 'STO'));
  assert.ok(weeklyDemand(s, 'LON', 'PAR') > weeklyDemand(s, 'LON', 'ROM'));
});

test('plane boards waiting passengers, flies, unloads and earns the fare', () => {
  const s = createState(3);
  const { routeId } = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  runDays(s, 2); // let passengers gather first
  act(s, { type: 'addPlane', routeId });
  const plane = s.planes[0];
  const from = plane.from;
  const to = plane.to;
  const waitingBefore = waitingTotal(s.airports[from]);
  // Run until the plane is in the air.
  while (plane.mode !== 'air') step(s, DT);
  const boarded = plane.load.reduce((n, l) => n + l.n, 0);
  assert.ok(boarded > 0 && boarded <= CONFIG.planes.narrow.seats);
  assert.ok(waitingTotal(s.airports[from]) < waitingBefore + 1);
  const cashBefore = s.cash;
  const delivered = s.stats.delivered;
  while (plane.mode === 'air') step(s, DT);
  assert.equal(plane.from, to);
  assert.equal(s.stats.delivered - delivered, boarded);
  assert.equal(s.cash - cashBefore, boarded * fare(distanceKm('LON', 'PAR')));
});

test('fuel is charged per departure, fixed costs at the end of the week', () => {
  const s = createState(5);
  const { routeId } = act(s, { type: 'addPlane', routeId: act(s, { type: 'openRoute', a: 'LON', b: 'MAD' }).routeId });
  void routeId;
  s.week.revenue = 0;
  const before = s.cash;
  weekSettlement(s);
  const E = CONFIG.economy;
  assert.equal(before - s.cash, E.overheadPerWeek + E.slotFeePerWeek + CONFIG.planes.narrow.maintenancePerWeek);
  assert.ok(s.lastWeek.profit < 0);
});

test('full terminal: passengers are turned away, reputation suffers only after the grace period', () => {
  const s = createState(9);
  act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  s.airports.LON.waiting.push({ dest: 'PAR', from: 'LON', n: capacity('LON'), day: 0 });
  const rep = s.reputation;
  runDays(s, 1);
  assert.ok(s.airports.LON.full);
  assert.ok(s.stats.rejected > 0);
  assert.equal(s.reputation, rep, 'no penalty while the warning ring is still closing');
  assert.ok(s.airports.LON.overload > 0);
  runDays(s, CONFIG.airports.overloadGraceDays + 1);
  assert.ok(overloaded(s.airports.LON));
  assert.ok(s.reputation < rep);
});

test('overload timer drains again once the terminal has room', () => {
  const s = createState(9);
  act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  s.airports.LON.waiting.push({ dest: 'PAR', from: 'LON', n: capacity('LON'), day: 0 });
  runDays(s, 2);
  const before = s.airports.LON.overload;
  s.airports.LON.waiting = [];
  runDays(s, 1);
  assert.ok(s.airports.LON.overload < before);
});

test('passengers give up after their patience runs out', () => {
  const s = createState(9);
  act(s, { type: 'openRoute', a: 'STO', b: 'ROM' });
  runDays(s, CONFIG.demand.patienceDays + 2);
  assert.ok(s.stats.gaveUp > 0);
});

test('moving a plane to the hangar and selling it', () => {
  const s = createState(1);
  const { routeId } = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  act(s, { type: 'addPlane', routeId });
  act(s, { type: 'unassignPlane', routeId });
  assert.equal(s.planes[0].route, null);
  const cash = s.cash;
  act(s, { type: 'sellPlane' });
  assert.equal(s.planes.length, 0);
  assert.equal(s.cash - cash, Math.round(CONFIG.planes.narrow.price * CONFIG.fleet.depreciation.newResale));
});

test('closing a route parks its planes', () => {
  const s = createState(1);
  const { routeId } = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  act(s, { type: 'addPlane', routeId });
  runDays(s, 1);
  act(s, { type: 'closeRoute', routeId });
  assert.equal(s.routes.length, 0);
  assert.equal(s.planes[0].route, null);
  runDays(s, 2); // must not crash with parked planes
});

test('bankrupt after two week-ends with negative cash', () => {
  const s = createState(1);
  s.cash = 10_000;
  runDays(s, 14);
  assert.equal(isOver(s), true);
  assert.equal(s.over.reason, 'bankrupt');
  assert.equal(applyAction(s, { type: 'buyPlane' }).ok, false);
});

test('simulation: without routes the airline fails (game over)', () => {
  const s = createState(1);
  runDays(s, 7 * 20);
  assert.equal(isOver(s), true);
  assert.equal(s.over.reason, 'reputation');
});

test('simulation: a sensible network survives 8 weeks and grows', () => {
  for (const seed of [1, 2, 3]) {
    const s = playBot({ routes: [['LON', 'PAR'], ['LON', 'MAD'], ['PAR', 'ROM']], days: 56, seed });
    assert.equal(isOver(s), false, `seed ${seed}`);
    assert.ok(s.cash > 0);
    assert.ok(s.reputation > CONFIG.reputation.start, `Reputation ${s.reputation}`);
    assert.ok(s.stats.delivered > 3000);
  }
});

test('simulation: an expanding airline keeps reputation higher than a passive one after a year', () => {
  const routes = [['LON', 'PAR'], ['LON', 'MAD'], ['PAR', 'ROM']];
  const active = playBot({ routes, days: 364 });
  const passive = playBot({ routes, days: 364, expand: false });
  assert.ok(active.reputation > passive.reputation + 15, `${active.reputation} vs ${passive.reputation}`);
  assert.ok(active.stats.delivered > passive.stats.delivered);
});

test('save roundtrip mid-game keeps everything', () => {
  const s = playBot({ routes: [['LON', 'PAR']], days: 10 });
  assert.deepEqual(deserialize(serialize(s)), s);
});

test('foundation save (v1) migrates to a fresh game', () => {
  const old = { saveVersion: 1, seed: 77, rng: 5, tick: 10, time: 0.5, world: { cols: 32, rows: 22 }, markers: [{ col: 1, row: 2 }] };
  const s = deserialize(JSON.stringify(old));
  assert.equal(s.seed, 77);
  assert.equal(s.unlocked.length, 6);
  assert.equal(s.markers, undefined);
});
