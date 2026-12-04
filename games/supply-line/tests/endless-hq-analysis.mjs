// Optional deep diagnostic: node --test games/supply-line/tests/endless-hq-analysis.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { waveCount } from '../src/sim/waves.js';
import { validTalents } from '../src/sim/talents.js';
import { playBot } from './helpers.js';
import { SOLID_M } from './bots-messing.js';

test('endless bot compares HQ IV and V with a strategy without the new stages', t => {
  const opts = { seed: 2, mapId: 'messingkueste', difficulty: 'easy', rules: 'campaign', spend: 'mixed', endless: true, untilWave: 55,
    talents: { quickCarriers: true, wideNet: true, fullTowers: true, bigHub: true, startGold: true, goodTools: true, cheapRaw: true, fieldLab: true, drill: true, bigMags: true, sharpEyes: true, cheapUpgrade: true, spareMag: true } };
  assert.deepEqual(validTalents(opts.talents, 30), opts.talents, 'talent build must be attainable');
  let baselineMax = 1;
  let baseline;
  const stages = CONFIG.endlessHQ.stages;
  try {
    // Keep all ordinary HQ stages and campaign numbers intact; hide only the two new upgrades.
    CONFIG.endlessHQ.stages = stages.map(stage => ({ ...stage, afterWave: Number.MAX_SAFE_INTEGER }));
    baseline = playBot(SOLID_M, { ...opts, onWave(s) {
      const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
      if (s.endless && hq.level < 3) applyAction(s, { type: 'upgradeDepot', id: hq.id });
      baselineMax = Math.max(baselineMax, hq.level);
    } });
  } finally { CONFIG.endlessHQ.stages = stages; }
  assert.equal(baselineMax, 3, 'both strategies must reach HQ III before comparing the new stages');
  let fourOnly;
  let fourOnlyMax = 1;
  try {
    // Isolate HQ IV: V remains locked, all other rules stay identical.
    CONFIG.endlessHQ.stages = stages.map(stage => stage.level === 5 ? { ...stage, afterWave: Number.MAX_SAFE_INTEGER } : stage);
    fourOnly = playBot(SOLID_M, { ...opts, onWave(s) {
      const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
      if (s.endless && hq.level < 4) applyAction(s, { type: 'upgradeDepot', id: hq.id });
      fourOnlyMax = Math.max(fourOnlyMax, hq.level);
    } });
  } finally { CONFIG.endlessHQ.stages = stages; }
  assert.equal(fourOnlyMax, 4, 'the intermediate run must buy only HQ IV');
  let withoutReserve;
  let withoutReserveMax = 1;
  const reserveUnits = CONFIG.endlessHQ.reserveUnits;
  try {
    CONFIG.endlessHQ.stages = stages.map(stage => stage.level === 5 ? { ...stage, afterWave: Number.MAX_SAFE_INTEGER } : stage);
    CONFIG.endlessHQ.reserveUnits = 0;
    withoutReserve = playBot(SOLID_M, { ...opts, onWave(s) {
      const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
      if (s.endless && hq.level < 4) applyAction(s, { type: 'upgradeDepot', id: hq.id });
      withoutReserveMax = Math.max(withoutReserveMax, hq.level);
    } });
  } finally {
    CONFIG.endlessHQ.stages = stages;
    CONFIG.endlessHQ.reserveUnits = reserveUnits;
  }
  assert.equal(withoutReserveMax, 4, 'the reserve control must buy HQ IV');
  const isolateFourth = (patch) => {
    let result;
    let maxLevel = 1;
    try {
      CONFIG.endlessHQ.stages = stages.map(stage => stage.level === 4 ? { ...stage, ...patch }
        : { ...stage, afterWave: Number.MAX_SAFE_INTEGER });
      CONFIG.endlessHQ.reserveUnits = 0;
      result = playBot(SOLID_M, { ...opts, onWave(s) {
        const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
        if (s.endless && hq.level < 4) applyAction(s, { type: 'upgradeDepot', id: hq.id });
        maxLevel = Math.max(maxLevel, hq.level);
      } });
    } finally {
      CONFIG.endlessHQ.stages = stages;
      CONFIG.endlessHQ.reserveUnits = reserveUnits;
    }
    assert.equal(maxLevel, 4, 'the isolated run must buy HQ IV');
    return result;
  };
  const oldRadius = CONFIG.buildings.hq.upgrades[1].radius;
  const oldThroughput = CONFIG.buildings.hq.upgrades[1].throughput;
  const throughputOnly = isolateFourth({ radius: oldRadius });
  const radiusOnly = isolateFourth({ throughput: oldThroughput });
  const purchaseOnly = isolateFourth({ radius: oldRadius, throughput: oldThroughput });
  const freeNoop = isolateFourth({ radius: oldRadius, throughput: oldThroughput, cost: 0 });
  t.diagnostic(`HQ IV ohne Reserve: nur Durchsatz W${throughputOnly.wave}, nur Reichweite W${radiusOnly.wave}; nur Kauf W${purchaseOnly.wave}; kostenlos ohne Effekt W${freeNoop.wave}`);
  const purchases = [];
  const reserveHistory = [];
  let firstFive = null;
  const withHq = playBot(SOLID_M, { ...opts, onWave(s) {
    if (!s.endless) return;
    const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
    if (s.wave >= waveCount(s) + 14 && hq.level === 4) reserveHistory.push([s.wave, Math.round(s.gold)]);
    if (hq.level >= 5) { firstFive ??= s.wave; return; }
    const result = applyAction(s, { type: 'upgradeDepot', id: hq.id });
    if (result.ok) purchases.push({ level: result.level, wave: s.wave, gold: Math.round(s.gold) });
  } });
  const at = (s, wave) => {
    const h = s.stats.history.find(item => item.wave === wave);
    return h && { wave, lives: h.lives, gold: Math.round(h.gold), delivered: h.delivered,
      ready: h.towerTime ? Math.round(100 * h.readyTime / h.towerTime) : null };
  };
  for (const wave of [30, 40]) t.diagnostic(`W${wave} Kontrolle: ${JSON.stringify(at(baseline, wave))}; HQ IV: ${JSON.stringify(at(fourOnly, wave))}; HQ IV/V: ${JSON.stringify(at(withHq, wave))}`);
  t.diagnostic(`Nur HQ IV: W${fourOnly.wave} (${fourOnly.phase}, ${Math.round(fourOnly.time)}s); HQ IV ohne Notreserve: W${withoutReserve.wave} (${withoutReserve.phase}, ${Math.round(withoutReserve.time)}s)`);
  t.diagnostic(`Standard: W${baseline.wave} (${baseline.phase}, ${Math.round(baseline.time)}s, HQ ${baselineMax}); HQ-Fokus: W${withHq.wave} (${withHq.phase}, ${Math.round(withHq.time)}s); Käufe: ${JSON.stringify(purchases)}; V beobachtet ab W${firstFive}; Reserve: ${JSON.stringify(reserveHistory)}`);
  assert.ok(baseline.wave >= waveCount(baseline), 'baseline must beat the campaign');
  assert.ok(withHq.wave >= waveCount(withHq), 'HQ strategy must beat the campaign');
  assert.ok(purchases.some(p => p.level === 4), 'bot must actually buy HQ IV');
  assert.ok(firstFive !== null && firstFive - waveCount(withHq) >= 15, 'bot must actually reach HQ V after it unlocks');
  assert.ok(purchases.every(p => p.level < 4 || p.wave - waveCount(withHq) >= 5));
});
