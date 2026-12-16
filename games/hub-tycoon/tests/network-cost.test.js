import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { networkFeeRise, weeklySlotFee } from '../src/sim/network-cost.js';
import { createNewGame, createState } from '../src/sim/state.js';
import { routeOpeningCost } from '../src/sim/actions.js';
import { playMinutes } from './bots.js';

test('a growing free airline pays more for each route, campaigns keep their costs', () => {
  const state = createNewGame('free', 1);
  const { economy: e } = CONFIG;
  assert.equal(routeOpeningCost(state), e.starterRouteCost);
  state.routes = Array.from({ length: 5 }, () => ({}));
  assert.equal(weeklySlotFee(state), e.slotFeePerWeek + 2 * e.networkSlotStep);
  assert.equal(weeklySlotFee({ ...state, progress: null }), e.slotFeePerWeek);
  assert.equal(routeOpeningCost(createState(1)), e.routeOpenCost);
});

test('thirty-minute cash curve: active grows, passive stays small, overstretching fails', () => {
  const active = playMinutes({ strategy: 'active', seconds: 1800, seed: 1 });
  const passive = playMinutes({ strategy: 'passive', seconds: 3600, seed: 1 });
  const reckless = playMinutes({ strategy: 'overstretched', seconds: 600, seed: 1 });
  assert.equal(active.state.over, null);
  assert.equal(active.cashByMinute.length, 30);
  assert.ok(active.log.filter(a => a.type === 'openRoute' && a.t <= 300).length >= 3);
  // Fans from fulfilled wishes (v0.63.0) add travellers: 30 → 39 planes on seed 1; the cash stays tight.
  const planes = active.state.planes.length;
  assert.ok(planes >= 18 && planes <= 40, `planes: ${planes}`);
  assert.ok(passive.state.routes.length === 1 && passive.state.unlocked.length < active.state.unlocked.length);
  assert.ok(reckless.state.over);
});

test('the drag preview names the extra network costs of the next route', () => {
  const state = createNewGame('free', 1);
  const { economy: e } = CONFIG;
  state.routes = Array.from({ length: e.networkFreeRoutes - 1 }, () => ({}));
  assert.equal(networkFeeRise(state), 0, 'the free routes add no network costs');
  state.routes.push({});
  assert.equal(networkFeeRise(state), (e.networkFreeRoutes + 1) * e.networkSlotStep, 'every route pays one step more');
  const before = state.routes.length * weeklySlotFee(state);
  const after = (state.routes.length + 1) * weeklySlotFee({ ...state, routes: [...state.routes, {}] });
  assert.equal(after - before, e.slotFeePerWeek + networkFeeRise(state), 'own slot fee + rise = the whole new bill');
  assert.equal(networkFeeRise({ ...state, progress: null }), 0, 'campaigns keep their costs');
});

test('good growth keeps the daily profit, overstretching stays in the red', () => {
  const recent = run => run.profitByDay.slice(-4).reduce((sum, p) => sum + p, 0) / 4;
  const early = recent(playMinutes({ strategy: 'active', seconds: 600, seed: 1 }));
  const grown = playMinutes({ strategy: 'active', seconds: 2400, seed: 1 });
  assert.ok(grown.state.routes.length >= 20, 'the active airline grows wide');
  assert.ok(recent(grown) >= 0.6 * early, `40 min ${Math.round(recent(grown))} € vs 10 min ${Math.round(early)} €`);
  const reckless = playMinutes({ strategy: 'overstretched', seconds: 600, seed: 1 });
  assert.ok(recent(reckless) < 0, 'opening every route at once loses money');
});
