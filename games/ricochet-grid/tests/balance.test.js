// Balance gates (VISION: hard but fair). Bots play whole runs; the numbers are the fence, not the goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playRun, passive, randomBot, goodBot, pilot } from './bots.js';
import { CONFIG } from '../src/config.js';

// 32 seeds: a run swings a lot with its offers; fewer seeds make the fence move with every small change.
const SEEDS = Array.from({ length: 32 }, (_, i) => i + 1);

// Since v0.11.0 the player aims and steers: the fence for "a good player" is the good bot with hands (pilot: one
// gesture every 1.5 s at most). Measured in v0.12.0 over 32 seeds: passive falls in wave 4, hands alone reach wave 7–8,
// good bot with hands wins 17 (median core 81), without hands 4; the random bot wins none, 4 runs pass wave 14.
// v0.15.0 (fewer, tougher enemies that hit harder; CEO goal: a first win in 3–6 tries): good bot with hands wins 13 of
// 32 (median core over 64 seeds 57; over 96 seeds 38 wins, median 50), without hands 1; the random bot wins none, 3 runs
// pass wave 14. The waves of a win take 13–14.3 min.
// Fence tightened: wins 10–22 → 8–14; median core < 90 → < 60, taken over 64 seeds (with ten wins the median of 32
// seeds jumps by 30 with any change).
test('the passive bot (buys nothing, never touches a unit) falls by wave 5', () => {
  for (const seed of SEEDS) {
    const r = playRun(seed, passive);
    assert.ok(!r.won && r.wave <= 5, `seed ${seed}: wave ${r.wave}`);
  }
});

test('hands alone do not carry a run: flicking the start unit without buying falls by wave 9', () => {
  for (const seed of SEEDS) {
    const r = playRun(seed, passive, { hands: pilot() });
    assert.ok(!r.won && r.wave <= 9 && r.wave >= 5, `seed ${seed}: wave ${r.wave}`);
  }
});

// v0.12 removed the trap boosts (loan, stock, glass cannon …): a random pick is never a bad one any more, so a lucky
// random run may now fall only in wave 19 or 20 (fence 18 → 20). It still never wins.
test('the random bot never wins; at most four runs in 32 get past wave 14', () => {
  const runs = SEEDS.map(seed => playRun(seed, randomBot(seed)));
  assert.ok(runs.every(r => !r.won), 'no win');
  const late = runs.filter(r => r.wave >= 15).length;
  assert.ok(late <= 4, `${late} runs reached wave 15`);
  assert.ok(runs.every(r => r.wave <= 20));
});

test('the good bot that aims and flicks wins about a third of its runs at danger 0, close; without hands it rarely wins', () => {
  const runs = SEEDS.map(seed => playRun(seed, goodBot(), { hands: pilot() }));
  const wins = runs.filter(r => r.won).map(r => r.hp).sort((a, b) => a - b);
  assert.ok(wins.length >= 8 && wins.length <= 14, `wins ${wins.length}/${SEEDS.length}`);
  const more = [...wins, ...SEEDS.map(seed => playRun(seed + 32, goodBot(), { hands: pilot() })).filter(r => r.won).map(r => r.hp)]
    .sort((a, b) => a - b);
  const median = more[Math.floor((more.length - 1) / 2)];
  assert.ok(median < 0.6 * CONFIG.core.hp, `median integrity ${median} of ${more}`);
  // A run lasts 15–20 minutes: the waves of a win take 12–15 of them (the workshops the rest).
  for (const r of runs.filter(o => o.won)) {
    const min = r.ticks.reduce((a, b) => a + b, 0) / CONFIG.tickRate / 60;
    assert.ok(min >= 12 && min <= 15, `waves of a win take ${min.toFixed(1)} min`);
  }
  assert.ok(runs.filter(r => r.won || r.wave >= 10).length >= 28, 'nearly every run reaches the boss');
  const still = SEEDS.filter(seed => playRun(seed, goodBot()).won).length;
  assert.ok(still <= 6, `${still} wins without hands`);
});

test('a whole run ends and is fast', () => {
  const t0 = Date.now();
  const r = playRun(11, goodBot(), { hands: pilot() });
  assert.ok(r.won || r.state.phase === 'lost');
  assert.ok(Date.now() - t0 < 10000);
});
