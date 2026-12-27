// Painted landscape (landart.js, landlive.js): the pure parts – wind, cloud, sizes, and the flat fallback.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { landOf, mipFor, windowSpot, CELL } from '../src/landart.js';
import { leanAt, cloudAt } from '../src/landlive.js';
import { LAND } from '../src/land-theme.js';
import { CONFIG } from '../src/config.js';
import { getMap } from '../src/sim/map.js';

test('without a browser (or before the pictures are in) the flat look stays', () => {
  assert.equal(landOf('day'), null);
  assert.equal(landOf(undefined), null);
});

test('every campaign map has a painted look and its pictures are small', () => {
  for (const id of Object.keys(CONFIG.maps)) {
    if (CONFIG.dayPlate.includes(id)) assert.ok(LAND.looks[getMap(id).look], id);
  }
  const names = new Set(['land-road', 'land-crop', 'land-water', 'land-wood', 'land-corner', 'land-sprites', ...Object.values(LAND.looks).map((l) => l.texture)]);
  for (const n of names) {
    const file = new URL(`../assets/${n}.webp`, import.meta.url);
    assert.ok(existsSync(file), n);
    assert.ok(statSync(file).size <= 400 * 1024, `${n} over 400 KB`);
  }
});

test('trees lean only a little, never jump, and not in step', () => {
  let apart = 0;
  for (let t = 0; t < 40; t += 1 / 60) {
    const a = leanAt(t, 300, 1);
    assert.ok(Math.abs(a) <= LAND.sway.lean);
    assert.ok(Math.abs(leanAt(t + 1 / 60, 300, 1) - a) < LAND.sway.lean * 0.07, 'smooth per frame');
    apart = Math.max(apart, Math.abs(a - leanAt(t, 300, 4)));
  }
  assert.ok(apart > LAND.sway.lean * 0.5);
});

test('a cloud crosses now and then, the sky is clear in between', () => {
  assert.equal(cloudAt(0), 0);
  assert.ok(cloudAt(LAND.cloud.cross - 0.01) > 0.99);
  assert.equal(cloudAt(LAND.cloud.cross + 1), -1);
});

test('the sprite size fits the screen size, painted houses have a window', () => {
  assert.equal(mipFor(CELL), 0);
  assert.equal(mipFor(CELL / 2), 1);
  assert.equal(mipFor(20), 2);
  assert.ok(windowSpot({ kind: 'house' }));
  assert.equal(windowSpot({ kind: 'tent' }), null);
});
