import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { weeklySlotFee } from '../src/sim/network-cost.js';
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
  assert.ok(active.state.planes.length >= 18 && active.state.planes.length <= 30);
  assert.ok(passive.state.routes.length === 1 && passive.state.unlocked.length < active.state.unlocked.length);
  assert.ok(reckless.state.over);
});
