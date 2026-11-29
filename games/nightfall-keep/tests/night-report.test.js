import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { noteDamage } from '../src/sim/night-report.js';
import { morning, startNight } from '../src/sim/day.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { playGame, passiveBot, solidBot, DT } from './helpers.js';

test('the dawn report keeps losses, the strongest road and pre-repair castle damage', () => {
  const state = createState(7);
  startNight(state);
  const road = state.paths[1];
  const source = state.regions[road.sourceId].name;
  noteDamage(state, state.paths[0].id, 4);
  noteDamage(state, road.id, 30);
  state.castle.hp -= 12;
  state.stats.kills += 3;
  state.stats.lost += 1;
  state.stats.troopsLost += 2;
  state.nightReport.elapsed = 51;
  morning(state);
  assert.equal(state.report.strongest, source);
  assert.equal(state.report.damage, 30);
  assert.equal(state.report.seconds, 51);
  assert.equal(state.report.kills, 3);
  assert.equal(state.report.buildingsLost, 1);
  assert.equal(state.report.troopsLost, 2);
  assert.equal(state.report.castleDamage, 12);
  assert.equal(state.castle.hp, state.castle.maxHp);
});

test('long nights accelerate in fixed ticks and migrate a running fight', () => {
  const state = createState(9);
  startNight(state);
  state.nightTime = CONFIG.nights.fastTailAfter;
  state.saveVersion = 8;
  delete state.nightReport;
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  step(loaded, DT);
  assert.ok(Math.abs(loaded.nightTime - CONFIG.nights.fastTailAfter - CONFIG.nights.fastTailSteps * DT) < 1e-9);
  assert.ok(Math.abs(loaded.nightReport.elapsed - CONFIG.nights.fastTailAfter - DT) < 1e-9);
});

test('at 1× a full defensive campaign wins in 20–30 combat minutes and passive play loses early', () => {
  const strong = createState(7);
  assert.equal(playGame(strong, solidBot).phase, 'won');
  assert.ok(strong.time >= 20 * 60 && strong.time <= 30 * 60, 'combat seconds: ' + strong.time);
  const idle = createState(7);
  const result = playGame(idle, passiveBot);
  assert.equal(result.phase, 'lost');
  assert.ok(result.night <= 4);
});
