// Spielgefühl (v0.50.0): a tower that stood without ammo and can fire again shows a green „bereit“ ring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { stepTowers } from '../src/sim/combat.js';
import { deserialize } from '../src/sim/save-format.js';
import { run } from './helpers.js';

function tower() {
  const s = createState(3);
  const r = applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  assert.ok(r.ok, r.reason);
  const b = s.buildings.find((x) => x.type === 'crossbow');
  return { s, b };
}

const rings = (s) => s.fx.filter((f) => f.kind === 'refill');

test('a long dry spell ends with one refill ring at the tower', () => {
  const { s, b } = tower();
  b.input.bolts = 0;
  const dt = 0.25;
  for (let t = 0; t < CONFIG.anim.refill.minDry + 0.5; t += dt) stepTowers(s, dt);
  assert.ok(b.dry >= CONFIG.anim.refill.minDry, 'the dry time grows');
  assert.equal(rings(s).length, 0, 'no ring while the tower is empty');
  b.input.bolts = 5;
  stepTowers(s, dt);
  assert.equal(rings(s).length, 1, 'one ring when ammo arrives');
  assert.equal(b.dry, 0, 'the counter starts again');
  stepTowers(s, dt);
  assert.equal(rings(s).length, 1, 'no second ring while the tower stays ready');
});

test('a short gap (one shot, next bolt arrives soon) shows no ring', () => {
  const { s, b } = tower();
  b.input.bolts = 0;
  stepTowers(s, CONFIG.anim.refill.minDry / 2);
  b.input.bolts = 3;
  stepTowers(s, 0.1);
  assert.equal(rings(s).length, 0);
});

test('migration v17 -> v18: old towers get the dry counter and the match runs on', () => {
  const { s } = tower();
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 17;
  for (const b of old.buildings) delete b.dry;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.buildings.find((x) => x.type === 'crossbow').dry, 0);
  run(back, 2);
});
