// Gesellschafter 09.12. (Eisgang W7, iPad): big layer caches free their canvases at once and step down a scale when
// Safari gives no canvas memory (getContext null) instead of breaking the frame („Etwas ist schiefgelaufen“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freeLayers, layerAt } from '../src/canvasmem.js';

const canvas = (s) => ({ width: 100 * s, height: 60 * s, s });

test('freeLayers gibt die Pixel jeder Ebene sofort frei', () => {
  const layers = { 1: canvas(1), 2: canvas(2) };
  freeLayers(layers);
  for (const c of Object.values(layers)) assert.deepEqual([c.width, c.height], [0, 0]);
  freeLayers({}); // empty cache: nothing to do
});

test('layerAt baut eine Ebene einmal und nimmt sie danach aus dem Cache', () => {
  const layers = {};
  let builds = 0;
  const build = (s) => { builds++; return canvas(s); };
  const [a, s] = layerAt(layers, 2, build);
  assert.equal(s, 2);
  assert.equal(a.s, 2);
  assert.equal(layerAt(layers, 2, build)[0], a);
  assert.equal(builds, 1);
});

test('ohne Canvas-Speicher für 2× nimmt layerAt 1× statt abzustürzen', () => {
  const layers = {};
  const [a, s] = layerAt(layers, 2, (k) => (k === 2 ? null : canvas(k)));
  assert.equal(s, 1);
  assert.equal(a.s, 1);
  assert.equal(2 in layers, false); // the next frame tries 2× again (memory may be free by then)
});

test('ganz ohne Canvas-Speicher liefert layerAt null (die Ebene fehlt nur in diesem Bild)', () => {
  const layers = {};
  assert.deepEqual(layerAt(layers, 2, () => null), [null, 2]);
  assert.deepEqual(Object.keys(layers), []);
});
