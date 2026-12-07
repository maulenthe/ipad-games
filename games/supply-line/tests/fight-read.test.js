// POLISH 5 „Lesbarkeit im Kampf“ (QA 04.–05.12.): flyers lie no longer as a block on the runners (they are drawn
// lifted, view only), the boss-wave storm shows its wind as gust strokes instead of a grey veil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { airLift, airShadow } from '../src/fxview.js';
import { gustsAt } from '../src/weatherview.js';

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

test('Sturm: dünner Schleier, Böen kreuzen den Schirm und erscheinen weich', () => {
  const S = THEME.weather.storm;
  assert.ok(S.veilA <= 0.05, 'Schleier höchstens 5 %');
  const g = S.gust;
  assert.ok(g.n >= 3 && g.n <= 6, 'wenige Böen (Unruhe-Budget)');
  const out = gustsAt(g, 0.37, 1180, 820);
  assert.equal(out.length, g.n);
  for (const b of out) {
    assert.ok(b.y >= 0.1 * 820 && b.y <= 0.9 * 820);
    assert.ok(b.alpha >= 0 && b.alpha <= 1);
    assert.ok(b.x >= -b.len && b.x <= 1180);
  }
  const start = gustsAt({ ...g, n: 1 }, 0, 1180, 820)[0];
  assert.ok(start.alpha < 0.01, 'eine Böe beginnt unsichtbar');
  assert.ok(gustsAt({ ...g, n: 1 }, g.period / 2, 1180, 820)[0].alpha > 0.99, 'in der Mitte voll');
});
