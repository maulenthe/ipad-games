import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceOnSlopes } from '../src/sim/slope.js';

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
