import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceOnSlopes } from '../src/sim/slope.js';
import { createState } from '../src/sim/state.js';
import { stepCarriers } from '../src/sim/logistics.js';
import { THEME } from '../src/theme.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
test('carriers slow only on the slope, including when crossing its edges in one tick', () => {
  const path = [0, 1, 10, 1];
  const slope = [[2, 0, 3, 2]];
  near(advanceOnSlopes(path, 0, 4, slope, 0.6), 3.2);
  near(advanceOnSlopes(path, 0, 8, slope, 0.6), 6);
  near(advanceOnSlopes(path, 0, 20, slope, 0.6), 10);
  near(advanceOnSlopes(path, 0, 4, [], 0.6), 4);
});
test('overlapping slopes do not stack, and multi-segment movement remains continuous', () => {
  const path = [0, 1, 4, 1, 4, 5];
  const slopes = [[2, 0, 3, 3], [3, 0, 2, 3]];
  near(advanceOnSlopes(path, 1, 4, slopes, 0.5), 3.5);
  near(advanceOnSlopes(path, 1, 9, slopes, 0.5), 6);
  near(advanceOnSlopes(path, 8, 1, slopes, 0.5), 8);
});
test('diagonal, boundary and empty movement have stable results', () => {
  const path = [0, 0, 4, 4];
  near(advanceOnSlopes(path, 0, Math.SQRT2 * 3, [[1, 1, 2, 2]], 0.5), Math.SQRT2 * 2);
  near(advanceOnSlopes(path, 1, 0, [[1, 1, 2, 2]], 0.6), 1);
});

test('game simulation slows carriers on Bergpass while other maps stay unchanged', () => {
  for (const [mapId, expected] of [['bergpass', 0.8], ['kohlental', 1]]) {
    const state = createState(1, mapId, 'normal', 'campaign');
    state.carriers = [{ pts: [9.5, 8, 14.5, 8], d: 0, len: 5, to: -1, good: 'wood' }];
    stepCarriers(state, 1 / 6);
    near(state.carriers[0].d, expected);
  }
});

test('mountain contours use their own biome definition and the Art Bible colour', () => {
  assert.notEqual(THEME.biomes.mountain, THEME.biomes.coast);
  assert.equal(THEME.biomes.mountain.contour, 'rgba(232,239,233,0.07)');
  assert.equal(THEME.biomes.coast.contour, undefined);
});
