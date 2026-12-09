// ART U1 (Art 09.12.) „Ein Berg ist eine Form, kein Muster“: chapter II shows 2–3 domes (coast 1–2) with closed rings
// instead of ~40 scattered rings. Domes keep away from path, bridge, water, slope and the peak; the same map always
// gets the same domes. ART U4: the chapter II night is cool and clear, not black.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { onLandmark } from '../src/sim/landmark.js';
import { domeSpots } from '../src/terrainview.js';

const chapter2 = Object.keys(CONFIG.maps).filter((id) => ['coast', 'mountain'].includes(getMap(id).biome));

test('every chapter II map has at most 3 domes (coast 2), far from path, water, slope and peak', () => {
  for (const id of chapter2) {
    const map = getMap(id);
    const f = THEME.biomes[map.biome].feature;
    const spots = domeSpots(map, f);
    assert.ok(spots.length <= (map.biome === 'coast' ? 2 : 3), id);
    if (!map.terraces) assert.ok(spots.length >= 1, `${id}: no dome`);
    for (const { col, row } of spots) {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const t = map.terrainAt(col + dc, row + dr);
          assert.ok(![TERRAIN.path, TERRAIN.bridge, TERRAIN.water].includes(t), `${id} ${col},${row}`);
          assert.ok(!onLandmark(map, col + dc, row + dr), `${id} ${col},${row}: peak`);
          assert.ok(!(map.slopes ?? []).some(([c, r, w, h]) => col + dc >= c && row + dr >= r && col + dc < c + w && row + dr < r + h));
        }
      }
    }
    for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.col - b.col, a.row - b.row) >= f.apart, id);
    assert.deepEqual(domeSpots(map, f), spots, `${id}: the same domes every time`);
  }
});

test('the outer ring never reaches the path (2 tiles kept free, radius with wobble below 2.5)', () => {
  for (const name of ['coast', 'mountain']) {
    const f = THEME.biomes[name].feature;
    assert.ok(f.radius[1] * (1 + f.wobble) < 2.5, name);
    assert.ok(f.rings <= 4 && f.inner <= 0.16, name);
    assert.ok(f.radius[0] - (f.rings - 1) * f.gap > 0, `${name}: the inner ring keeps a radius`);
  }
});

test('the open pit keeps its terraces and gets no domes', () => {
  const map = getMap('ausgeschoepft');
  assert.deepEqual(domeSpots(map, THEME.biomes.mountain.feature), []);
});

test('ART U4: chapter II ground is lighter and the dusk softer than before', () => {
  assert.equal(THEME.biomes.mountain.ground, '#252c32');
  assert.equal(THEME.biomes.coast.ground, '#232b31');
  assert.equal(THEME.biomes.mountain.light.duskA, 0.12);
  assert.equal(THEME.biomes.coast.light.duskA, 0.12);
});
