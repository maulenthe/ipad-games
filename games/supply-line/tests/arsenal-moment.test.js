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

// QA-Spaß 14.12. (Eisgang W22–W26 need the saved gold in towers, grow): the old Eisgang moment (Arsenal 10 ♥, Umschlag
// L26 with the early call) came from bots that stopped building. With towers for the late gold the wide network carries
// the early call (Umschlag 16 ♥, Arsenal at every depot 2 ♥); without the call the Arsenal at every depot holds too.
test('Eisgang: the Arsenal at every depot holds without the early call; with the call the wide network is the way', (t) => {
  const ars = play('eisgang', 1, false);
  const arsCall = play('eisgang', 1, true);
  const umsCall = play('eisgang', 0, true);
  assert.equal(ars.phase, 'won', `Arsenal: ${cell(ars)}`);
  assert.ok(ars.lives >= 10, `Arsenal keeps ${ars.lives} ♥`);
  assert.equal(umsCall.phase, 'won', `Umschlag mit Rufen: ${cell(umsCall)}`);
  assert.ok(arsCall.phase === 'lost' || arsCall.lives < umsCall.lives, `Arsenal mit Rufen ${cell(arsCall)} vs Umschlag ${cell(umsCall)}`);
  t.diagnostic(`Eisgang: Arsenal ${cell(ars)} · mit Rufen Arsenal ${cell(arsCall)} · Umschlag ${cell(umsCall)}`);
});
