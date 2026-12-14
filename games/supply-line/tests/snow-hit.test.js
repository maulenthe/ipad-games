// ART W3 „Gegner und Effekte auf Schnee“ (Art 12.12.): on the winter day plate a hit is a white snow breath instead of
// gold sparks (≤ 12 at once), flyers carry a stronger shadow (@ 0.35), smoke around slowed enemies @ 0.45.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { GRADE } from '../src/sim/combat.js';
import { resetFx, fxAlive, noteFx, KIND, spawnGradeHit } from '../src/fxview.js';

const T = 48;
const W = THEME.biomes.winterDay;

test('W3 values: flyer shadow 0.35, snow breath white @ 0.6 in 0.25 s, Ø ≤ 0.4 tiles, ≤ 12, smoke 0.45', () => {
  assert.equal(W.air.shadowA, 0.35);
  assert.equal(W.air.outlineW, 1.5);
  assert.deepEqual(W.hit, { color: '#ffffff', alpha: 0.6, life: 0.25, size: 0.4, max: 12 });
  assert.equal(W.smokeA, 0.45);
  assert.equal(THEME.biomes.day.hit, undefined, 'only snow gets the breath');
});

function scratchState() {
  const beetle = { id: 1, type: 'beetle', x: 3, y: 3, hp: 10 };
  return { enemies: [beetle], buildings: [], phase: 'wave', fx: [] };
}
const scratch = () => ({ kind: 'shot', id: 1, src: 7, x: 1, y: 3, x2: 3, y2: 3, ttl: 0.12, max: 0.12, grade: GRADE.SCRATCH });

test('W3 a scratch on snow is one snow breath, elsewhere 3 sparks', () => {
  resetFx();
  const s = scratchState();
  noteFx(s, T, 0, 1, false, 1, true, W.hit);
  s.fx.push(scratch());
  assert.equal(noteFx(s, T, 0.01, 1, false, 1, true, W.hit), 1, 'one breath');
  resetFx();
  const d = scratchState();
  noteFx(d, T, 0, 1, false, 1, true);
  d.fx.push(scratch());
  assert.equal(noteFx(d, T, 0.01, 1, false, 1, true), 3, 'three sparks on the meadow');
  // the snow look ends with the frame: a direct call afterwards draws sparks again
  resetFx();
  assert.equal(spawnGradeHit(GRADE.SCRATCH, false, 0, 0, 10, 0, T, 0, 1, true), 3);
});

test('W3 at most 12 snow breaths at once, then none until one fades', () => {
  resetFx();
  const s = { enemies: [], buildings: [], phase: 'wave', fx: [] };
  noteFx(s, T, 0, 1, false, 1, true, W.hit);
  for (let i = 0; i < 20; i++) {
    s.enemies.push({ id: 10 + i, type: 'beetle', x: 3 + i, y: 3, hp: 10 });
    s.fx.push({ kind: 'shot', id: 10 + i, src: 7, x: 1, y: 3, x2: 3 + i, y2: 3, ttl: 0.12, max: 0.12, grade: GRADE.SCRATCH });
  }
  noteFx(s, T, 0.01, 1, false, 1, true, W.hit);
  assert.equal(fxAlive(), W.hit.max);
  assert.ok(KIND.SNOW > 0);
});
