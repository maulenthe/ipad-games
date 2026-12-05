// Endless bot "grow" (tests/grow.js): the cover score that picks tower tiles. The bot itself is measured with
// `node tests/endless-margins.mjs <map> 100 grow` (too slow for npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMap } from '../src/sim/map.js';
import { coverScore } from './grow.js';

test('grow: a tile next to the path covers route, a far corner none', () => {
  const map = getMap('frostsee');
  const [x, y] = map.routes[0].pts[1]; // corner (31.5, 3.5)
  assert.ok(coverScore(map, 'crossbow', Math.floor(x) - 1, Math.floor(y) + 1) > 0);
  assert.equal(coverScore(map, 'crossbow', 39, 25), 0);
});

test('grow: later route parts weigh more (a player guards the HQ end)', () => {
  const map = getMap('frostsee');
  const pts = map.routes[0].pts;
  const v = ([px, py]) => coverScore(map, 'crossbow', Math.floor(px), Math.floor(py));
  assert.ok(v(pts[pts.length - 1]) > v(pts[0]));
});

test('grow: flak scores the air route, a mortar never does', () => {
  const map = getMap('frostsee');
  const [x, y] = map.air.pts[0];
  const col = Math.floor(x);
  const row = Math.floor(y);
  assert.ok(coverScore(map, 'flak', col, row) > 0);
  const far = map.routes.every((r) => r.pts.every(([px, py]) => Math.hypot(px - x, py - y) > 6));
  if (far) assert.equal(coverScore(map, 'mortar', col, row), 0);
});
