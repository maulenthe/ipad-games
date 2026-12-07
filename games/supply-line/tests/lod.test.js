// ART N (Art 07.12.): detail levels – „Auf Abstand spricht nur, was du jetzt tun musst.“
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { lodOf, warnSigns, chevronCount, gaugeShown, SIGN } from '../src/lod.js';
import { offsetLine } from '../src/marks.js';

const T = CONFIG.world.tile;

test('levels follow screen px per tile (near ≥ 38, far < 26)', () => {
  assert.equal(lodOf(T, 38 / T), 'near');
  assert.equal(lodOf(T, 1.4), 'near');
  assert.equal(lodOf(T, 37 / T), 'mid');
  assert.equal(lodOf(T, 26 / T), 'mid');
  assert.equal(lodOf(T, 22 / T), 'far', 'Endlos start view ≈ 22 px per tile');
  assert.equal(CONFIG.veterans.minZoom, undefined, 'N1: the level alone decides');
});

test('N1: near 1–3 chevrons, mid one per veteran, far none', () => {
  assert.deepEqual([0, 1, 2, 3].map((r) => chevronCount('near', r)), [0, 1, 2, 3]);
  assert.deepEqual([0, 1, 2, 3].map((r) => chevronCount('mid', r)), [0, 1, 1, 1]);
  assert.deepEqual([0, 1, 2, 3].map((r) => chevronCount('far', r)), [0, 0, 0, 0]);
});

test('N1: the chevron has no px minimum (it never outgrows its tower)', async () => {
  const { CHEVRON } = await import('../src/veteranview.js').catch(() => ({ CHEVRON: null }));
  if (CHEVRON) assert.equal(CHEVRON.minPx, undefined);
});

test('ammo gauge: near always, mid only under half, far never', () => {
  assert.ok(gaugeShown('near', 1));
  assert.ok(gaugeShown('mid', 0.3));
  assert.ok(!gaugeShown('mid', 0.8));
  assert.ok(!gaugeShown('far', 0));
});

test('N2: near keeps every triangle', () => {
  const out = warnSigns('near', [0, 1], [0, 0], [1, 0], [5, 0], 2, []);
  assert.deepEqual(out, [SIGN.tri, SIGN.tri]);
});

test('N2: one triangle per group – the longest empty tower; other empty towers a dot, low ones nothing', () => {
  // group A: towers 0,1,2 chained (≤ 3 tiles); group B: tower 3 far away (low only), group C: tower 4 (empty)
  const xs = [0, 2, 4.5, 20, 40];
  const ys = [0, 0, 0, 0, 0];
  const empty = [1, 1, 0, 0, 1];
  const since = [9, 4, 0, 0, 7];
  const mid = warnSigns('mid', xs, ys, empty, since, 5, []);
  assert.deepEqual(mid, [SIGN.dot, SIGN.tri, SIGN.none, SIGN.tri, SIGN.tri]);
  const far = warnSigns('far', xs, ys, empty, since, 5, []);
  assert.deepEqual(far, [SIGN.dot, SIGN.tri, SIGN.none, SIGN.none, SIGN.tri], 'far: a low tower shows nothing');
});

test('N2: an empty tower outranks a low one that ran dry earlier', () => {
  const out = warnSigns('mid', [0, 1], [0, 0], [0, 1], [0, 50], 2, []);
  assert.deepEqual(out, [SIGN.none, SIGN.tri]);
});

test('N3: road edges sit on both sides of the road, corners mitred', () => {
  const pts = [[0, 0], [4, 0], [4, 4]];
  assert.deepEqual(offsetLine(pts, 0.4).map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]), [[0, 0.4], [3.6, 0.4], [3.6, 4]]);
  assert.deepEqual(offsetLine(pts, -0.4).map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]), [[0, -0.4], [4.4, -0.4], [4.4, 4]]);
});

test('U7 Rot sparen: ein leerer Turm ist nur in der Welle rot, in der Bauphase gelb', async () => {
  const { warnTone } = await import('../src/lod.js');
  assert.equal(warnTone(true, true, 'wave'), 'danger');
  assert.equal(warnTone(true, true, 'build'), 'warn');
  assert.equal(warnTone(false, true, 'wave'), 'warn');
  assert.equal(warnTone(false, false, 'wave'), null);
  assert.equal(warnTone(false, false, 'build'), null);
});
