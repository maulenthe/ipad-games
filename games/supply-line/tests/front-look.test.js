// Art (v0.45.0): the broken front marks the path in reach of dry towers, not a red area over HQ and buildings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';

const src = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function drawFront('), src.indexOf('function drawBreach('));

test('the broken front paints only the path inside the silent reach', () => {
  assert.match(body, /ctx\.clip\(\)/, 'clipped to the union of all reaches');
  assert.match(body, /map\.lines/, 'paints the path lines');
  assert.doesNotMatch(body, /ctx\.fill\(\)/, 'no filled circle over buildings');
});

test('the reach edge stays thin and the red path never hides the enemies', () => {
  const L = CONFIG.front.look;
  assert.ok(L.ringWidth <= 0.05, 'thin ring');
  assert.ok(L.pathAlpha + L.pathPulse <= 0.6, 'path red at most 60 %');
  assert.ok(L.ringAlpha + L.ringPulse <= 0.6, 'ring at most 60 %');
});
