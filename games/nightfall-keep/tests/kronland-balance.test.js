import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { planNight, waveTotal } from '../src/sim/waves.js';
import { archerCampaignBot, playGame, turtleBot, wallCampaignBot } from './helpers.js';

const seeds = [3, 7, 13, 17, 31];

test('Kronland has a gentle first wave and escalates into the last three nights', () => {
  const state = createState(7, 'normal', 'short');
  assert.equal(waveTotal(state.wave), 4);
  const { rounds } = CONFIG.nights.campaignAssaults.short;
  assert.ok(rounds.every((amount, i) => i === 0 || amount >= rounds[i - 1]));
  assert.ok(waveTotal(planNight(state, 10)) > waveTotal(planNight(state, 7)));
  const citadel = createState(7, 'normal', 'citadel');
  assert.ok(waveTotal(planNight(state, 10)) > waveTotal(planNight(citadel, 10)));
});

test('at 1.5 times pressure stone walls match longbows and choosing fire traps improves survival', () => {
  const difficulty = CONFIG.difficulty.hard;
  const previous = difficulty.enemies;
  difficulty.enemies = 1.5;
  try {
    const wins = bot => seeds.filter(seed => playGame(createState(seed, 'hard', 'short'), bot).phase === 'won').length;
    const walls = wins(wallCampaignBot);
    const bows = wins(archerCampaignBot);
    const withTraps = wins(turtleBot);
    const withoutTraps = wins({ day: state => turtleBot.day(state, false) });
    assert.ok(walls >= bows && walls > 0, 'with stone walls ' + walls + ', with longbows ' + bows);
    assert.ok(withTraps > withoutTraps, 'with fire traps ' + withTraps + ', without them ' + withoutTraps);
  } finally {
    difficulty.enemies = previous;
  }
});
