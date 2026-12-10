// NK-086: sample legal farm sites on every campaign map before considering a forest-edge bonus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { inspectSite } from '../src/sim/placement.js';
import { groundAt, siteBonus } from '../src/sim/terrain.js';

test('each campaign has legal farm sites both with and without the meadow bonus', () => {
  for (const [id, map] of Object.entries(CONFIG.campaigns)) {
    const state = createState(1, 'normal', id);
    const terrain = map.terrain;
    let bonus = 0;
    let ordinary = 0;
    for (let x = -terrain.buildRadius; x <= terrain.buildRadius; x += 20) {
      for (let y = -terrain.buildRadius; y <= terrain.buildRadius; y += 20) {
        if (!inspectSite(state, 'farm', x, y).site) continue;
        assert.notEqual(groundAt(terrain, x, y), 'forest', `${id}: farm in forest`);
        if (siteBonus(terrain, 'farm', x, y).active) bonus++;
        else ordinary++;
      }
    }
    assert.ok(bonus > 0, `${id}: no legal meadow bonus site on the sample grid`);
    assert.ok(ordinary > 0, `${id}: no legal ordinary farm site on the sample grid`);
  }
});
