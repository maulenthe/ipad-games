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
  for (const campaign of ['short', 'classic', 'citadel', 'endless']) {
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

test('Endlos remembers the last six nights before repairs even across saving and loading', () => {
  const state = createState(7, 'normal', 'endless');
  const cap = CONFIG.nights.endless.reportNights;
  const maxHp = state.castle.maxHp;
  for (let night = 1; night <= cap + 1; night++) {
    startNight(state);
    state.castle.hp -= night * 10;
    morning(state);
    assert.equal(state.castle.hp, maxHp);
  }
  const expected = Array.from({ length: cap }, (_, i) => ({ night: i + 2, hp: maxHp - (i + 2) * 10, maxHp }));
  assert.deepEqual(state.castleHistory, expected);
  assert.deepEqual(deserialize(serialize(state)).castleHistory, expected);
});

test('a version 17 Endlos save keeps its exact attack and recovers only the known castle reading', () => {
  const old = createState(7, 'normal', 'endless');
  old.night = 10;
  startNight(old);
  old.castle.hp -= 37;
  morning(old);
  old.saveVersion = 17;
  delete old.castleHistory;
  const restored = deserialize(serialize(old));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.deepEqual(restored.wave, old.wave);
  assert.deepEqual(restored.report, old.report);
  assert.deepEqual(restored.castleHistory, [{ night: 10, hp: old.castle.maxHp - 37, maxHp: old.castle.maxHp }]);
  startNight(old);
  assert.deepEqual(deserialize(serialize(old)).castleHistory, []);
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

test('the morning income chart accounts for houses, other buildings and decrees without paying twice', () => {
  const state = createState(7);
  state.gold = 1000;
  state.council.points = 10;
  const slots = state.slots.filter(slot => slot.kind === 'build' && slot.regionId === 0);
  assert.ok(applyAction(state, { type: 'build', slot: slots[0].id, building: 'house' }).ok);
  const mine = state.slots.find(slot => slot.feature === CONFIG.buildings.mine.feature);
  state.regions[mine.regionId].owned = true;
  assert.ok(applyAction(state, { type: 'build', slot: mine.id, building: 'mine' }).ok);
  assert.ok(applyAction(state, { type: 'buyDecree', id: 'tax' }).ok);
  const gold = state.gold;
  startNight(state);
  morning(state);
  const sources = state.report.incomeSources;
  assert.equal(sources.keep, CONFIG.economy.castleIncome);
  assert.equal(sources.houses, CONFIG.buildings.house.income);
  assert.equal(sources.workplaces, CONFIG.buildings.mine.income);
  assert.equal(sources.council, CONFIG.council.nodes.tax.gold);
  assert.equal(state.gold - gold, state.report.income);
  assert.equal(state.report.income, Object.values(sources).reduce((sum, amount) => sum + amount, 0));
});

test('v15 dawn keeps its total when sources are unknown and a saved fight produces an itemized report', () => {
  const previous = createState(7);
  startNight(previous);
  const running = structuredClone(previous);
  morning(previous);
  previous.saveVersion = 15;
  delete previous.report.incomeSources;
  const loaded = deserialize(serialize(previous));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.report.income, previous.report.income);
  assert.equal(loaded.report.incomeSources, null);
  assert.equal(loaded.gold, previous.gold);
  running.saveVersion = 15;
  const resumed = deserialize(serialize(running));
  assert.equal(resumed.report, null);
  assert.deepEqual(resumed.nightReport, running.nightReport);
  morning(resumed);
  assert.equal(resumed.report.incomeSources.keep, CONFIG.economy.castleIncome);
  assert.deepEqual(deserialize(serialize(resumed)), resumed);
});


test('combat records actual building damage by approach, separately from castle damage', () => {
  const state = createState(7, 'normal', 'short');
  const [tower, house] = state.slots.filter(slot => slot.kind === 'build' && slot.regionId === 0);
  assert.ok(applyAction(state, { type: 'build', slot: tower.id, building: 'archer' }).ok);
  assert.ok(applyAction(state, { type: 'build', slot: house.id, building: 'house' }).ok);
  house.building.hp = 1;
  startNight(state);
  state.wave.next = state.wave.queue.length;
  const [road, alternate] = state.paths;
  for (const [slot, path] of [[tower, road], [tower, road], [tower, alternate], [house, alternate]]) {
    state.enemies.push({ id: state.nextId++, type: 'raider', pathId: path.id, d: 25, off: 0,
      x: slot.x, y: slot.y, ux: 1, uy: 0, hp: 100, maxHp: 100, cd: 0, hit: 0,
      target: { kind: 'slot', id: slot.id } });
  }
  step(state, DT);
  const resumed = deserialize(serialize(state));
  morning(resumed);
  const { damage } = CONFIG.enemies.raider;
  assert.equal(resumed.report.castleDamage, 0);
  assert.deepEqual(resumed.report.damagedBuildings, [
    { type: 'archer', name: CONFIG.buildings.archer.name, direction: state.regions[road.sourceId].name,
      damage: 3 * damage, ruined: false, multipleDirections: true },
    { type: 'house', name: CONFIG.buildings.house.name, direction: state.regions[alternate.sourceId].name,
      damage: 1, ruined: true, multipleDirections: false },
  ]);
});

test('v16 retains the previous road total and only attributes new hits when a saved night resumes', () => {
  const state = createState(7, 'normal', 'short');
  const slot = state.slots.find(candidate => candidate.kind === 'build' && candidate.regionId === 0);
  assert.ok(applyAction(state, { type: 'build', slot: slot.id, building: 'archer' }).ok);
  startNight(state);
  const path = state.paths[0];
  noteDamage(state, path.id, 11);
  const finished = structuredClone(state);
  morning(finished);
  for (const saved of [state, finished]) {
    saved.saveVersion = 16;
    delete saved.nightReport.buildingHits;
    delete saved.nightReport.buildingHitsPartial;
  }
  delete finished.report.damagedBuildings;
  delete finished.report.buildingHitsPartial;
  const legacyReport = deserialize(serialize(finished));
  assert.equal(legacyReport.report.damage, 11);
  assert.equal(legacyReport.report.damagedBuildings, null);
  const resumed = deserialize(serialize(state));
  assert.equal(resumed.saveVersion, SAVE_VERSION);
  assert.deepEqual(resumed.nightReport.buildingHits, {});
  noteDamage(resumed, path.id, 6, slot.id);
  morning(resumed);
  assert.equal(resumed.report.damage, 17);
  assert.equal(resumed.report.damagedBuildings[0].damage, 6);
  assert.equal(resumed.report.buildingHitsPartial, true);
});
