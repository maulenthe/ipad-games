// Fehler-Paket Lesbarkeit IV (POLISH 15.12.): the defeat box against fliers shows the tower to build, the preview head
// says what a build saves („16 ♥ gerettet“, not „+16 ♥“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { counterTower, counterShort } from '../src/sim/stats.js';
import { forecastJump, jumpHead } from '../src/forecastjump.js';

test('Konter gegen Flieger nennt die Flak als Symbol, wenn die Karte sie hat', () => {
  const s = createState(1, 'gletscher', 'normal', 'campaign');
  assert.equal(counterShort(s, 'flyer'), 'baue Flak');
  assert.equal(counterTower(s, 'flyer'), 'flak');
  // Kohlental has no flak: the advice falls back to another option, the icon follows the same option.
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  assert.notEqual(counterTower(k, 'flyer'), 'flak');
  assert.equal(counterTower(k, 'runner'), null, 'fallback „more towers“ has no icon');
});

test('Vorschau-Kopf nach einem Bau: „16 ♥ gerettet“ statt „+16 ♥“', () => {
  const pop = forecastJump({ wave: 17, lives: 16, fatal: true }, { wave: 17, lives: 0, fatal: false });
  assert.equal(pop.text, '+16 ♥', 'the pop at the building keeps its short form');
  assert.equal(jumpHead(pop, null), '16 ♥ gerettet');
  const down = forecastJump({ wave: 8, lives: 2 }, { wave: 8, lives: 5 });
  assert.equal(jumpHead(down, null), '−3 ♥');
});
