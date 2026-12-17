import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { cityBlocks } from '../src/drawing.js';
import { THEME } from '../src/theme.js';

const A = THEME.cityArea;

test('town areas: blocks fixed per city, more for bigger cities, inside the area and clear of the symbol', () => {
  for (const { id, size } of CONFIG.cities.list) {
    const blocks = cityBlocks(id, size);
    assert.deepEqual(cityBlocks(id, size), blocks, `${id}: the same plan every time`);
    assert.ok(blocks.length >= 4 && blocks.length <= 8, `${id}: 4–8 blocks`);
    const radius = A.diameter[size] / 2;
    for (const b of blocks) {
      assert.ok(b.w >= A.blockMin && b.w <= A.blockMax && b.h >= A.blockMin && b.h <= A.blockMax, `${id}: block 6–10 px`);
      const corner = Math.hypot(Math.max(Math.abs(b.x), Math.abs(b.x + b.w)), Math.max(Math.abs(b.y), Math.abs(b.y + b.h)));
      assert.ok(corner < radius, `${id}: block inside the area`);
      assert.ok(Math.hypot(b.x + b.w / 2, b.y + b.h / 2) >= radius * A.blockInner, `${id}: symbol stays free`);
    }
    for (const a of blocks) for (const b of blocks) {
      if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${id}: blocks do not overlap`);
    }
  }
  assert.ok(cityBlocks('LON', 3).length > cityBlocks('LON', 1).length, 'a big city shows more blocks');
  assert.notDeepEqual(cityBlocks('LON', 3), cityBlocks('PAR', 3), 'each city has its own plan');
  assert.ok(A.diameter[1] < A.diameter[2] && A.diameter[2] < A.diameter[3]);
});

test('town areas stay quiet: area on land at most 1.15 : 1 contrast', () => {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = c => c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const land of [THEME.color.landLight, THEME.color.landShade]) {
    const area = rgb(THEME.color.cityArea).map((v, i) => A.alpha * v + (1 - A.alpha) * rgb(land)[i]);
    const [dark, light] = [lum(area), lum(rgb(land))].sort((a, b) => a - b);
    assert.ok((light + 0.05) / (dark + 0.05) <= 1.15, `area on ${land}`);
  }
});
