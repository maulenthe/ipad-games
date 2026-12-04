import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { def } from '../src/sim/network.js';
import { waveCount } from '../src/sim/waves.js';
import { endlessHqStage, endlessHqUnlock, distributeEmergencyReserve } from '../src/sim/endless.js';

test('HQ IV and V unlock only at the required endless waves', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq');
  hq.level = 3;
  const iv = endlessHqStage(hq);
  s.wave = waveCount(s) + iv.afterWave;
  assert.equal(endlessHqUnlock(s, iv), false);
  s.endless = true; s.wave--;
  assert.equal(endlessHqUnlock(s, iv), false);
  s.wave++;
  assert.equal(endlessHqUnlock(s, iv), true);
  hq.level = 4;
  const v = endlessHqStage(hq);
  assert.equal(endlessHqUnlock(s, v), false);
  s.wave = waveCount(s) + v.afterWave;
  assert.equal(endlessHqUnlock(s, v), true);
  hq.outpost = true;
  assert.equal(endlessHqStage(hq), null);
});

test('reserve takes real HQ stock only for connected empty towers and respects incoming ammo', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.endless = true;
  const hq = s.buildings.find(b => b.type === 'hq'); hq.level = 4; hq.store.bolts = 3;
  const a = makeBuilding(s, 'crossbow', 5, 5);
  const b = makeBuilding(s, 'crossbow', 6, 5);
  const c = makeBuilding(s, 'crossbow', 7, 5); c.incoming.bolts = CONFIG.buildings.crossbow.inCap.bolts;
  const d = makeBuilding(s, 'crossbow', 8, 5); d.input.bolts = 1;
  s.buildings.push(a, b, c, d);
  assert.equal(distributeEmergencyReserve(s, tower => tower !== b, def), 2);
  assert.equal(a.input.bolts, 2);
  assert.equal(b.input.bolts, 0);
  assert.equal(c.input.bolts, 0);
  assert.equal(d.input.bolts, 1);
  assert.equal(hq.store.bolts, 1);
  assert.equal(distributeEmergencyReserve({ ...s, endless: false }, () => true, def), 0);
});

import { applyAction } from '../src/sim/actions.js';
import { depotStats } from '../src/sim/network.js';
import { migrate } from '../src/sim/migrate.js';
import { SAVE_VERSION } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';

test('upgrade action enforces endless threshold, cost, and the doubled HQ exit', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq');
  hq.level = 3; s.gold = 2000;
  s.wave = waveCount(s) + 5;
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, false);
  s.endless = true; s.wave--;
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, false);
  s.wave++;
  const before = s.gold;
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, true);
  assert.equal(hq.level, 4);
  assert.equal(s.gold, before - CONFIG.endlessHQ.stages[0].cost);
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, false);
  s.wave = waveCount(s) + 15;
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, true);
  assert.equal(hq.level, 5);
  assert.equal(depotStats(hq).throughput, CONFIG.endlessHQ.stages[1].throughput * 2);
});

test('wave start delivers the reserve once and an old save migrates without changing its HQ', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq');
  const tower = makeBuilding(s, 'crossbow', hq.col + 2, hq.row);
  s.buildings.push(tower); s.netRev++;
  hq.level = 4; hq.store.bolts = 10; s.endless = true; s.wave = waveCount(s) + 5;
  assert.notEqual(startWave(s), false);
  assert.equal(tower.input.bolts, CONFIG.endlessHQ.reserveUnits);
  assert.equal(hq.store.bolts, 10 - CONFIG.endlessHQ.reserveUnits);
  assert.equal(startWave(s), false);
  assert.equal(tower.input.bolts, CONFIG.endlessHQ.reserveUnits);
  const old = createState(1, 'kohlental', 'normal', 'campaign');
  old.saveVersion = 30; old.gold = 91;
  const loaded = migrate(old);
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.gold, 91);
  assert.equal(loaded.buildings.find(b => b.type === 'hq').level, 1);
});

