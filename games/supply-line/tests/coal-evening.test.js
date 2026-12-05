// ART B4 Kohlerevier im Abendlicht (Art 05.12.): chapter I takes the winter recipe – warm tint in the network,
// lamp pools, a cool tone outside, the grid only in the light and a few coal heaps. Pixel arithmetic on the theme
// colours (canvas 'color' blend and 'lighter'), the heap choice on the real maps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { heapSpots } from '../src/render.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lstar = (c) => {
  const Y = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  return 116 * (Y > 0.008856 ? Math.cbrt(Y) : 7.787 * Y + 16 / 116) - 16;
};
const over = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);
const add = (a, b, k) => a.map((v, i) => Math.min(255, v + b[i] * k));
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
function colorBlend(back, src) {
  const d = lum(back) - lum(src);
  let c = src.map((v) => v + d);
  const l = lum(c);
  const n = Math.min(...c);
  const x = Math.max(...c);
  if (n < 0) c = c.map((v) => l + ((v - l) * l) / (l - n));
  if (x > 255) c = c.map((v) => l + ((v - l) * (255 - l)) / (x - l));
  return c;
}

const coal = THEME.biomes.coal;
const ground = rgb(coal.ground);
const lit = over(ground, colorBlend(ground, rgb(coal.light.glow)), coal.light.glowA);

test('B4.1: ground in the network light is warm (R − B ≥ +6) and at most 4 L* brighter', () => {
  assert.equal(coal.light.blend, 'color');
  assert.ok(lit[0] - lit[2] >= 6, `R − B ${(lit[0] - lit[2]).toFixed(1)}`);
  assert.ok(lstar(lit) - lstar(ground) <= 4, `lift ${(lstar(lit) - lstar(ground)).toFixed(1)}`);
});

test('B4.3: ground outside is cool dusk (B − R ≥ +2), the cool tone sits under the old dusk', () => {
  const C = coal.light.cool;
  const cooled = over(ground, colorBlend(ground, rgb(C.color)), C.alpha);
  const out = over(cooled, rgb(coal.light.dusk), coal.light.duskA);
  assert.ok(out[2] - out[0] >= 2, `B − R ${(out[2] - out[0]).toFixed(1)}`);
  assert.equal(coal.light.dusk, '#0c0f0d');
  assert.equal(coal.light.duskA, 0.30);
});

test('B4.2: lamp pools stay 8 L* under the socket plate, depot smaller than HQ', () => {
  const P = coal.light.pool;
  assert.ok(P.depot < P.hq);
  const pool = add(lit, rgb(P.color), P.alpha);
  assert.ok(lstar(rgb(THEME.socket.plate)) - lstar(pool) >= 8, `pool L* ${lstar(pool).toFixed(1)}`);
});

test('B4.4: the grid is quiet outside, clearer in the light, full while building', () => {
  const G = THEME.gridLight;
  assert.ok(G.out < G.lit && G.lit < G.build);
  assert.deepEqual([G.out, G.lit, G.build], [0.02, 0.05, 0.06]);
});

test('B4.5: heaps lie on empty ground ≥ 2 tiles from the path and away from the HQ, apart, ≤ 6 % of tiles; Kohlental has at most 4', () => {
  const f = coal.feature;
  const order = CONFIG.campaign.order.filter((id) => (CONFIG.maps[id].biome ?? 'coal') === 'coal');
  assert.ok(order.length >= 5);
  for (const id of order) {
    const map = getMap(id);
    const spots = heapSpots(map, f);
    assert.ok(spots.length >= 1, `${id}: no heap`);
    assert.ok(spots.length <= (f.limit[id] ?? f.max), id);
    assert.ok(spots.length <= map.cols * map.rows * 0.06, id);
    for (const s of spots) {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) assert.notEqual(map.terrainAt(s.col + dc, s.row + dr), TERRAIN.path, `${id} ${s.col},${s.row}`);
      }
      assert.equal(map.terrainAt(s.col, s.row), TERRAIN.ground);
      assert.ok(Math.max(Math.abs(s.col - map.hq.col), Math.abs(s.row - map.hq.row)) > f.hqFree, `${id}: heap at the HQ`);
      for (const o of spots) if (o !== s) assert.ok(Math.max(Math.abs(o.col - s.col), Math.abs(o.row - s.row)) >= f.gap);
    }
    assert.deepEqual(heapSpots(map, f), spots, 'stable');
  }
  assert.ok(heapSpots(getMap('kohlental'), f).length <= 4);
});
