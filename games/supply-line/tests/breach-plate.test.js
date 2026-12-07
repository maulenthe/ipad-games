// POLISH 4 (QA 05.12., Ende-Bühne): the breach plate („Durchbruch: zu wenig Bolzen“) cut the top edge of the end
// window. It waits while a window is open; with „Karte ansehen“ it stands at the gate again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the breach plate is hidden while a window is open', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const render = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  assert.match(main, /breach: breachView\(\), breachPlate: !ui\.isModalOpen\(\)/);
  assert.match(render, /drawBreach\(state, view\.breach, T, now, view\.breachPlate !== false\)/);
  assert.match(render, /if \(plate\) breachPlate\(state, br, gx, gy, T\);/);
});
