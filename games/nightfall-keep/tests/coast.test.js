// NK-140: the cliff coast (render-only profile, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { terrainOf, groundAt, checkGround } from '../src/sim/terrain.js';
import { coastProfile, at } from '../src/coast.js';
import { THEME } from '../src/theme.js';

const seaMaps = Object.keys(CONFIG.campaigns).filter((id) => CONFIG.campaigns[id].terrain?.river.sea);

test('there is a coast map', () => assert.ok(seaMaps.includes('cliff')));

test('coast: grass lip over the rock face over the water, and the normal points to the village', () => {
  for (const id of seaMaps) {
    const T = terrainOf(createState(1, 'normal', id));
    const { points } = coastProfile(T.river);
    for (const p of points) {
      assert.ok(p.shore <= p.foot && p.foot < p.lip, `${id}: shore ≤ foot < lip`);
      assert.ok(p.lip - p.foot >= 12, `${id}: the face is never flat`);
      const [lx, ly] = at(p, p.lip + 40); const [sx, sy] = at(p, 0);
      assert.ok(Math.hypot(lx, ly) < Math.hypot(sx, sy), `${id}: the land side faces the village`);
    }
  }
});

test('coast: what looks like sea or cliff is never a building site, what looks like land is never sea', () => {
  for (const id of seaMaps) {
    const state = createState(1, 'normal', id);
    const T = terrainOf(state);
    const { points } = coastProfile(T.river);
    for (const p of points) {
      assert.ok(checkGround(state, T, 'house', ...at(p, p.lip - 1)) !== null, `${id}: no house on the cliff face`);
      assert.equal(groundAt(T, ...at(p, p.shore - 1)), 'water', `${id}: the painted sea is water`);
      assert.ok(p.shore <= T.river.width / 2, `${id}: no sea painted on land`);
    }
  }
});

test('coast: two sand coves and sea stacks out in the water, apart from each other', () => {
  const T = terrainOf(createState(1, 'normal', 'cliff'));
  const { points, stacks } = coastProfile(T.river);
  const coves = points.filter((p, i) => p.cove > 0.95 && !(points[i - 1]?.cove > 0.95));
  assert.equal(coves.length, THEME.coast.coves.length);
  for (const p of coves) assert.ok(p.foot - p.shore > 40, 'a beach you can see');
  assert.equal(stacks.length, THEME.coast.stacks);
  for (const [x, y, r] of stacks) {
    assert.equal(groundAt(T, x, y), 'water');
    for (const [ox, oy, or] of stacks) if (ox !== x) assert.ok(Math.hypot(ox - x, oy - y) >= r + or);
  }
});
