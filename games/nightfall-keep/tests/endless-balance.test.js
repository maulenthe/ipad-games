import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { endlessPressure, planNight, waveTotal } from '../src/sim/waves.js';
import { playGame, solidBot } from './helpers.js';

const seeds = [3, 7, 13, 17, 31];

test('Endlos gains 40 percent of the base enemies every other night after the campaign', () => {
  assert.equal(endlessPressure(31), 0);
  assert.equal(endlessPressure(32), 0.40);
  assert.equal(endlessPressure(33), 0.40);
  assert.equal(endlessPressure(34), 0.80);
  const early = planNight(createState(7, 'normal', 'endless'), 31);
  const late = planNight(createState(7, 'normal', 'endless'), 34);
  assert.ok(waveTotal(late) > waveTotal(early));
});

test('the defensive Endlos bot always reaches a loss and the median is before night 40', () => {
  const limit = 60;
  const endings = seeds.map(seed => {
    const state = createState(seed, 'normal', 'endless');
    const result = playGame(state, solidBot, limit);
    assert.equal(result.phase, 'lost', `seed ${seed}, night ${result.night}`);
    assert.ok(result.night <= limit);
    return result.night;
  }).sort((a, b) => a - b);
  const median = endings[Math.floor(endings.length / 2)];
  assert.ok(median >= 30 && median < 40, `nights ${endings.join(', ')}`);
});
