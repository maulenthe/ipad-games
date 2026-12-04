// ART B3 Winterfront (Art 04.12.): the pure parts of the winter look – ice hole at the gas well, ice cracks, opaque
// band colours – and the rules in the theme (no patches in chapters II and III, warm lamps only in winter).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEME, mixHex } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { iceHoleOf, crackOf } from '../src/winterview.js';

const map = getMap('frostsee');

test('the gas well drills into the ice tile next to it (Frostsee: well 19,13 above the lake)', () => {
  assert.equal(map.terrainAt(19, 14), TERRAIN.water);
  assert.deepEqual(iceHoleOf(map, { col: 19, row: 13 }), { col: 19, row: 14 });
  assert.equal(iceHoleOf(map, { col: 19, row: 7 }), null, 'no ice near the HQ');
});

test('one crack per 3 × 3 block of ice: 3–4 segments, 0.8–1.4 tiles, stable between frames', () => {
  let cracks = 0;
  for (let r = 0; r < map.rows; r += 3) {
    for (let c = 0; c < map.cols; c += 3) {
      const pts = crackOf(map, c, r);
      if (!pts) continue;
      cracks++;
      assert.ok(pts.length === 4 || pts.length === 5);
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      assert.ok(len >= 0.79 && len <= 1.41, `length ${len}`);
      assert.deepEqual(crackOf(map, c, r), pts);
      assert.equal(map.terrainAt(Math.floor(pts[0][0]), Math.floor(pts[0][1])), TERRAIN.water, 'starts on the ice');
    }
  }
  assert.ok(cracks >= 3, `${cracks} cracks on the lake`);
});

test('band colours are opaque mixes (no alpha piles up where the ragged circles overlap)', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0.5), 'rgb(128,128,128)');
  assert.equal(mixHex('#262d36', '#8a96a3', 0), 'rgb(38,45,54)');
});

test('ART B3.1: no camouflage patches in chapters II and III; chapter I keeps its faint ones', () => {
  for (const name of ['coast', 'mountain', 'winter']) assert.equal(THEME.biomes[name].patchAlpha, 0, name);
  assert.equal(THEME.biomes.coal.patchAlpha, 1);
});

test('ART B3.3: only winter tints its light, has lamp pools, warm windows and a snow edge', () => {
  const w = THEME.biomes.winter;
  assert.equal(w.light.blend, 'color');
  assert.ok(w.light.pool.depot < w.light.pool.hq);
  assert.equal(w.factory.light, '#ffc87a');
  assert.ok(w.factory.glowMul > 1 && w.factory.lifeMul > 1);
  assert.ok(w.snowEdge.width === 2);
  for (const name of ['coal', 'coast', 'mountain']) {
    const b = THEME.biomes[name];
    assert.ok(!b.light.blend && !b.light.pool && !b.factory && !b.snowEdge, name);
  }
});
