// Balance gates (VISION: hard but fair). Bots play whole runs; the numbers are the fence, not the goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playRun, passive, randomBot, goodBot } from './bots.js';
import { CONFIG } from '../src/config.js';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

test('the passive bot (buys nothing) falls by wave 6', () => {
  for (const seed of SEEDS) {
    const r = playRun(seed, passive);
    assert.ok(!r.won && r.wave <= 6, `seed ${seed}: wave ${r.wave}`);
  }
});

test('the random bot never wins and falls by wave 15', () => {
  for (const seed of SEEDS) {
    const r = playRun(seed, randomBot(seed));
    assert.ok(!r.won && r.wave <= 15, `seed ${seed}: wave ${r.wave}`);
  }
});

test('the good bot wins some runs, never untouched: a win ends below 40 % integrity', () => {
  const runs = SEEDS.map(seed => playRun(seed, goodBot()));
  const wins = runs.filter(r => r.won);
  assert.ok(wins.length >= 3 && wins.length <= 9, `wins ${wins.length}/${SEEDS.length}`);
  for (const r of wins) assert.ok(r.hp < 0.4 * CONFIG.core.hp, `integrity ${r.hp}`);
  assert.ok(runs.filter(r => r.won || r.wave >= 10).length >= 8, 'most runs reach the boss');
});

test('light stays scarce: a winning run ends with little left', () => {
  const wins = SEEDS.map(seed => playRun(seed, goodBot())).filter(r => r.won);
  for (const r of wins) assert.ok(r.light < 120, `light left ${r.light}`);
});

test('a whole run ends and is fast', () => {
  const t0 = Date.now();
  const r = playRun(11, goodBot());
  assert.ok(r.won || r.state.phase === 'lost');
  assert.ok(Date.now() - t0 < 10000);
});
