// D3 Leistung, Scheibe 2: table, board and lit terrain come from one screen bitmap while camera and light rest.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groundMode } from '../src/groundcache.js';

test('Kamera ruht: erstes Bild direkt, zweites malt das Bitmap, danach nur noch kopieren', () => {
  let prev = '';
  let built = '';
  const modes = [];
  for (let i = 0; i < 4; i++) {
    const m = groundMode('cam1', prev, built);
    if (m === 'build') built = 'cam1'; // the light stood still while painting
    modes.push(m);
    prev = 'cam1';
  }
  assert.deepEqual(modes, ['direct', 'build', 'blit', 'blit']);
});

test('Kamera bewegt sich: jedes Bild direkt, kein Bitmap pro Bild', () => {
  assert.equal(groundMode('cam2', 'cam1', 'cam1'), 'direct');
  assert.equal(groundMode('cam3', 'cam2', 'cam1'), 'direct');
  assert.equal(groundMode('cam3', 'cam3', 'cam1'), 'build'); // rests again
});

test('Licht wächst (Schlüssel leer): nie aus dem Bitmap', () => {
  assert.equal(groundMode('', '', ''), 'direct');
  assert.equal(groundMode('', 'cam1', 'cam1'), 'direct');
});
