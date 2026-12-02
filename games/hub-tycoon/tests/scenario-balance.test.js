import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createNewGame, SAVE_VERSION, step } from '../src/sim/state.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { bankruptcyWarning } from '../src/sim/finance.js';
import { act, DT } from './helpers.js';

const NETWORKS = {
  network: [['BER', 'LON'], ['LON', 'PAR'], ['BER', 'PAR']],
  alpine: [['BER', 'ZRH'], ['BER', 'VIE'], ['VIE', 'ROM']],
};

function play(mode, seed, profile, active, leased = false) {
  const state = createNewGame(mode, seed, profile);
  const legs = NETWORKS[mode];
  const routeIds = [];
  let chosen = 0;
  const { secondsPerMinute } = CONFIG.scenarioOpening;
  const maxTicks = Math.ceil(30 * secondsPerMinute / DT);
  while (!state.over && state.tick < maxTicks) {
    if (active && chosen <= legs.length && state.tick * DT >= chosen * secondsPerMinute) {
      if (chosen === legs.length) {
        act(state, { type: 'addPlane', routeId: routeIds[0], planeType: 'narrow' });
      } else {
        const [a, b] = legs[chosen];
        const { routeId } = act(state, { type: 'openRoute', a, b });
        routeIds.push(routeId);
        act(state, { type: 'addPlane', routeId, planeType: chosen === 0 ? 'turboprop' : 'narrow', leased: leased && chosen === 1 });
        if (mode === 'alpine' && chosen === 1) {
          act(state, { type: 'setPriceTier', routeId: routeIds[0], tier: 'low' });
        }
        if (mode === 'alpine' && chosen > 0 && profile === 'premium') {
          act(state, { type: 'setPriceTier', routeId, tier: 'low' });
        }
      }
      chosen += 1;
    }
    const lastDay = state.lastDay;
    step(state, DT);
    if (active && mode === 'network' && state.lastDay !== lastDay) {
      assert.equal(bankruptcyWarning(state), null, `${profile}, seed ${seed}, day ${state.lastDay}`);
    }
  }
  return state;
}

test('Europanetz and Alpenkreuz reward a staged network in both profiles and idle play loses', () => {
  for (const mode of Object.keys(NETWORKS)) {
    for (const seed of [3, 17, 31]) {
      const stars = new Set();
      for (const profile of ['lowCost', 'premium']) {
        const strong = play(mode, seed, profile, true);
        const label = mode + ' · ' + profile + ' · ' + seed;
        assert.equal(strong.over?.reason, 'scenario', label);
        assert.ok(strong.over.stars >= 2, label + ': ' + strong.stats.delivered);
        stars.add(strong.over.stars);
        assert.ok(strong.cash > 0, label);
        assert.equal(Boolean(strong.competition), mode === 'alpine', label);
        assert.ok(strong.tick * DT >= 20 * 60 && strong.tick * DT <= 30 * 60, label);
      }
      if (mode === 'network') assert.equal(stars.size, 1, `both profiles earn the same stars at seed ${seed}`);
      const idle = play(mode, seed, 'lowCost', false);
      assert.equal(idle.over?.reason, 'reputation');
      assert.equal(idle.stats.delivered, 0);
      assert.equal(idle.competition, null);
      assert.ok(idle.tick * DT >= 5 * 60, 'opening grace precedes the loss');
      assert.ok(idle.day < idle.scenarioEndDay);
    }
  }
});

test('a selective leasing strategy in Alpenkreuz can win within 20–30 minutes', () => {
  for (const profile of ['lowCost', 'premium']) {
    for (const seed of [3, 17, 31]) {
      const result = play('alpine', seed, profile, true, true);
      const label = profile + ' · ' + seed;
      assert.equal(result.over?.reason, 'scenario', label);
      assert.ok(result.over.stars >= 2, label);
      assert.ok(result.cash > 0, label);
      assert.ok(result.tick * DT >= 20 * 60 && result.tick * DT <= 30 * 60, label);
      assert.ok(result.competition, label);
      assert.equal(result.planes.filter((plane) => plane.leased).length, 1);
      assert.ok(result.lastWeek.leasing > 0, label);
    }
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
