// NK-144: the moor's bog pools (ground rule) and its cover (render-only spots, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { checkGround, distToPolyline, groundAt, oreGap, oreReach, poolGap, poolReach, terrainOf } from '../src/sim/terrain.js';
import { blockedAt } from '../src/sim/detour.js';
import { rallyReason } from '../src/sim/actions.js';
import { moorOutside, moorSpots } from '../src/moor.js';

const state = createState(1, 'normal', 'moor');
const T = terrainOf(state);
const roads = T.roads.map((r) => r.pts);

test('moor: nobody builds in a bog pool or right at its edge', () => {
  const [x, y] = T.pools[0];
  const e = poolReach(T.pools[0], -Math.PI / 2); // the shore straight up
  assert.equal(groundAt(T, x, y), 'water');
  assert.equal(checkGround(state, T, 'house', x, y), 'Hier ist ein Moortümpel.');
  assert.equal(checkGround(state, T, 'house', x, y - e - T.footprint / 2), 'Zu nah am Tümpel.');
  assert.equal(checkGround(state, T, 'house', x, y - e - T.footprint - 6), null);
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

test('NK-188: a pool has coves and tongues – building, paths and troops all follow the same shore', () => {
  for (const p of T.pools) {
    const [x, y, r] = p;
    const reach = Array.from({ length: 72 }, (_, k) => poolReach(p, k / 72 * Math.PI * 2));
    assert.ok(Math.max(...reach) <= r + 1e-9 && Math.min(...reach) >= r * (1 - CONFIG.map.poolLobes.depth) - 1e-9);
    assert.ok(Math.max(...reach) - Math.min(...reach) > r * 0.2, `pool ${x},${y} is no disc`);
    // The deepest cove: inside the old circle, but dry ground now.
    const k = reach.indexOf(Math.min(...reach)); const a = k / 72 * Math.PI * 2;
    const inner = reach[k] - 3; const cove = (reach[k] + r) / 2;
    const [ix, iy] = [x + Math.cos(a) * inner, y + Math.sin(a) * inner];
    const [cx, cy] = [x + Math.cos(a) * cove, y + Math.sin(a) * cove];
    assert.equal(groundAt(T, ix, iy), 'water');
    assert.equal(blockedAt(T, [], ix, iy), true);
    assert.ok(poolGap(T.pools, ix, iy) < 0 && poolGap(T.pools, cx, cy) > 0);
    if (groundAt(T, cx, cy) === 'meadow') assert.equal(blockedAt(T, [], cx, cy), false, `cove ${x},${y} is walkable`);
  }
});

test('NK-188: a gold vein runs long like a seam; the mine rule and the house rule follow its edge', () => {
  const hold = createState(1, 'normal', 'citadel');
  const H = terrainOf(hold);
  const o = H.ore[0]; const [x, y, r] = o;
  const reach = Array.from({ length: 72 }, (_, k) => oreReach(o, k / 72 * Math.PI * 2));
  assert.ok(Math.max(...reach) <= r + 1e-9 && Math.max(...reach) - Math.min(...reach) > r * 0.3);
  const k = reach.indexOf(Math.min(...reach)); const a = k / 72 * Math.PI * 2;
  const near = (d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
  assert.match(checkGround(hold, H, 'house', ...near(reach[k] - 2)) ?? '', /Goldader/);
  assert.ok(oreGap(H.ore, ...near(r - 1)) > 0, 'the old circle edge is beside the vein now');
  assert.doesNotMatch(checkGround(hold, H, 'mine', ...near(reach[k] + 40)) ?? '', /Goldader/);
});
