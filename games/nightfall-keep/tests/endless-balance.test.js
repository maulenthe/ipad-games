import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { endlessPressure, planNight, waveDef, waveTotal } from '../src/sim/waves.js';
import { passiveBot, playGame, runNight, solidBot } from './helpers.js';

const seeds = [3, 7, 13, 17, 31];

test('pressure starts on night ten and adds a rounded share across the front without multiplying the boss', () => {
  const step = CONFIG.nights.endless.rampPerNight;
  assert.equal(endlessPressure(9), 0);
  assert.equal(endlessPressure(10), step);
  assert.equal(endlessPressure(11), 2 * step);
  const def = waveDef(10, 'endless');
  const wave = planNight(createState(7, 'normal', 'endless'), 10);
  const base = def.dirs * def.groups.reduce((n, group) => n + group.count, 0);
  assert.equal(waveTotal(wave), base + Math.round(base * step) + 1);
  assert.equal(wave.queue.filter(({ type }) => type === def.boss).length, 1);
  const raiders = wave.attacks.map(({ counts }) => counts.raider);
  assert.ok(Math.max(...raiders) - Math.min(...raiders) <= 1);
});

test('the defensive Endlos bot always reaches a loss and the median is before night 40', () => {
  const limit = 60;
  let warningRuns = 0;
  const endings = seeds.map(seed => {
    const state = createState(seed, 'normal', 'endless');
    let damagedAfterStart = false;
    while (state.phase === 'day' && state.night <= limit) {
      solidBot.day(state);
      runNight(state);
      if (state.phase === 'day' && state.report.night >= 10 && state.report.castleDamage > 0) damagedAfterStart = true;
    }
    if (damagedAfterStart) warningRuns++;
    assert.equal(state.phase, 'lost', `seed ${seed}, night ${state.night}`);
    assert.ok(state.night <= limit);
    assert.deepEqual(state.castleHistory.at(-1), { night: state.night, hp: 0, maxHp: state.castle.maxHp });
    return state.night;
  }).sort((a, b) => a - b);
  const median = endings[Math.floor(endings.length / 2)];
  assert.ok(median >= 25 && median < 40, `nights ${endings.join(', ')}`);
  assert.ok(warningRuns >= 4, `${warningRuns} runs showed castle damage after the increase and before defeat`);
  const idle = playGame(createState(7, 'normal', 'endless'), passiveBot, 9);
  assert.equal(idle.phase, 'lost');
});
