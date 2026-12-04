// Optional balance measurement: node --test games/supply-line/tests/mastery-balance.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { validTalents } from '../src/sim/talents.js';
import { playBot } from './helpers.js';
import { SOLID_M } from './bots-messing.js';

for (const difficulty of ['easy', 'normal']) test(`compare an attainable endless strategy with and without mastery (${difficulty})`, t => {
  const opts = { seed: 2, mapId: 'messingkueste', difficulty, rules: 'campaign', spend: 'mixed', endless: true, untilWave: 55,
    talents: { quickCarriers: true, wideNet: true, fullTowers: true, bigHub: true, startGold: true, goodTools: true, cheapRaw: true, fieldLab: true, drill: true, bigMags: true, sharpEyes: true, cheapUpgrade: true, spareMag: true } };
  assert.deepEqual(validTalents(opts.talents, 30), opts.talents);
  const original = CONFIG.mastery.costMultiplier;
  let without;
  try {
    CONFIG.mastery.costMultiplier = Number.MAX_SAFE_INTEGER;
    without = playBot(SOLID_M, opts);
  } finally { CONFIG.mastery.costMultiplier = original; }
  const purchases = [];
  const withMastery = playBot(SOLID_M, { ...opts, onWave(s) {
    if (!s.endless) return;
    for (const b of s.buildings) {
      if (!CONFIG.buildings[b.type]?.tower || b.mastery != null) continue;
      const path = b.ups?.findIndex(n => n === CONFIG.upgrades.maxTier) ?? -1;
      if (path < 0) continue;
      const r = applyAction(s, { type: 'upgradeTower', id: b.id, path });
      if (r.ok && r.tier === 4) purchases.push({ wave: s.wave, tower: b.type, path });
    }
  } });
  const mastered = withMastery.buildings.filter(b => b.mastery != null).length;
  t.diagnostic(`ohne Meisterstufe: W${without.wave} (${without.phase}); mit Meisterstufe: W${withMastery.wave} (${withMastery.phase}), ${mastered} Türme, ${purchases.length} Käufe`);
  assert.ok(without.wave >= 15 && withMastery.wave >= 15, 'both strategies must beat the campaign');
  assert.ok(mastered > 0, 'the tested strategy must actually use mastery');
  assert.ok(withMastery.wave > without.wave, 'mastery must help the tested strategy reach a later wave');
});
