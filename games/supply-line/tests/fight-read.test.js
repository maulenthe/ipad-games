// POLISH 5 „Lesbarkeit im Kampf“ (QA 04.–05.12.): flyers lie no longer as a block on the runners (they are drawn
// lifted, view only).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { airLift, airShadow } from '../src/fxview.js';

test('Flieger und Luftschiffe fliegen über ihrer Bahn, Bodengegner nicht', () => {
  assert.ok(airLift('flyer') >= 0.25 && airLift('flyer') <= 0.5);
  assert.equal(airLift('airship'), airLift('flyer'), 'Flak trifft beide gleich hoch');
  assert.equal(airLift('runner'), 0);
  assert.equal(airLift('beetle'), 0);
});

test('Der Schatten eines Fliegers bleibt nah an seinem Platz auf der Karte', () => {
  const T = 48;
  const r = CONFIG.enemies.flyer.radius * T;
  const [, sy] = airShadow('flyer', r, T);
  const off = sy / T - airLift('flyer'); // shadow below the body minus the lift = distance to the map place
  assert.ok(Math.abs(off) <= 0.2, `Schatten ${off.toFixed(2)} Felder neben dem Platz`);
  const body = airLift('flyer') - CONFIG.enemies.runner.radius; // gap between flyer centre and runner top
  assert.ok(body > 0, 'der Flieger-Kern liegt über dem Läufer, nicht auf ihm');
});
