// Paket B 08.12. (Gesellschafter: „F zu kompliziert“, CEO: „Säure und Flak lohnen sich nicht“, „späte Wellen fragen
// nichts“): the late waves of chapter III bring air squadrons. The flak has work there – its burst hits the whole
// flock – and the main bots lose a few ♥ in the late waves instead of none. Gletscher and Polarnacht also grow in HP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { playBot, masterTier } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';
import { ICE_G } from './bots-glacier.js';
import { BRIDGE_P } from './bots-polar.js';

test('the late waves of chapter III bring squadrons of at least 24 flyers', () => {
  const flocks = CONFIG.campaign.late.c3.waves.flat().filter((g) => g?.[0] === 'flyer');
  assert.ok(flocks.length >= 3 && flocks.every((g) => g[1] >= 24), JSON.stringify(flocks));
  assert.equal(CONFIG.maps.gletscher.campaign.lateHp, 2); // own face 08.12.: the forefield needs a steeper late ramp
  assert.equal(CONFIG.maps.polarnacht.campaign.lateHp, 1.8); // own face 08.12.: 1.5; probe Meisterstufe 09.12.: 1.8
});

for (const [mapId, orders] of [['eisgang', BRIDGE_E], ['gletscher', ICE_G], ['polarnacht', BRIDGE_P]]) {
  test(`${mapId}: the main bot wins, the late waves cost it ♥, the flak deals ≥ 20 damage per gold`, () => {
    // Polarnacht (probe Meisterstufe): the main bot puts tier 3 on the heavy line.
    const s = playBot(orders, { mapId, rules: 'campaign', difficulty: 'normal', spend: true, ...(mapId === 'polarnacht' ? { tierCap: 2, each: masterTier(0) } : {}) });
    assert.equal(s.phase, 'won');
    const old = CONFIG.maps[mapId].campaign.hpRamp[0];
    const before = s.stats.history.find((h) => h.wave === old).lives;
    assert.ok(before - s.lives >= 2, `late waves: ${before} → ${s.lives} ♥`);
    let gold = 0;
    let dealt = 0;
    for (const b of s.buildings.filter((x) => x.type === 'flak')) {
      const d = CONFIG.buildings.flak;
      gold += d.cost;
      b.ups.forEach((n, p) => { for (let i = 0; i < n; i++) gold += d.paths[p].tiers[i].cost; });
      dealt += b.dealt ?? 0;
    }
    assert.ok(dealt / gold >= 20, `flak ${Math.round(dealt / gold)} damage per gold`);
  });
}
