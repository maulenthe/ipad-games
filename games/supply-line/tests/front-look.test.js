// Art (v0.45.0): the broken front marks the path in reach of dry towers, not a red area over HQ and buildings.
// Art 2026-12-03 (Clean-Pass): a tower without ammo has exactly one red sign (the badge); no reach or tower ring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';

const src = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function drawFront('), src.indexOf('function drawCover('));
const gaugeSrc = readFileSync(new URL('../src/gaugeview.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 19
const gauge = gaugeSrc.slice(gaugeSrc.indexOf('function ammoGauge('), gaugeSrc.indexOf('function tower('));

test('the broken front paints only the path inside the silent reach', () => {
  assert.match(body, /ctx\.clip\(\)/, 'clipped to the union of all reaches');
  assert.match(body, /map\.lines/, 'paints the path lines');
  assert.doesNotMatch(body, /ctx\.fill\(\)/, 'no filled circle over buildings');
});

test('ART N3: the road gets red edge lines, never a red area (the red enemies stay clear on it)', () => {
  const L = CONFIG.front.look;
  assert.equal(L.edgePx, 2);
  assert.equal(L.edgeAlpha, 0.6);
  assert.equal(L.pathAlpha, undefined, 'no red road area any more');
  assert.match(body, /roadEdges\(map\)/, 'strokes the two road edges');
  assert.doesNotMatch(body, /lineWidth = T \* 0\.82/, 'no stroke as wide as the road');
});

test('a dry tower has one red sign: no reach ring, no tower ring, no empty ring', () => {
  assert.doesNotMatch(body, /setLineDash/, 'no dashed reach ring');
  assert.equal((body.match(/ctx\.arc\(/g) || []).length, 1, 'only the clip arcs, no ring around the tower');
  assert.doesNotMatch(gauge, /ctx\.arc\(/, 'the ammo gauge draws no empty ring');
  assert.doesNotMatch(gaugeSrc, /badges/, 'the one sign is the need sign (needview.js)');
  assert.equal(CONFIG.front.look.ringAlpha, undefined);
  assert.equal(CONFIG.anim.ammoGauge.emptyPulse, undefined);
});
