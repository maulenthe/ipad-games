// NK-145: Frostmark's own face – snow cover, wolf tracks and the frozen brook (render-only, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { distToPolyline, groundAt, terrainOf } from '../src/sim/terrain.js';
import { THEME } from '../src/theme.js';
import { frostOutside, frostSpots } from '../src/frost.js';
import { flowMarks } from '../src/water.js';

const state = createState(1, 'normal', 'frost');
const T = terrainOf(state);
const roads = T.roads.map((r) => r.pts);

test('frost: drifts lie on open snow, never on a road or the brook', () => {
  const { drifts } = frostSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(drifts.length > 20);
  for (const [x, y] of drifts) {
    assert.equal(groundAt(T, x, y), 'meadow');
    assert.ok(roads.every((road) => distToPolyline(road, x, y) >= THEME.frost.clearRoad), `${x},${y}`);
  }
});

test('frost: wolf tracks run only beyond the largest village ground', () => {
  const { tracks } = frostSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(tracks.length >= 3);
  for (const line of tracks) for (const [x, y] of line) assert.ok(Math.hypot(x, y) > frostOutside(T));
});

test('frost: the moving streaks stay in the open channel of the frozen brook', () => {
  const open = T.river.width * THEME.frost.channel / 2;
  const marks = flowMarks(T.river, state.paths.map((p) => p.pts));
  assert.ok(marks.length > 10);
  for (const m of marks) assert.ok(Math.abs(m.side * THEME.frost.channel) <= open);
});
