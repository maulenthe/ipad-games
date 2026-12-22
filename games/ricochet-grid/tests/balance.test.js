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

test('the good bot that aims and flicks wins about half of its runs at danger 0; without hands it rarely wins', () => {
  const runs = SEEDS.map(seed => playRun(seed, goodBot(), { hands: pilot() }));
  const wins = runs.filter(r => r.won).map(r => r.hp).sort((a, b) => a - b);
  assert.ok(wins.length >= 10 && wins.length <= 22, `wins ${wins.length}/${SEEDS.length}`);
  const median = wins[Math.floor((wins.length - 1) / 2)];
  assert.ok(median < 0.9 * CONFIG.core.hp, `median integrity ${median} of ${wins}`);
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
