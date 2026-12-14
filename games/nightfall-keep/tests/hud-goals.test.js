// NK-151: the goal box shows rows (siege, boss, keep step, endless) instead of a text block.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { goalRows } from '../src/hud-goals.js';

const kinds = (rows) => rows.map(r => r.kind);

test('goal box: a quiet first night shows nothing', () => {
  const state = createState(1, 'normal', 'graupass');
  assert.deepEqual(goalRows(state), []);
});

test('goal box: siege nights show the growth, the boss night and the keep step with its gain', () => {
  const state = createState(1, 'normal', 'graupass');
  const map = CONFIG.campaigns.graupass;
  const boss = Math.max(...Object.keys(map.siege.bosses).map(Number));
  state.night = boss;
  const rows = goalRows(state);
  assert.deepEqual(kinds(rows), ['siege', 'boss', 'keep']);
  assert.equal(rows[1].alert, true);
  assert.deepEqual(rows[1].values, ['heute Nacht']);
  const keep = rows[2];
  assert.equal(keep.level, 0);
  assert.equal(keep.step, 'Steinmetz an die Felsen');
  assert.equal(keep.gains[0], `🪙 +${CONFIG.castle.stageIncome[1] - CONFIG.castle.stageIncome[0]} am Morgen`);
  state.night = boss - 1;
  assert.deepEqual(goalRows(state)[1].values, ['Nacht ' + boss]);
});

test('goal box: no keep step at night or while the guide leads', () => {
  const state = createState(1, 'normal', 'graupass');
  state.night = CONFIG.castle.goalNight;
  assert.deepEqual(kinds(goalRows(state)), ['keep']);
  assert.deepEqual(goalRows(state, true), []);
  state.phase = 'night';
  assert.deepEqual(goalRows(state), []);
});

test('goal box: Endlos names the nights survived and the next pressure; the citadel always shows its keep goal', () => {
  const endless = createState(1, 'normal', 'endless');
  endless.night = 30;
  const rows = goalRows(endless);
  assert.deepEqual(rows[0].values, ['Überstanden: 29']);
  assert.match(rows[1].values[0], /^\+\d/);
  const citadel = createState(1, 'normal', 'citadel');
  const keep = goalRows(citadel).find(r => r.kind === 'keep');
  assert.equal(keep.max, CONFIG.campaigns.citadel.targetLevel);
  assert.equal(keep.step, 'Steinmetz an die Felsen');
});
