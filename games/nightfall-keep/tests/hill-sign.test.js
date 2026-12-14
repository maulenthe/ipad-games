// NK-141 (QA 14.12.): a free hill in reach shows the tower's range bonus until a tower stands on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { freeHills, terrainOf, buildRadius } from '../src/sim/terrain.js';
import { place } from './helpers.js';

test('free hills: only hills in reach, and a tower on a hill takes its sign away', () => {
  const state = createState(1, 'normal', 'summit');
  state.gold = 9999;
  const T = terrainOf(state);
  const before = freeHills(state);
  assert.ok(before.length > 0, 'the summit has free hills in reach');
  for (const [x, y, r] of before) assert.ok(Math.hypot(x, y) - r < buildRadius(state));
  const far = T.hills.filter(([x, y, r]) => Math.hypot(x, y) - r >= buildRadius(state));
  for (const h of far) assert.ok(!before.includes(h), 'a hill out of reach has no sign');
  const [hx, hy, hr] = before[0];
  const tower = place(state, 'archer', { x: hx, y: hy });
  assert.ok(tower && Math.hypot(tower.x - hx, tower.y - hy) < hr, 'the tower stands on the hill');
  assert.equal(freeHills(state).length, before.length - 1);
  assert.ok(!freeHills(state).some(([x, y]) => x === hx && y === hy));
});
