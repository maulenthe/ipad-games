// Balance gates (VISION: hard but fair). Bots play whole runs; the numbers are the fence, not the goal.
// New in v0.16 (the core moves). The runner looks ten times less often than the sim ticks: a player with quick hands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playRun, noShop, stand, runner, goodShop } from './bots.js';
import { CONFIG } from '../src/config.js';

const SEEDS = Array.from({ length: 32 }, (_, i) => i + 1);

test('standing still falls by wave 4 (and lives through wave 1: a beginner may look around)', () => {
  for (const seed of SEEDS) { const r = playRun(seed, noShop, stand); assert.ok(!r.won && r.wave <= 4 && r.wave >= 2, `seed ${seed}: wave ${r.wave}`); }
});

test('dodging without buying falls by wave 9', () => {
  for (const seed of SEEDS) { const r = playRun(seed, noShop, runner()); assert.ok(!r.won && r.wave <= 9 && r.wave >= 4, `seed ${seed}: wave ${r.wave}`); }
});

test('dodging, gathering and buying well wins 8–14 of 32; a win takes 11–12.5 min on the field', () => {
  const runs = SEEDS.map(seed => playRun(seed, goodShop(), runner())), wins = runs.filter(r => r.won);
  assert.ok(wins.length >= 8 && wins.length <= 14, `wins ${wins.length}/${SEEDS.length}`);
  for (const r of wins) assert.ok(r.seconds >= 640 && r.seconds <= 750, `${r.seconds} s`);
  assert.ok(runs.filter(r => r.wave >= 8).length >= 30, 'nearly every run gets to see the middle');
});

test('twenty waves of 20 to 60 seconds, bosses in wave 10 and 20', () => {
  assert.equal(CONFIG.waveTable.length, 20);
  for (const row of CONFIG.waveTable) assert.ok(row.len >= 20 && row.len <= 60);
  CONFIG.waveTable.forEach((row, i) => assert.equal(Object.keys(row.mix).some(t => CONFIG.enemies[t].boss), i === 9 || i === 19));
});
