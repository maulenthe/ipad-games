// NK-170 (Art 15.12.): calm meadow – grass clumps along the edges, few on open grass, flowers in patches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { groundAt, terrainOf } from '../src/sim/terrain.js';
import { edgeGap, meadowSpots } from '../src/landscape.js';

const M = THEME.meadowCalm;

for (const map of Object.keys(CONFIG.campaigns)) {
  test(`meadow ${map}: 70 % of the clumps at edges, open grass at most one per cell, flowers in patches`, () => {
    const state = createState(1, 'normal', map);
    const T = terrainOf(state);
    const roads = state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
    const { tufts, dirt, flowers } = meadowSpots(T, roads, T.buildRadius * 2.4, true);
    assert.ok(tufts.length > 100, `${map}: ${tufts.length} clumps`);
    assert.ok(dirt.length > 0);
    const open = tufts.filter(([x, y]) => edgeGap(T, roads, x, y) >= M.band);
    assert.ok(1 - open.length / tufts.length >= M.edgeShare - 0.01, `${map}: ${open.length}/${tufts.length} on open grass`);
    const cells = new Set(open.map(([x, y]) => `${Math.floor(x / M.cell)},${Math.floor(y / M.cell)}`));
    assert.equal(cells.size, open.length, `${map}: two clumps in one open cell`);
    assert.ok(tufts.every(([x, y]) => groundAt(T, x, y) === 'meadow'), `${map}: clump on a hilltop, wood or water`);
    // Flowers: 6–12 blossoms per patch; about 3–5 patches in the day view around the keep.
    const inView = flowers.filter(([x, y]) => Math.abs(x) < 650 && Math.abs(y) < 450).length;
    assert.ok(inView >= 3 * M.blossoms[0] && inView <= 6 * M.blossoms[1], `${map}: ${inView} blossoms in view`);
  });
}

test('meadow: deterministic – same map, same picture', () => {
  const state = createState(1, 'normal', 'graupass');
  const T = terrainOf(state);
  const roads = state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
  assert.deepEqual(meadowSpots(T, roads, 800, true), meadowSpots(T, roads, 800, true));
});
