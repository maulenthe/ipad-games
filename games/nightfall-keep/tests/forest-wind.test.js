// NK-136: the leaf trees near the village sway with the wind wave of the corn (render-only, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { THEME } from '../src/theme.js';
import { forestPlants, crownSway } from '../src/landscape.js';

const G = THEME.forest;

test('forest wind: only leaf trees near the village sway, weaker towards the edge', () => {
  const state = createState(1, 'normal', 'graupass');
  const T = terrainOf(state);
  const plants = forestPlants(state, T);
  const swaying = plants.filter(p => p[4] > 0);
  assert.ok(swaying.length > 30, 'Graupass has swaying trees near the village');
  assert.ok(swaying.length < plants.filter(p => p[3] === false).length, 'far trees stay in the static picture');
  for (const [x, y, , kind, sway] of swaying) {
    assert.equal(kind, false, 'pines and bushes do not sway');
    assert.ok(Math.hypot(x, y) < T.buildRadius * G.swayReach);
    assert.ok(sway <= 1);
  }
  const near = swaying.reduce((a, b) => (Math.hypot(a[0], a[1]) < Math.hypot(b[0], b[1]) ? a : b));
  const far = swaying.reduce((a, b) => (Math.hypot(a[0], a[1]) > Math.hypot(b[0], b[1]) ? a : b));
  assert.ok(near[4] > far[4]);
  assert.equal(forestPlants(state, T), plants, 'cached per terrain');
});

test('forest wind: no gust, no sway; a gust rolls across the map as a wave', () => {
  assert.equal(crownSway(100, 50, 16, 0, 3), 0);
  const max = THEME.village.wind.bend * 16 * G.sway;
  const xs = [0, 40, 80, 120, 160];
  const at = xs.map(x => crownSway(x, 0, 16, THEME.village.wind.bend, 2));
  for (const v of at) assert.ok(Math.abs(v) <= max + 1e-9);
  assert.ok(new Set(at.map(v => v.toFixed(3))).size > 1, 'neighbouring trees bend at different moments');
});
