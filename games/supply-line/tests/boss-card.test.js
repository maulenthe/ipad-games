// SL-025: the boss card announces the boss wave in the build phase before it and names the facts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { waveCount, waveGroups } from '../src/sim/waves.js';
import { bossFacts, nextBoss } from '../src/boss.js';

test('nextBoss finds the boss of the next wave only', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const total = waveCount(s);
  const bossWave = [...Array(total).keys()].map((i) => i + 1).find((w) => waveGroups(w, s).some((g) => CONFIG.enemies[g.type].boss));
  assert.ok(bossWave, 'the campaign map has a boss wave');
  s.wave = bossWave - 2;
  assert.equal(nextBoss(s), null, 'two waves before: no announcement yet');
  s.wave = bossWave - 1;
  const n = nextBoss(s);
  assert.equal(n.wave, bossWave);
  assert.ok(CONFIG.enemies[n.type].boss);
  assert.ok(n.facts.includes('Baue vor dem Ruf aus'));
  s.phase = 'lost';
  assert.equal(nextBoss(s), null, 'no announcement after the match');
});

test('bossFacts: hit points first (as a number), armour, lives, what it releases', () => {
  const f = bossFacts('colossus', 1234.4);
  assert.equal(f[0], 1234);
  assert.ok(f.includes(`Panzerung ${CONFIG.enemies.colossus.armor}`));
  assert.ok(f.includes(`kostet ${CONFIG.enemies.colossus.leak} ♥`));
  assert.ok(f.some((x) => typeof x === 'string' && x.startsWith('lässt 12× Schwarm')));
  assert.equal(typeof bossFacts('colossus')[0], 'string', 'without hp the list starts with the armour');
});
