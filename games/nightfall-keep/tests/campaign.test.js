import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION, step } from '../src/sim/state.js';
import { castleProjectLevel, lastNight, nightLabel, registerResult, victoryResult } from '../src/sim/campaign.js';
import { startNight, morning } from '../src/sim/day.js';
import { archerCampaignBot, DT, passiveBot, runNight, solidBot, wallCampaignBot } from './helpers.js';
import { applyAction, conquestInfo } from '../src/sim/actions.js';
import { planNight, waveDef } from '../src/sim/waves.js';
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

test('expansion is viable in Kronland on hard across different maps', () => {
  let wins = 0;
  for (const seed of [3, 7, 13, 17, 31]) {
    const state = createState(seed, 'hard', 'short');
    while (state.phase === 'day') {
      solidBot.day(state);
      runNight(state);
    }
    assert.ok(state.stats.conquered > 0, `seed ${seed}: conquered a region`);
    if (state.phase === 'won') {
      wins++;
      assert.ok(state.time >= 20 * 60 && state.time <= 30 * 60, `seed ${seed}: ${state.time} s`);
    }
  }
  assert.ok(wins >= 4, `${wins}/5 wins with expansion`);
});

test('the final wave schedules the king last and its preview matches the reinforcements', () => {
  const state = createState(7, 'normal', 'short');
  const night = CONFIG.nights.shortCampaign;
  const wave = planNight(state, night);
  const king = wave.queue.find(({ type }) => type === 'king');
  assert.ok(king);
  const schedule = CONFIG.nights.campaignAssaults.short;
  assert.equal(king.t, (schedule.rounds.at(-1) - 1) * schedule.interval);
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

test('Steinkrone puts the quarry in the east and finishes with an intact level 3 castle project', () => {
  const state = createState(7, 'normal', 'citadel');
  const quarry = state.regions.find(({ key }) => key === 'e1');
  assert.equal(quarry.name, 'Kronstein');
  assert.equal(quarry.feature, 'quarry');
  assert.equal(state.gold, CONFIG.economy.startGold + CONFIG.campaigns.citadel.startingGoldBonus);
  const slot = state.slots.find(({ regionId, feature }) => regionId === quarry.id && feature === 'quarry');
  const buildSlot = state.slots.find(({ kind }) => kind === 'build');
  state.gold = 1000;
  assert.ok(applyAction(state, { type: 'build', building: 'barracks', slot: buildSlot.id }).ok);
  assert.ok(applyAction(state, { type: 'conquer', region: quarry.id }).ok);
  assert.ok(applyAction(state, { type: 'build', building: 'mason', slot: slot.id }).ok);
  assert.equal(castleProjectLevel(state), 1);
  assert.ok(applyAction(state, { type: 'upgrade', slot: slot.id, path: 'keep' }).ok);
  assert.equal(castleProjectLevel(state), 2);
  assert.ok(applyAction(state, { type: 'upgrade', slot: slot.id, path: 'keep' }).ok);
  assert.equal(castleProjectLevel(state), 3);
  state.night = lastNight(state);
  startNight(state);
  morning(state);
  assert.equal(state.phase, 'won');
  const meta = { records: {} };
  assert.equal(registerResult(meta, state), true);
  assert.equal(registerResult(meta, state), false);
  assert.equal(meta.records['citadel:normal'], state.result.stars);
});

test('surviving Steinkrone without completing the castle project gives a distinct defeat', () => {
  const state = createState(7, 'normal', 'citadel');
  state.night = lastNight(state);
  startNight(state);
  morning(state);
  assert.equal(state.phase, 'lost');
  assert.deepEqual(state.result, { objectiveMissed: true });
});

test('a quarry-first defense saves for the castle until night 9 or 10 and an idle kingdom falls', () => {
  for (const seed of [3, 7, 13, 17, 31]) {
    const state = createState(seed, 'normal', 'citadel');
    const quarry = state.regions.find(({ key }) => key === 'e1');
    const slot = state.slots.find(({ regionId, feature }) => regionId === quarry.id && feature === 'quarry');
    let completionNight;
    while (state.phase === 'day') {
      if (!quarry.owned && state.night >= 4 && state.gold >= 60) {
        applyAction(state, { type: 'conquer', region: quarry.id });
      }
      if (quarry.owned && state.gold >= 30) {
        if (!slot.building) applyAction(state, { type: 'build', building: 'mason', slot: slot.id });
        else if (slot.building.ruined) applyAction(state, { type: 'rebuild', slot: slot.id });
        else if (slot.building.level < 3) applyAction(state, { type: 'upgrade', slot: slot.id, path: 'keep' });
      }
      solidBot.day(state);
      if (castleProjectLevel(state) === 3) completionNight ??= state.night;
      runNight(state);
      if (state.report?.night === 6) assert.ok(state.report.seconds <= 90, `seed ${seed}: ${state.report.seconds} s`);
    }
    assert.equal(state.phase, 'won', 'seed ' + seed);
    assert.equal(castleProjectLevel(state), 3);
    assert.ok(completionNight >= 9 && completionNight <= 10, `seed ${seed}: night ${completionNight}`);
    assert.ok(state.time >= 20 * 60 && state.time <= 30 * 60, 'party seconds ' + state.time);

    const idle = createState(seed, 'normal', 'citadel');
    while (idle.phase === 'day') runNight(idle);
    assert.equal(idle.phase, 'lost');
    assert.ok(idle.night < 5);
  }
});

test('Endlos ramps past night 30, retains attack paths and tracks the best defense', () => {
  const state = createState(7, 'normal', 'endless');
  const frontier = state.regions.at(-1);
  for (const region of state.regions) region.owned = region !== frontier;
  const slot = state.slots.find(({ kind }) => kind === 'build');
  state.gold = 1000;
  assert.ok(applyAction(state, { type: 'build', building: 'barracks', slot: slot.id }).ok);
  assert.equal(conquestInfo(state, frontier).completesRealm, true);
  assert.ok(applyAction(state, { type: 'conquer', region: frontier.id }).ok);
  assert.equal(state.paths.length, state.regions.filter(({ ring }) => ring === CONFIG.map.rings).length);
  assert.ok(state.paths.every(({ sourceId }) => state.regions[sourceId].ring === CONFIG.map.rings));
  state.night = 30;
  state.wave = planNight(state, state.night);
  startNight(state);
  morning(state);
  assert.equal(state.phase, 'day');
  assert.equal(nightLabel(state), 'Nacht 31');
  assert.equal(lastNight(state), null);
  assert.equal(waveDef(31, 'endless').boss, null);
  assert.ok(waveDef(35, 'endless').boss);
  assert.ok(planNight(state, 35).queue.length > 0);
  const loaded = deserialize(serialize(state));
  assert.equal(loaded.campaign, 'endless');
  assert.deepEqual(loaded.paths, state.paths);
  const meta = { records: {} };
  loaded.phase = 'lost';
  assert.equal(registerResult(meta, loaded), true);
  assert.equal(meta.records['endless:normal'], 30);
  loaded.night = 27;
  assert.equal(registerResult(meta, loaded), false);
  assert.equal(meta.records['endless:normal'], 30);
});

test('v14 games keep their original campaign, night and geography', () => {
  for (const campaign of ['short', 'classic']) {
    const state = createState(7, 'normal', campaign);
    state.saveVersion = 14;
    state.night = 8;
    const loaded = deserialize(serialize(state));
    assert.equal(loaded.saveVersion, SAVE_VERSION);
    assert.equal(loaded.campaign, campaign);
    assert.equal(loaded.night, 8);
    assert.deepEqual(loaded.regions, state.regions);
    assert.deepEqual(loaded.paths, state.paths);
  }
});
