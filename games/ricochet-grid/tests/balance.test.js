// Balance gates (VISION: hard but fair). Bots play whole runs; the numbers are the fence, not the goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playRun, passive, randomBot, goodBot } from './bots.js';
import { CONFIG } from '../src/config.js';

// 32 seeds: a run swings a lot with its offers; fewer seeds make the fence move with every small change.
const SEEDS = Array.from({ length: 32 }, (_, i) => i + 1);

test('the passive bot (buys nothing) falls by wave 6', () => {
  for (const seed of SEEDS) {
    const r = playRun(seed, passive);
    assert.ok(!r.won && r.wave <= 6, `seed ${seed}: wave ${r.wave}`);
  }
});

test('the random bot never wins; at most two runs in 32 get past wave 14', () => {
  const runs = SEEDS.map(seed => playRun(seed, randomBot(seed)));
  assert.ok(runs.every(r => !r.won), 'no win');
  const late = runs.filter(r => r.wave >= 15).length;
  assert.ok(late <= 2, `${late} runs reached wave 15`);
  assert.ok(runs.every(r => r.wave <= 18));
});

test('the good bot wins some runs and wins them closely: the median win ends below 40 % integrity', () => {
  const runs = SEEDS.map(seed => playRun(seed, goodBot()));
  const wins = runs.filter(r => r.won).map(r => r.hp).sort((a, b) => a - b);
  assert.ok(wins.length >= 5 && wins.length <= 20, `wins ${wins.length}/${SEEDS.length}`);
  const median = wins[Math.floor((wins.length - 1) / 2)];
  assert.ok(median < 0.4 * CONFIG.core.hp, `median integrity ${median} of ${wins}`);
  assert.ok(runs.filter(r => r.won || r.wave >= 10).length >= 24, 'most runs reach the boss');
});

test('a whole run ends and is fast', () => {
  const t0 = Date.now();
  const r = playRun(11, goodBot());
  assert.ok(r.won || r.state.phase === 'lost');
  assert.ok(Date.now() - t0 < 10000);
});
