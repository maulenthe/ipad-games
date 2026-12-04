// ART B3.5 Luftkampf (Art 04.12.): the flak burst shows its blast radius, flyers fall onto their shadow before they
// die, the air ship flies highest (widest shadow). The sim rule „flak never fires at the ground“: frostsee.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { resetFx, fxAlive, spawnBurst, airShadow, noteFx, fallsAlive, drawFalls, drawParticles } from '../src/fxview.js';
import { createState } from '../src/sim/state.js';

const T = 48;
const A = CONFIG.anim.fx.air;

test('burst: ring of the blast radius + dark puff + 4 sparks; from 30 flyers on only the ring; at most 6 puffs', () => {
  resetFx();
  assert.equal(spawnBurst(100, 100, 1.2 * T, T, 0, 1, 5), 1 + 1 + A.sparks);
  resetFx();
  assert.equal(spawnBurst(100, 100, 1.2 * T, T, 0, 1, A.crowd), 1, 'crowded sky: only the ring');
  resetFx();
  for (let i = 0; i < A.maxPuffs; i++) spawnBurst(i * 10, 0, T, T, 0, 0.5, 5); // far zoom: no sparks
  const before = fxAlive();
  spawnBurst(500, 0, T, T, 0, 0.5, 5);
  assert.equal(fxAlive() - before, 1, 'seventh burst: no puff');
  assert.equal(THEME.fx.flakRing, THEME.goods.flak, 'the ring has the colour of the shrapnel');
  resetFx();
});

test('the air ship flies highest: its shadow lies farther away than any other; ground enemies have none', () => {
  const ship = airShadow('airship', CONFIG.enemies.airship.radius * T, T);
  const flyer = airShadow('flyer', CONFIG.enemies.flyer.radius * T, T);
  assert.ok(Math.hypot(...ship) > Math.hypot(...flyer));
  assert.deepEqual(ship, [0.4 * T, 0.5 * T]);
  assert.equal(airShadow('runner', 10, T), null);
});

test('a shot flyer falls onto its shadow first; its death parts wait for the landing', () => {
  resetFx();
  const s = createState(1, 'frostsee', 'normal', 'campaign');
  noteFx(s, T, 0, 1, false); // a new state: old entries count as seen
  s.fx.push({ kind: 'death', type: 'flyer', x: 5, y: 5, ttl: 0.3, max: 0.3 });
  s.fx.push({ kind: 'death', type: 'runner', x: 8, y: 5, ttl: 0.3, max: 0.3 });
  noteFx(s, T, 10, 1, false);
  assert.equal(fallsAlive(), 1, 'only the flyer falls');
  const calls = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  drawFalls(ctx, T, 10.1, (...a) => calls.push(a));
  assert.equal(calls.length, 1);
  assert.equal(calls[0][7], false, 'the falling body is drawn without its own shadow');
  assert.ok(calls[0][4] < CONFIG.enemies.flyer.radius * T, 'it shrinks while it falls');
  drawFalls(ctx, T, 10 + A.fall + 0.01, () => {});
  assert.equal(fallsAlive(), 0);
  drawParticles(ctx, T, 10.1); // the delayed parts survive a frame before their start
  assert.ok(fxAlive() > 0);
  resetFx();
});
