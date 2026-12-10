// Balance 10.12. („Depot-Weiche: Arsenal hat fast keinen Moment“): with throughput 8/10 the Arsenal carries the early
// wave call at a tower cluster; Umschlag stays the way for a wide network. Main bots of tests/lesson-margins.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../src/sim/actions.js';
import { playBot } from './helpers.js';
import { ROWS } from './lesson-margins.mjs';
import { arsenalAtCluster, callEarly } from './arsenal-plan.js';

const main = (map) => ROWS.find((r) => r[0] === map);
const cell = (s) => (s.phase === 'won' ? `${s.lives} ♥` : `L${s.wave}`);
const play = (map, way, call) => {
  const [, , orders, opts] = main(map);
  const each = call ? (s) => { opts.each?.(s); callEarly(s, applyAction); } : opts.each;
  return playBot(orders, { ...opts, way, each });
};

test('Bergpass: Arsenal at the tower cluster with the early call holds like Umschlag', () => {
  const ars = play('bergpass', arsenalAtCluster, true);
  assert.equal(ars.phase, 'won', `Arsenal: ${cell(ars)}`);
  assert.ok(ars.lives >= 18, `Arsenal keeps ${ars.lives} ♥`);
});

test('Eisgang: the early call needs the Arsenal – with Umschlag at every depot the line falls', (t) => {
  const ars = play('eisgang', 1, true);
  const ums = play('eisgang', 0, true);
  assert.equal(ars.phase, 'won', `Arsenal: ${cell(ars)}`);
  assert.ok(ars.lives >= 8, `Arsenal keeps ${ars.lives} ♥`);
  assert.equal(ums.phase, 'lost', `Umschlag: ${cell(ums)}`);
  // without the early call Umschlag holds: neither way wins everywhere
  const calm = play('eisgang', 0, false);
  assert.equal(calm.phase, 'won', `Umschlag ohne Rufen: ${cell(calm)}`);
  t.diagnostic(`Eisgang mit Rufen: Arsenal ${cell(ars)} · Umschlag ${cell(ums)} · Umschlag ohne Rufen ${cell(calm)}`);
});
