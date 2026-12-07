// HT-002: price tiers per route and the monthly report.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, monthSettlement, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { weeklyDemand } from '../src/sim/demand.js';
import { fare } from '../src/sim/flights.js';
import { distanceKm } from '../src/sim/geo.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { DT, act, runDays } from './helpers.js';

test('one price rule: 10 % dearer means 10 % fewer passengers, and every ticket price is a round number', () => {
  const s = createState(1);
  const d = 1000;
  assert.equal(fare(d), 200);
  assert.equal(fare(d, 120), 240);
  const { min, max, step, normal } = CONFIG.pricing;
  const dn = weeklyDemand(s, 'LON', 'PAR');
  for (let price = min; price <= max; price += step) {
    assert.equal(fare(distanceKm('LON', 'PAR'), price) % CONFIG.economy.fareStep, 0);
    assert.ok(Math.abs(weeklyDemand(s, 'LON', 'PAR', price) / dn - (1 - (price - normal) / 100)) < 1e-9, String(price));
  }
});

test('setPrice validates its input', () => {
  const s = createState(1);
  const { routeId } = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  assert.equal(s.routes[0].price, 100);
  act(s, { type: 'setPrice', routeId, price: 140 });
  assert.equal(s.routes[0].price, 140);
  for (const price of ['gratis', 0, 145, 160, 60]) assert.equal(applyAction(s, { type: 'setPrice', routeId, price }).ok, false);
  assert.equal(applyAction(s, { type: 'setPrice', routeId: 999, price: 80 }).ok, false);
});

test('passengers pay the price that was active when they boarded', () => {
  const s = createState(3);
  const { routeId } = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  act(s, { type: 'setPrice', routeId, price: 140 });
  runDays(s, 2);
  act(s, { type: 'addPlane', routeId });
  const plane = s.planes[0];
  while (plane.mode !== 'air') step(s, DT);
  const boarded = plane.load.reduce((n, l) => n + l.n, 0);
  act(s, { type: 'setPrice', routeId, price: 80 }); // change mid-flight
  const cash = s.cash;
  while (plane.mode === 'air') step(s, DT);
  assert.equal(s.cash - cash, boarded * fare(distanceKm('LON', 'PAR'), 140));
});

test('a higher price earns more per passenger and every arrival counts the same for the service', () => {
  const fly = (price) => {
    const s = createState(4);
    const { routeId } = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
    act(s, { type: 'setPrice', routeId, price });
    runDays(s, 2);
    act(s, { type: 'addPlane', routeId });
    const plane = s.planes[0];
    while (plane.mode !== 'air') step(s, DT);
    const n = plane.load.reduce((k, l) => k + l.n, 0);
    const happy = s.service.happy;
    const cash = s.cash;
    while (plane.mode === 'air') step(s, DT);
    return { perPax: (s.cash - cash) / n, happyPerPax: (s.service.happy - happy) / n };
  };
  const low = fly(80);
  const premium = fly(140);
  assert.equal(low.happyPerPax, premium.happyPerPax);
  assert.ok(premium.perPax > low.perPax);
});

test('monthly report: totals add up and the weakest route is identifiable', () => {
  const s = createState(6);
  const r1 = act(s, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  const r2 = act(s, { type: 'openRoute', a: 'MAD', b: 'STO' }).routeId;
  act(s, { type: 'addPlane', routeId: r1 });
  act(s, { type: 'addPlane', routeId: r2 });
  const cash0 = s.cash;
  runDays(s, CONFIG.report.weeksPerMonth * CONFIG.time.daysPerWeek);
  const m = s.lastMonth;
  assert.ok(m, 'report exists after one month');
  assert.equal(m.no, 1);
  const t = m.totals;
  assert.equal(t.profit, t.revenue - t.fuel - t.maintenance - t.slots - t.overhead);
  assert.equal(s.cash - cash0, t.profit);
  // Route profits plus company overhead equal the total.
  const routeProfit = m.routes.reduce((n, r) => n + r.profit, 0);
  assert.equal(routeProfit - t.overhead, t.profit);
  const sorted = [...m.routes].sort((a, b) => a.profit - b.profit);
  assert.equal(sorted[0].a + sorted[0].b, 'MADSTO');
  assert.ok(sorted[0].profit < 0);
  assert.ok(sorted[1].profit > 0);
  for (const route of m.routes) {
    assert.ok(route.fixed > 0);
    assert.equal(route.costs, route.fuel + route.fixed);
    assert.equal(route.profit, route.revenue - route.fuel - route.fixed);
  }
  assert.ok(s.events.some((e) => e.text.startsWith('Wochenbilanz 1')));
});

test('save v3 (v0.2.0) migrates: routes get the normal price and month stats', () => {
  const s = createState(5);
  const { routeId } = applyAction(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  applyAction(s, { type: 'addPlane', routeId });
  const v3 = JSON.parse(serialize(s));
  v3.saveVersion = 3;
  delete v3.routes[0].price;
  delete v3.routes[0].month;
  delete v3.routes[0].week.fixed;
  delete v3.month; delete v3.lastMonth; delete v3.monthNo;
  const m = deserialize(JSON.stringify(v3));
  assert.equal(m.routes[0].price, 100);
  assert.equal(m.routes[0].week.flights, 0);
  assert.equal(m.routes[0].month.pax, 0);
  assert.equal(m.monthNo, 0);
  runDays(m, 8 * CONFIG.time.daysPerWeek); // must keep running
  assert.ok(m.lastMonth);
});

test('save v11 keeps historical route profit and combined cost until the next monthly close', () => {
  const s = createState(6);
  act(s, { type: 'addPlane', routeId: act(s, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId });
  runDays(s, CONFIG.report.weeksPerMonth * CONFIG.time.daysPerWeek);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 11;
  const route = old.lastMonth.routes[0];
  delete route.fuel;
  delete route.fixed;
  const migrated = deserialize(JSON.stringify(old));
  assert.deepEqual(migrated.lastMonth.routes[0], { ...route, fuel: null, fixed: null });
  monthSettlement(migrated);
  assert.equal(migrated.lastMonth.no, 2);
  assert.equal(typeof migrated.lastMonth.routes[0].fuel, 'number');
  assert.equal(typeof migrated.lastMonth.routes[0].fixed, 'number');
});
