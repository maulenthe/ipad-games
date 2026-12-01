// SL-029: balance of the campaign per difficulty (bot measures in BALANCE.md, 2026-11-30).
// Eisern keeps the enemies of Normal in the campaign (+3 % HP already broke 4 of 5 maps for the
// bot); only 10 lives make it hard. Endless Eisern keeps +15 % HP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';
import { level, levelHp } from '../src/sim/difficulty.js';
import { playBot, LAB_K, PASSIVE } from './helpers.js';
import { TESLA_K } from './bots-kupfer.js';

test('Eisern: campaign enemies as on Normal, endless enemies +15 %', () => {
  const camp = createState(1, 'kohlental', 'iron', 'campaign');
  const norm = createState(1, 'kohlental', 'normal', 'campaign');
  const classic = createState(1, 'kohlental', 'iron', 'classic');
  assert.equal(levelHp(camp), 1);
  assert.equal(levelHp(classic), level('iron').hp);
  assert.ok(level('iron').hp > 1);
  startWave(camp, false); startWave(norm, false); startWave(classic, false);
  assert.equal(camp.waveHp, norm.waveHp);
  assert.ok(classic.waveHp > camp.waveHp);
  assert.ok(camp.lives < norm.lives, 'fewer lives make Eisern hard');
});

// Kohlental: the bot that builds and upgrades at the same time (spend 'mixed', Spielgefühl 2026-12-02).
for (const [mapId, list, spend] of [['kohlental', LAB_K, 'mixed'], ['kupferschlucht', TESLA_K, true]]) {
  test(`${mapId} on Eisern: the good bot wins, but loses lives`, () => {
    const s = playBot(list, { mapId, rules: 'campaign', difficulty: 'iron', spend });
    assert.equal(s.phase, 'won', `lost in wave ${s.wave}`);
    assert.ok(s.lives < level('iron').lives, `${s.lives} lives: Eisern must cost something`);
  });
}

test('Leicht: a passive defence still loses (no auto-win)', () => {
  const s = playBot(PASSIVE, { mapId: 'kohlental', rules: 'campaign', difficulty: 'easy' });
  assert.equal(s.phase, 'lost');
  assert.ok(s.wave <= 6, `passive held until wave ${s.wave}`);
  assert.ok(CONFIG.difficulty.levels.easy.hp < 1);
});
