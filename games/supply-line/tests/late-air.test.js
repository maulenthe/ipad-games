// Paket B 08.12. (Gesellschafter: „F zu kompliziert“, CEO: „Säure und Flak lohnen sich nicht“, „späte Wellen fragen
// nichts“): the late waves of chapter III bring air squadrons. The flak has work there – its burst hits the whole
// flock – and the main bots lose a few ♥ in the late waves instead of none. Gletscher and Polarnacht also grow in HP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { playBot, masterTier, run } from './helpers.js';
import { BRIDGE_E } from './bots-eis.js';
import { ICE_G } from './bots-glacier.js';
import { BRIDGE_P } from './bots-polar.js';

test('the late waves of chapter III bring squadrons of at least 24 flyers', () => {
  const flocks = CONFIG.campaign.late.c3.waves.flat().filter((g) => g?.[0] === 'flyer');
  assert.ok(flocks.length >= 3 && flocks.every((g) => g[1] >= 24), JSON.stringify(flocks));
  assert.equal(CONFIG.maps.gletscher.campaign.lateHp, 2); // own face 08.12.: the forefield needs a steeper late ramp
  assert.equal(CONFIG.maps.polarnacht.campaign.lateHp, 1.8); // own face 08.12.: 1.5; probe Meisterstufe 09.12.: 1.8
});

function flakPerGold(s) {
  let gold = 0;
  let dealt = 0;
  for (const b of s.buildings.filter((x) => x.type === 'flak')) {
    const d = CONFIG.buildings.flak;
    gold += d.cost;
    b.ups.forEach((n, p) => { for (let i = 0; i < n; i++) gold += d.paths[p].tiers[i].cost; });
    dealt += b.dealt ?? 0;
  }
  return dealt / gold;
}

for (const [mapId, orders] of [['gletscher', ICE_G], ['polarnacht', BRIDGE_P]]) {
  test(`${mapId}: the main bot wins, the late waves cost it ♥, the flak deals ≥ 20 damage per gold`, () => {
    // Polarnacht (probe Meisterstufe): the main bot puts tier 3 on the heavy line.
    const s = playBot(orders, { mapId, rules: 'campaign', difficulty: 'normal', spend: true, ...(mapId === 'polarnacht' ? { tierCap: 2, each: masterTier(0) } : {}) });
    assert.equal(s.phase, 'won');
    const old = CONFIG.maps[mapId].campaign.hpRamp[0];
    const before = s.stats.history.find((h) => h.wave === old).lives;
    assert.ok(before - s.lives >= 2, `late waves: ${before} → ${s.lives} ♥`);
    assert.ok(flakPerGold(s) >= 20, `flak ${Math.round(flakPerGold(s))} damage per gold`);
  });
}

// QA-Spaß 14.12. (Eisgang 27 waves, 5/10: „ab W21 nichts gebaut und mit 9 ♥ gewonnen, 3.159 Gold übrig“): the late
// waves ask for the saved gold. The main bot to W21, then no build, falls; with towers for the gold (grow) it holds.
test('eisgang: idle from W21 falls in the late waves, towers for the saved gold hold; the flak deals ≥ 20 damage per gold', (t) => {
  const opts = { mapId: 'eisgang', rules: 'campaign', difficulty: 'normal', spend: true };
  const idle = playBot(BRIDGE_E, { ...opts, untilWave: 21 });
  assert.equal(idle.phase, 'build');
  run(idle, 7200);
  assert.equal(idle.phase, 'lost', `idle from W21: ${idle.lives} ♥`);
  assert.ok(idle.wave >= 23, `idle falls late, not at once: W${idle.wave}`);
  const grow = playBot(BRIDGE_E, { ...opts, grow: true });
  assert.equal(grow.phase, 'won');
  assert.ok(grow.lives >= 10, `grow ${grow.lives} ♥`);
  assert.ok(flakPerGold(grow) >= 20, `flak ${Math.round(flakPerGold(grow))} damage per gold`);
  const easy = playBot(BRIDGE_E, { ...opts, difficulty: 'easy', untilWave: 21 });
  run(easy, 7200);
  assert.equal(easy.phase, 'won', 'Leicht forgives an idle end');
  t.diagnostic(`Eisgang: ohne Bau ab W21 Niederlage W${idle.wave} · mit Türmen ${grow.lives} ♥ · Leicht ohne Bau ${easy.lives} ♥`);
});
