import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createNewGame, SAVE_VERSION, step } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { act, DT } from './helpers.js';

function play(seed, active) {
  const state = createNewGame('network', seed);
  if (active) for (const [a, b] of [['BER', 'PAR'], ['LON', 'PAR']]) {
    const { routeId } = act(state, { type: 'openRoute', a, b });
    act(state, { type: 'addPlane', routeId, planeType: 'narrow' });
    act(state, { type: 'setPriceTier', routeId, tier: 'premium' });
  }
  const maxTicks = Math.ceil(30 * 60 / DT);
  while (!state.over && state.tick < maxTicks) step(state, DT);
  return state;
}

test('Europanetz wins in 20–30 minutes with a sustainable network and idle play loses', () => {
  for (const seed of [3, 17, 31]) {
    const strong = play(seed, true);
    assert.equal(strong.over?.reason, 'scenario', 'seed ' + seed);
    assert.ok(strong.over.stars >= 2, 'seed ' + seed + ': ' + strong.stats.delivered);
    assert.ok(strong.cash > 0);
    assert.ok(strong.tick * DT >= 20 * 60 && strong.tick * DT <= 30 * 60);
    const idle = play(seed, false);
    assert.equal(idle.over?.reason, 'reputation');
    assert.equal(idle.stats.delivered, 0);
    assert.ok(idle.day < CONFIG.scenarios.network.days);
  }
});

test('legacy short scenarios and new Europanetz saves retain their own mode', () => {
  const legacy = createNewGame('scenario', 1);
  legacy.saveVersion = 10;
  const restored = deserialize(serialize(legacy));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.mode, 'scenario');
  assert.deepEqual(restored.unlocked, CONFIG.scenario.cities);
  const network = createNewGame('network', 1);
  assert.deepEqual(deserialize(serialize(network)), network);
});
