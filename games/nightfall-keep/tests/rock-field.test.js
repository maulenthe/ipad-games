// NK-187 (3.0 Punkt 2/6): rock fields grow with tongues and bays; building, paths and the picture share the same edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { checkGround, groundAt, rockGap, rockReach, terrainOf } from '../src/sim/terrain.js';
import { blockedAt } from '../src/sim/detour.js';
import { rockField } from '../src/landscape.js';
import { TEXT } from '../src/texts.js';

const TAU = Math.PI * 2;
const ring = (k) => Array.from({ length: 72 }, (_, i) => rockReach(k, i / 72 * TAU));

test('rock field: never past the old circle, clearly not a disc', () => {
  const L = CONFIG.map.rockLobes;
  let n = 0;
  for (const { terrain } of Object.values(CONFIG.campaigns)) {
    for (const k of terrain?.rocks ?? []) {
      const reach = ring(k);
      for (const d of reach) assert.ok(d <= k[2] + 1e-9 && d >= k[2] * (1 - L.depth) - 1e-9, `${k} ${d}`);
      assert.ok(Math.max(...reach) / Math.min(...reach) > 1.2, `rock ${k} still looks like a disc`);
      n++;
    }
  }
  assert.ok(n >= 30);
});

test('rock field: ground, mason need and paths follow the grown edge', () => {
  const state = createState(1, 'normal', 'graupass');
  const T = terrainOf(state);
  const k = T.rocks[0];
  let a = 0;
  for (let i = 0; i < 144; i++) if (rockReach(k, i / 144 * TAU) < rockReach(k, a)) a = i / 144 * TAU;
  const at = (d) => [k[0] + Math.cos(a) * d, k[1] + Math.sin(a) * d];
  const [bx, by] = at((rockReach(k, a) + k[2]) / 2); // in a bay: inside the old circle, outside the field
  const [ix, iy] = at(rockReach(k, a) * 0.5);
  assert.notEqual(groundAt(T, bx, by), 'rock');
  assert.equal(groundAt(T, ix, iy), 'rock');
  assert.ok(rockGap([k], bx, by) > 0 && rockGap([k], ix, iy) < 0);
  assert.equal(blockedAt(T, [], ix, iy), true);
  assert.equal(checkGround(state, T, 'house', ix, iy), TEXT.no.rocks);
  // The mason measures his reach to the field's edge, not to the old circle.
  const far = rockReach(k, a) + T.nearRadius + 6;
  const [mx, my] = at(far);
  assert.match(checkGround(state, T, 'mason', mx, my) ?? '', /braucht einen Platz an den Felsen/);
});

test('rock field: stones lie inside the field, big ones in the middle', () => {
  for (const { terrain } of Object.values(CONFIG.campaigns)) {
    (terrain?.rocks ?? []).forEach((k, i) => {
      const stones = rockField(k, i);
      for (const [x, y] of stones) assert.ok(rockGap([k], x, y) < 0, `${k}: stone at ${x},${y} outside`);
      const sizes = stones.map((s) => s[2]);
      assert.ok(Math.max(...sizes) >= k[2] * 0.3, `${k}: a big stone in the field`);
      for (let j = 1; j < stones.length; j++) assert.ok(stones[j][1] >= stones[j - 1][1], 'back to front');
    });
  }
});
