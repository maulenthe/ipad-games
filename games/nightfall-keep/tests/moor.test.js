// NK-144: the moor's bog pools (ground rule) and its cover (render-only spots, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { checkGround, distToPolyline, groundAt, terrainOf } from '../src/sim/terrain.js';
import { blockedAt } from '../src/sim/detour.js';
import { rallyReason } from '../src/sim/actions.js';
import { moorOutside, moorSpots } from '../src/moor.js';

const state = createState(1, 'normal', 'moor');
const T = terrainOf(state);
const roads = T.roads.map((r) => r.pts);

test('moor: nobody builds in a bog pool or right at its edge', () => {
  const [x, y, r] = T.pools[0];
  assert.equal(groundAt(T, x, y), 'water');
  assert.equal(checkGround(state, T, 'house', x, y), 'Hier ist ein Moortümpel.');
  assert.equal(checkGround(state, T, 'house', x, y - r - T.footprint / 2), 'Zu nah am Tümpel.');
  assert.equal(checkGround(state, T, 'house', x, y - r - T.footprint - 6), null);
});

test('moor: enemies walk round a pool and troops do not stand in it', () => {
  const [x, y] = T.pools[0];
  assert.equal(blockedAt(T, [], x, y), true);
  const barracks = { x: x + 40, y };
  assert.equal(rallyReason(state, barracks, x, y), 'Truppen brauchen offenen Boden.');
});

test('moor: every pool lies clear of roads, river, forests, rocks, hills, the keep and the start buildings', () => {
  const edge = (list, x, y) => Math.min(...list.map(([cx, cy, r]) => Math.hypot(x - cx, y - cy) - r));
  for (const [x, y, r] of T.pools) {
    const at = `pool ${x},${y}`;
    for (const road of roads) assert.ok(distToPolyline(road, x, y) > r + T.roadClearance - 10, at);
    assert.ok(distToPolyline(T.river.pts, x, y) > r + T.river.width / 2, at);
    for (const list of [T.forests, T.rocks, T.hills]) assert.ok(edge(list, x, y) > r, at);
    assert.ok(Math.hypot(x, y) > r + CONFIG.map.castle.radius + T.footprint, at);
    for (const s of CONFIG.campaigns.moor.start) assert.ok(Math.hypot(s.x - x, s.y - y) > r + T.footprint, at);
  }
  // Most of the village ground stays dry: at most two small pools inside the first build radius.
  const inside = T.pools.filter(([x, y]) => Math.hypot(x, y) < T.buildRadius);
  assert.ok(inside.length <= 2 && inside.every(([, , r]) => r <= 32));
});

test('moor: reeds grow at the pools, snags only beyond the village ground, nothing on a road', () => {
  const spots = moorSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(spots.reeds.length > T.pools.length * 3);
  assert.ok(spots.lilies.length > 0 && spots.cotton.length > 50 && spots.tussocks.length > 30 && spots.snags.length > 3);
  for (const [x, y] of spots.reeds) {
    assert.ok(T.pools.some(([px, py, r]) => Math.hypot(x - px, y - py) <= r + 1));
  }
  for (const [x, y] of spots.snags) assert.ok(Math.hypot(x, y) > moorOutside(T));
  for (const list of [spots.cotton, spots.tussocks, spots.snags]) {
    for (const [x, y] of list) assert.ok(roads.every((road) => distToPolyline(road, x, y) >= 26), `${x},${y}`);
  }
});

test('moor: the other maps have no pools', () => {
  for (const id of Object.keys(CONFIG.campaigns)) if (id !== 'moor') assert.equal(CONFIG.campaigns[id].terrain?.pools, undefined, id);
});
