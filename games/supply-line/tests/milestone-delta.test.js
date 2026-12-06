// SL-071 (QA-Spaß 06.12.): every milestone card shows its effect on this match (before → after).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { waveCount } from '../src/sim/waves.js';
import { buildCost } from '../src/sim/talents.js';
import { milestoneDelta, nextBossWave } from '../src/sim/milestonedelta.js';

const M = CONFIG.milestones;
const endless = (held) => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.endless = true;
  s.wave = waveCount(s) + held;
  s.phase = 'build';
  return s;
};
const row = (rows, kind) => rows.find((r) => r.kind === kind);

test('Feldlazarett: lives +1 after the next 5th endless wave', () => {
  const s = endless(10);
  s.lives = 4;
  const r = row(milestoneDelta(s, 'fieldHospital'), 'lives');
  assert.deepEqual([r.from, r.to, r.wave, r.good], [4, 5, waveCount(s) + 15, true]);
});

test('Kriegsanleihe: gold now → +400, gold per wave −30 % as the price', () => {
  const s = endless(10);
  s.gold = 685;
  const rows = milestoneDelta(s, 'warBonds');
  assert.deepEqual([row(rows, 'gold').from, row(rows, 'gold').to], [685, 1085]);
  const w = row(rows, 'waveGold');
  assert.equal(w.good, false);
  assert.ok(w.to < w.from && Math.abs(w.to - Math.round(w.from * 0.7)) <= 1, `${w.from} → ${w.to}`);
  assert.equal(rows[0].good, true, 'gains stand first');
});

test('Raubbau and Normteile: the next depot price before and after, from buildCost', () => {
  const s = endless(10);
  const dear = row(milestoneDelta(s, 'piecework'), 'depotCost');
  assert.equal(dear.from, buildCost(s, 'depot'));
  assert.equal(dear.to, Math.round(CONFIG.buildings.depot.cost * 1.4));
  assert.equal(dear.good, false);
  const cheap = row(milestoneDelta(s, 'standardParts'), 'depotCost');
  assert.equal(cheap.good, true);
  assert.ok(cheap.to < cheap.from);
  const build = row(milestoneDelta(s, 'standardParts'), 'buildTime');
  assert.equal(build.good, false);
  assert.equal(build.to, Math.round(build.from * 0.8));
});

test('Raubbau: goods per minute of the field works; without works the row is left out', () => {
  const s = endless(10);
  assert.equal(row(milestoneDelta(s, 'piecework'), 'extraction'), undefined);
  const type = Object.keys(CONFIG.buildings).find((k) => CONFIG.buildings[k].terrain && CONFIG.buildings[k].recipe);
  s.buildings.push({ id: 9001, type, x: 1, y: 1, input: {}, output: {}, status: 'working' });
  const r = row(milestoneDelta(s, 'piecework'), 'extraction');
  assert.equal(r.n, 1);
  assert.ok(Math.abs(r.to / r.from - 1.25) < 1e-9);
  assert.equal(r.good, true);
});

test('Kopfgeld: FP after the next boss, and that boss gets 30 % more HP', () => {
  const s = endless(10);
  s.fp = 120;
  const boss = nextBossWave(s);
  assert.ok(boss && boss.wave > s.wave, 'eisenkessel has a boss ahead in endless');
  const rows = milestoneDelta(s, 'bounty');
  assert.deepEqual([row(rows, 'bossFp').from, row(rows, 'bossFp').to, row(rows, 'bossFp').wave], [120, 200, boss.wave]);
  const hp = row(rows, 'bossHp');
  assert.equal(hp.wave, boss.wave);
  assert.ok(Math.abs(hp.to / hp.from - 1.3) < 0.01, `${hp.from} → ${hp.to}`);
});

test('every bonus of the pool has at least one number for a match with gold and lives', () => {
  const s = endless(10);
  for (const id of Object.keys(M.pool)) assert.ok(milestoneDelta(s, id).length >= 1, id);
  assert.deepEqual(milestoneDelta(s, 'nope'), []);
});
