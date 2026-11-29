import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { lastNight, victoryResult } from '../src/sim/campaign.js';
import { startNight, morning } from '../src/sim/day.js';
import { passiveBot, playGame, solidBot, turtleBot } from './helpers.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

test('the short campaign finishes at its tenth night and rates the castle before repairs', () => {
  const state = createState(2, 'normal', 'short');
  state.night = lastNight(state);
  startNight(state);
  state.castle.hp = 1;
  assert.deepEqual(victoryResult(state), { stars: 2, castle: false, buildings: true });
  morning(state);
  assert.equal(state.phase, 'won');
  assert.equal(state.night, 10);
  assert.equal(state.result.stars, 2);
});

test('a v9 save retains the classic campaign', () => {
  const state = createState(2);
  state.saveVersion = 9;
  state.night = 12;
  delete state.result;
  delete state.campaign;
  const loaded = deserialize(serialize(state));
  assert.equal(lastNight(loaded), 30);
  assert.equal(loaded.night, 12);
  assert.equal(loaded.result, null);
});

test('two active strategies survive the short reference campaign but a passive realm falls', () => {
  const seed = 7;
  for (const bot of [turtleBot, solidBot]) {
    const state = createState(seed, 'normal', 'short');
    assert.equal(playGame(state, bot).phase, 'won');
  }
  const idle = createState(seed, 'normal', 'short');
  assert.equal(playGame(idle, passiveBot).phase, 'lost');
  assert.ok(idle.night < lastNight(idle));
  assert.ok(idle.result.direction);
  assert.ok(idle.result.enemy);
});
