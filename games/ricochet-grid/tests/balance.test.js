// Balance gates (VISION: hard but fair). Bots play whole runs; the numbers are the fence, not the goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playRun, passive, randomBot, goodBot } from './bots.js';
import { CONFIG } from '../src/config.js';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

test('the passive bot (buys nothing) falls by wave 6', () => {
  for (const seed of SEEDS) {
    const r = playRun(seed, passive);
    assert.ok(!r.won && r.wave <= 6, `seed ${seed}: wave ${r.wave}`);
  }
});

test('the good bot wins most runs, but not untouched', () => {
  const runs = SEEDS.map(seed => playRun(seed, goodBot()));
  const wins = runs.filter(r => r.won);
  assert.ok(wins.length >= 6, `wins ${wins.length}/8`);
  const mean = wins.reduce((a, r) => a + r.hp, 0) / wins.length;
  assert.ok(mean < 0.7 * CONFIG.core.hp, `mean integrity ${mean}`);
});

test('the random bot does clearly worse than the good bot', () => {
  const good = SEEDS.filter(seed => playRun(seed, goodBot()).won).length;
  const rand = SEEDS.filter(seed => playRun(seed, randomBot(seed)).won).length;
  assert.ok(rand <= good - 3, `random ${rand}, good ${good}`);
});

test('a whole run ends and is fast', () => {
  const t0 = Date.now();
  const r = playRun(11, goodBot());
  assert.ok(r.won || r.state.phase === 'lost');
  assert.ok(Date.now() - t0 < 10000);
});
