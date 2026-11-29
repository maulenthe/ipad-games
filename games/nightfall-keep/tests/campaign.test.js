import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION, step } from '../src/sim/state.js';
import { lastNight, victoryResult } from '../src/sim/campaign.js';
import { startNight, morning } from '../src/sim/day.js';
import { archerCampaignBot, DT, passiveBot, runNight, wallCampaignBot } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { planNight } from '../src/sim/waves.js';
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

test('short campaign finishes in 20–30 minutes with either walls or archers', () => {
  for (const seed of [3, 7, 13, 17, 31]) {
    for (const [bot, walls] of [[wallCampaignBot, true], [archerCampaignBot, false]]) {
      const state = createState(seed, 'normal', 'short');
      let playedSeconds = 0;
      while (state.phase === 'day') {
        bot.day(state);
        // Include a short review of the road preview before ending each day.
        const reviewSeconds = 12;
        for (let i = 0; i < reviewSeconds / DT; i++) step(state, DT);
        playedSeconds += reviewSeconds;
        runNight(state);
      }
      assert.equal(state.phase, 'won', 'seed ' + seed + ', walls ' + walls);
      assert.equal(state.night, 10);
      assert.equal(state.slots.some(({ building }) => building?.type === 'palisade'), walls);
      playedSeconds += state.time;
      assert.ok(playedSeconds >= 20 * 60 && playedSeconds <= 30 * 60, 'party seconds ' + playedSeconds);
    }
    const idle = createState(seed, 'normal', 'short');
    while (idle.phase === 'day') runNight(idle, passiveBot.night);
    assert.equal(idle.phase, 'lost');
    assert.ok(idle.night < 5);
    assert.ok(idle.result.direction);
    assert.ok(idle.result.enemy);
  }
});

test('the final wave schedules the king last and its preview matches the reinforcements', () => {
  const state = createState(7, 'normal', 'short');
  const night = CONFIG.nights.shortCampaign;
  const wave = planNight(state, night);
  const king = wave.queue.find(({ type }) => type === 'king');
  assert.ok(king);
  assert.equal(king.t, (CONFIG.nights.shortAssaults.at(-1) - 1) * CONFIG.nights.shortAssaultInterval);
  assert.equal(wave.queue.filter(({ type }) => type === 'king').length, 1);
  assert.equal(wave.attacks.reduce((total, { counts }) =>
    total + Object.values(counts).reduce((sum, count) => sum + count, 0), 0), wave.queue.length);
  assert.ok(wave.queue.some(({ t, pathId }) => t < king.t && pathId !== king.pathId));
});

test('a collapsed wall on the fatal road is named in the result', () => {
  const state = createState(7, 'normal', 'short');
  const { pathId } = state.wave.attacks[0];
  const path = state.paths[pathId];
  const wall = state.slots[path.walls[0].slot];
  assert.ok(applyAction(state, { type: 'build', building: 'palisade', slot: wall.id }).ok);
  wall.building.hp = 1;
  state.castle.hp = 1;
  runNight(state);
  assert.equal(state.phase, 'lost');
  assert.ok(wall.building.ruined);
  assert.equal(state.result.direction, state.regions[path.sourceId].name);
  assert.equal(state.result.breach, state.regions[wall.regionId].name);
});

test('an in-progress v10 night keeps its queue and initializes breach tracking', () => {
  const state = createState(7, 'normal', 'short');
  state.night = 4;
  state.wave = planNight(state, state.night);
  startNight(state);
  step(state, DT);
  state.saveVersion = 10;
  delete state.nightReport.breaches;
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual(loaded.wave, state.wave);
  assert.equal(loaded.nightTime, DT);
  assert.deepEqual(loaded.nightReport.breaches, []);
});
