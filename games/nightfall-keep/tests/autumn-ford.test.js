// NK-149: Steinkrone's autumn leaves and Weidenfurt's willows and ford (render-only, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf, groundAt, distToPolyline, roadCrossings } from '../src/sim/terrain.js';
import { autumnOutside, leafSpots } from '../src/autumn.js';
import { willowSpots } from '../src/ford.js';

const roadsOf = (state) => state.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
const inFirstPicture = ([x, y]) => Math.abs(x) < 590 && Math.abs(y) < 410;

test('NK-149: Steinkrone has leaf carpets at forest, hill and rock, loose leaves, and heaps only beyond the village – never on a road or the water', () => {
  const state = createState(1, 'normal', 'citadel');
  const T = terrainOf(state);
  assert.equal(T.look, 'autumn');
  const roads = roadsOf(state);
  const { carpets, loose, heaps } = leafSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(carpets.length > 15 && loose.length > 100 && heaps.length > 3, `${carpets.length}/${loose.length}/${heaps.length}`);
  for (const [x, y] of [...carpets, ...loose, ...heaps]) {
    assert.ok(['meadow', 'hill'].includes(groundAt(T, x, y)), 'on open ground');
    assert.ok(roads.every((r) => distToPolyline(r, x, y) > 15), 'off the road');
  }
  // A carpet lies where the wind piles leaves: on the rim of a forest, at the foot of a hill, beside a rock.
  for (const [x, y] of carpets) {
    assert.ok([...T.forests, ...T.hills, ...T.rocks].some(([fx, fy, r]) => Math.hypot(x - fx, y - fy) < r + 30), 'next to a forest, hill or rock');
  }
  for (const [x, y] of heaps) assert.ok(Math.hypot(x, y) > autumnOutside(T), 'heaps never under the village');
  assert.ok(carpets.filter(inFirstPicture).length >= 8 && loose.filter(inFirstPicture).length >= 100, 'the first picture shows leaves');
});

test('NK-149: Weidenfurt crosses its river on a ford, and willows stand on both banks, never in the water or on a road', () => {
  const state = createState(1, 'normal', 'ford');
  const T = terrainOf(state);
  assert.equal(T.look, 'ford');
  const roads = roadsOf(state);
  const fords = roadCrossings(T.river.pts, roads);
  assert.ok(fords.length >= 1, 'the Furtweg crosses the river');
  assert.ok(fords.every(([x, y]) => inFirstPicture([x, y])), 'the ford is in the first picture');
  const willows = willowSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(willows.length > 15, `${willows.length} willows`);
  const sides = new Set();
  for (const [x, y] of willows) {
    assert.notEqual(groundAt(T, x, y), 'water');
    const d = distToPolyline(T.river.pts, x, y);
    assert.ok(d < T.river.width / 2 + 40, 'on the bank');
    assert.ok(roads.every((r) => distToPolyline(r, x, y) > 40), 'off the road and the ford');
    sides.add(Math.sign(x - 170));
  }
  assert.equal(sides.size, 2, 'both banks');
  assert.ok(willows.filter(inFirstPicture).length >= 4, 'the first picture shows willows');
  // Back to front, so a front willow covers the one behind it.
  assert.deepEqual(willows.map(([, y]) => y), willows.map(([, y]) => y).sort((a, b) => a - b));
});

test('NK-149: other maps keep their bridge (one crossing per road on Kronland)', () => {
  const state = createState(1, 'normal', 'short');
  const T = terrainOf(state);
  assert.notEqual(T.look, 'ford');
  assert.ok(roadCrossings(T.river.pts, roadsOf(state)).length >= 1);
});
