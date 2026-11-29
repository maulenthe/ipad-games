import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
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
  assert.equal(state.report.castleHp, state.castle.maxHp - 12);
  assert.equal(state.castle.hp, state.castle.maxHp);
});

test('skipping a running night produces exactly the same result as watching it', () => {
  for (const campaign of ['short', 'classic']) {
    const state = createState(7, 'normal', campaign);
    const slot = state.slots.find((s) => s.regionId === 0 && s.kind === 'build');
    assert.ok(applyAction(state, { type: 'build', slot: slot.id, building: 'archer' }).ok);
    assert.equal(applyAction(state, { type: 'skipNight' }).ok, false);
    startNight(state);
    for (let i = 0; i < CONFIG.sim.tickRate * 2; i++) step(state, DT);
    const watched = structuredClone(state);
    assert.ok(applyAction(state, { type: 'skipNight' }).ok);
    for (let i = 0; watched.phase === 'night' && i < 6000; i++) step(watched, DT);
    assert.equal(state.phase, 'day');
    assert.deepEqual(state, watched);
    assert.equal(applyAction(state, { type: 'skipNight' }).ok, false, 'do not collect the same income twice');
  }
});

test('skipping a losing battle preserves the cause and does not grant income', () => {
  const state = createState(7, 'normal', 'short');
  state.castle.hp = 1;
  startNight(state);
  assert.ok(applyAction(state, { type: 'skipNight' }).ok);
  assert.equal(state.phase, 'lost');
  assert.equal(state.report.income, 0);
  assert.equal(state.report.castleHp, 0);
  assert.ok(state.result.direction);
  assert.ok(state.result.enemy);
});

test('v11 morning reports regain the missing before-repair castle reading', () => {
  const state = createState(7, 'normal', 'short');
  startNight(state);
  state.castle.hp -= 37;
  morning(state);
  state.saveVersion = 11;
  delete state.report.castleHp;
  delete state.report.castleMaxHp;
  delete state.report.wallsHeld;
  delete state.report.wallsLost;
  const restored = deserialize(serialize(state));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.report.castleHp, state.castle.maxHp - 37);
  assert.equal(restored.castle.hp, state.castle.hp);
  assert.equal(restored.report.wallsHeld, undefined, 'old reports did not count surviving walls');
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