test('a map without depot III can reach HQ III only after entering endless mode', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq');
  hq.level = 2; s.gold = 2000;
  const inCampaign = applyAction(s, { type: 'upgradeDepot', id: hq.id });
  assert.equal(inCampaign.ok, false);
  s.endless = true;
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, true);
  assert.equal(hq.level, 3);
});

import { depotView } from '../src/depotview.js';
test('HQ preview names the special effect and level V', () => {
  const stage = CONFIG.endlessHQ.stages[1];
  const view = depotView({ kind: 'hq', level: 4, stages: 5, load: null, gold: 1000,
    now: { radius: 7, throughput: 24 }, next: { ...stage, throughput: stage.throughput * stage.starts, tech: null, effect: 'Zweiter Ausgang' } });
  assert.equal(view.next.name, 'Stufe V');
  assert.match(view.next.effect, /Zweiter Ausgang/);
  assert.equal(view.next.rows[1].to, stage.throughput * stage.starts);
});

import { playBot, spendGold, LAB_K, PASSIVE } from './helpers.js';
import { validTalents } from '../src/sim/talents.js';
import { SOLID_M } from './bots-messing.js';
test('campaign baseline still has an active win and a passive loss', t => {
  const passive = playBot(PASSIVE, { mapId: 'kohlental', rules: 'campaign' });
  const active = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: 'mixed' });
  assert.equal(passive.phase, 'lost');
  assert.equal(active.phase, 'won');
  assert.ok(active.time >= 20 * 60 && active.time <= 30 * 60, `time ${active.time}`);
  t.diagnostic(`passiv W${passive.wave}; aktiv ${Math.round(active.time)}s, ${active.lives} Leben`);
});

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
  for (const wave of [30, 40]) t.diagnostic(`W${wave} Kontrolle: ${JSON.stringify(at(baseline, wave))}; HQ IV/V: ${JSON.stringify(at(withHq, wave))}`);
  t.diagnostic(`Standard: W${baseline.wave} (${baseline.phase}, ${Math.round(baseline.time)}s, HQ ${baselineMax}); HQ-Fokus: W${withHq.wave} (${withHq.phase}, ${Math.round(withHq.time)}s); Käufe: ${JSON.stringify(purchases)}; V beobachtet ab W${firstFive}; Reserve: ${JSON.stringify(reserveHistory)}`);
  assert.ok(baseline.wave >= waveCount(baseline), 'baseline must beat the campaign');
  assert.ok(withHq.wave >= waveCount(withHq), 'HQ strategy must beat the campaign');
  assert.ok(purchases.some(p => p.level === 4), 'bot must actually buy HQ IV');
  assert.ok(firstFive !== null && firstFive - waveCount(withHq) >= 15, 'bot must actually reach HQ V after it unlocks');
  assert.ok(purchases.every(p => p.level < 4 || p.wave - waveCount(withHq) >= 5));
});

test('the emergency reserve never teleports ammunition to a separate outpost network', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq' && !b.outpost);
  const outpost = s.buildings.find(b => b.outpost);
  const tower = makeBuilding(s, 'crossbow', 21, 10);
  s.buildings.push(tower); s.netRev++;
  hq.level = 4; hq.store.bolts = 10; outpost.store.bolts = 0;
  s.endless = true; s.wave = waveCount(s) + 5;
  assert.notEqual(startWave(s), false);
  assert.equal(tower.input.bolts, 0);
  assert.equal(hq.store.bolts, 10);
});


test('the generic bot leaves HQ IV to an explicit strategic decision', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq');
  hq.level = 2; hq.load = CONFIG.logistics.loadFull; s.gold = 1000;
  s.endless = true; s.wave = waveCount(s) + CONFIG.endlessHQ.stages[0].afterWave;
  spendGold(s);
  assert.equal(hq.level, 2);
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, true);
  assert.equal(hq.level, 3);
  spendGold(s);
  assert.equal(hq.level, 3);
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok, true);
  assert.equal(hq.level, 4);
});
