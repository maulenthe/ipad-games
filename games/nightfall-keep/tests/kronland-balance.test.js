import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { createState } from '../src/sim/state.js';
import { planNight, waveTotal } from '../src/sim/waves.js';
import { archerCampaignBot, runNight, turtleBot, wallCampaignBot } from './helpers.js';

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
    const results = bot => seeds.map(seed => {
      const state = createState(seed, 'hard', 'short');
      let castleHp = state.castle.hp;
      while (state.phase === 'day') {
        bot.day(state);
        runNight(state);
        castleHp = Math.min(castleHp, state.report.castleHp);
      }
      const paths = new Set(state.slots.map(({ building }) => building?.path).filter(Boolean));
      return { won: state.phase === 'won', castleHp, paths };
    });
    const median = outcomes => outcomes.map(result => result.castleHp).sort((a, b) => a - b)[Math.floor(seeds.length / 2)];
    const fortifiedLongbows = {
      day(state) {
        for (const { id, building } of state.slots) {
          if (building?.type === 'archer' && !building.ruined && building.level < 3) {
            applyAction(state, { type: 'upgrade', slot: id, path: 'longbow' });
          }
        }
        wallCampaignBot.day(state);
      },
    };
    const walls = results(wallCampaignBot);
    const bows = results(archerCampaignBot);
    const combined = results(fortifiedLongbows);
    const wallWins = walls.filter(result => result.won).length;
    const bowWins = bows.filter(result => result.won).length;
    const withTraps = median(results(turtleBot));
    const withoutTraps = median(results({ day: state => turtleBot.day(state, false) }));
    assert.ok(wallWins >= bowWins && wallWins > 0, 'with stone walls ' + wallWins + ', with longbows ' + bowWins);
    assert.ok(median(walls) >= median(bows) * 0.9, `stone walls ${median(walls)} LP, longbows ${median(bows)} LP`);
    assert.ok(combined.every(({ won, paths }) => won && paths.has('stone') && paths.has('longbow')));
    assert.ok(median(combined) >= median(bows),
      `fortified longbows ${median(combined)} LP, pure longbows ${median(bows)} LP`);
    assert.ok(withTraps > withoutTraps, `with fire traps ${withTraps} LP, without them ${withoutTraps} LP`);
  } finally {
    difficulty.enemies = previous;
  }
});
