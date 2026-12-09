// SLC-019 Meilenstein-Wahl (Endlos II): after every 10th endless wave 1 of 3 bonuses, each with its price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { waveCount, checkWaveEnd } from '../src/sim/waves.js';
import { modMul } from '../src/sim/modifiers.js';
import { milestoneWaveEnd, openMilestones, bossFp } from '../src/sim/milestones.js';
import { buildCost } from '../src/sim/talents.js';
import { migrate } from '../src/sim/migrate.js';
import { serialize, deserialize } from '../src/sim/save-format.js';

const M = CONFIG.milestones;
const endless = (held, seed = 1) => {
  const s = createState(seed, 'eisenkessel', 'normal', 'campaign');
  s.endless = true;
  s.wave = waveCount(s) + held;
  return s;
};
const endWave = (s) => { s.phase = 'wave'; s.spawnQueue = []; s.enemies = []; checkWaveEnd(s); };

test('every bonus names its gain and its price; every one has a real counterweight', () => {
  for (const [id, b] of Object.entries(M.pool)) {
    assert.ok(b.name && b.plus && b.minus && b.icon, id);
    const e = b.effects ?? {};
    // the price is an effect that hurts: faster enemies, tougher bosses, shorter build phase, dearer depots, less gold
    const hurts = (e.enemySpeed ?? 1) > 1 || (e.bossHp ?? 1) > 1 || (e.buildTime ?? 1) < 1 || (e.depotCost ?? 1) > 1 || (e.waveGold ?? 1) < 1;
    assert.ok(hurts, `${id} has a price`);
  }
  assert.ok(Object.keys(M.pool).length >= 6);
});

test('the offer comes after endless wave 10, 20 …: 3 different bonuses, the same for the same seed', () => {
  const s = endless(9);
  s.wave += 1;
  endWave(s);
  assert.equal(s.phase, 'build');
  assert.equal(s.milestoneOffer.wave, M.every);
  assert.equal(new Set(s.milestoneOffer.ids).size, M.offer);
  const t = endless(9);
  t.wave += 1;
  endWave(t);
  assert.deepEqual(t.milestoneOffer, s.milestoneOffer, 'deterministic');
  const none = endless(4);
  none.wave += 1;
  endWave(none);
  assert.equal(none.milestoneOffer, null);
  const camp = createState(1, 'eisenkessel', 'normal', 'campaign');
  camp.wave = 10;
  milestoneWaveEnd(camp);
  assert.equal(camp.milestoneOffer, null, 'never in a campaign match');
});

test('take one: its effect works, it is gone from later offers; only offered ones', () => {
  const s = endless(10);
  s.milestoneOffer = { wave: 10, ids: ['piecework', 'warBonds', 'bounty'] };
  assert.equal(applyAction(s, { type: 'milestone', id: 'longShift' }).ok, false);
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'milestone', id: 'warBonds' }).ok);
  assert.equal(s.gold, gold + 400);
  assert.equal(s.milestoneOffer, null);
  assert.equal(modMul(s, 'waveGold'), 0.7);
  assert.ok(!openMilestones(s).includes('warBonds'));
  assert.equal(applyAction(s, { type: 'milestone', id: 'bounty' }).ok, false, 'one per offer');
  s.milestones.push('piecework');
  assert.equal(modMul(s, 'extraction'), 1.25);
  assert.equal(buildCost(s, 'depot'), Math.round(CONFIG.buildings.depot.cost * 1.4));
  s.milestones.push('bounty');
  assert.equal(bossFp(s), 80);
});

test('Feldlazarett: +1 life after every 5th endless wave; wave gold shrinks with the war bonds', () => {
  const s = endless(14);
  s.milestones = ['fieldHospital'];
  const lives = s.lives;
  s.wave += 1;
  endWave(s);
  assert.equal(s.lives, lives + 1);
  const g = endless(1);
  const plain = endless(1);
  g.milestones = ['warBonds'];
  g.wave += 1; plain.wave += 1;
  const a = g.gold; const b = plain.gold;
  endWave(g); endWave(plain);
  assert.equal(g.gold - a, Math.round((plain.gold - b) * 0.7));
});

test('save: milestones and the open offer survive; an old save (v32) gets none', () => {
  const s = endless(10);
  s.milestones = ['bounty'];
  s.milestoneOffer = { wave: 20, ids: ['piecework'] };
  const back = deserialize(serialize(s));
  assert.deepEqual(back.milestones, ['bounty']);
  assert.deepEqual(back.milestoneOffer, { wave: 20, ids: ['piecework'] });
  const old = structuredClone(s);
  delete old.milestones; delete old.milestoneOffer;
  old.saveVersion = 32;
  const m = migrate(old);
  assert.deepEqual(m.milestones, []);
  assert.equal(m.milestoneOffer, null);
});

test('QA 06.12.: a milestone never has the name of a research node (one word, one meaning)', () => {
  const techNames = new Set(Object.values(CONFIG.tech.nodes).map((n) => n.name));
  for (const [id, m] of Object.entries(M.pool)) assert.ok(!techNames.has(m.name), `${id} „${m.name}“ is also a research node`);
  assert.equal(M.pool.piecework.name, 'Raubbau');
});

test('Gesellschafter 07.12. „in den Hintergrund“: the offer waits as a button, no window opens by itself', async () => {
  const { readFileSync } = await import('node:fs');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const auto = main.split('\n').filter((l) => /milestoneOffer/.test(l) && /openMilestone\(\)/.test(l));
  assert.ok(auto.every((l) => /onMilestone\(\)/.test(l)), 'openMilestone only behind the tap');
  assert.match(main, /ui\.setMilestoneChip\(/);
  assert.match(M.chip, /\{n\}/);
  const { EN } = await import('../src/lang/en.js');
  assert.match(JSON.stringify(EN), /Pick milestone \{n\}/);
});
