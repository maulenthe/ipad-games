// Balance gates of the order from 25.12.: waiting loses, playing wins, but never without red rings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { play, activeMove, passiveMove } from './bots.js';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

test('level 1: one route and waiting loses in under 3 minutes', () => {
  for (const seed of SEEDS) {
    const { state } = play('scenario', seed, passiveMove);
    assert.equal(state.over.won, false);
    assert.ok(state.time > 60 && state.time < 180, `${state.time}`);
  }
});

for (const [index, level] of CONFIG.levels.entries()) {
  test(`${level.title}: the active bot wins, never without red rings, always with something to do`, () => {
    const runs = SEEDS.map((seed) => play(level.id, seed, activeMove));
    // Since v0.89 the game places new aircraft itself (rewards and buys fly at once where seats are shortest): the bot no longer
    // decides that, and one seed in eight may tip over. Loosened from 8 of 8 to at least 7 of 8 wins; measured over 32 seeds:
    // 32 / 32 / 32 / 29 / 29 / 31 wins for the active bot (before 32 / 30 / 31 / 31 / 32 / 32), and the slow bot wins far more often.
    assert.ok(runs.filter((r) => r.state.over?.won).length >= SEEDS.length - 1, `won ${runs.filter((r) => r.state.over?.won).length} of ${SEEDS.length}`);
    for (const r of runs.filter((x) => x.state.over?.won)) {
      assert.ok(r.rings >= 3, `rings ${r.rings}`);
      assert.ok(r.longestQuiet <= 20, `quiet for ${r.longestQuiet} s`);
      assert.ok(r.state.time > 150 && r.state.time < 300, `${r.state.time}`);
    }
    if (index > 0) assert.ok(runs.some((r) => r.state.over?.won && r.state.over.stars < 3), 'three stars are no gift');
    for (const seed of SEEDS) assert.equal(play(level.id, seed, passiveMove).state.over.won, false);
  });
}

test('level 1 forgives a slow player with one action every 6 seconds', () => {
  assert.ok(SEEDS.filter((seed) => play('scenario', seed, activeMove, { every: 6 }).state.over?.won).length >= 7);
});
