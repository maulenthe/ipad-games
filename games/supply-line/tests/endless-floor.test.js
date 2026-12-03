import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { waveCount, waveGroups, waveStrength } from '../src/sim/waves.js';

test('first endless wave is at least as strong and populous as the map boss', () => {
  for (const mapId of Object.keys(CONFIG.maps)) {
    const state = { mapId, rules: 'campaign' };
    const last = waveCount(state);
    const count = (wave) => waveGroups(wave, state).reduce((n, group) => n + group.count, 0);
    assert.ok(waveStrength(last + 1, state) >= waveStrength(last, state) - 1e-8, mapId);
    assert.ok(count(last + 1) >= count(last), mapId);
    for (let wave = last + 2; wave <= last + 12; wave++)
      assert.ok(waveStrength(wave, state) > waveStrength(wave - 1, state), `${mapId} wave ${wave}`);
  }
});
