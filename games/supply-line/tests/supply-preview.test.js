// QA 2026-12-01 (v0.56.0): the wave preview warns about the supply, too – „Bolzen: 4 von 5 Türmen leer in Welle 6“
// in red, or „Nachschub reicht in Welle 6“ in green. Supply is the core of the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { ensureStats, recordWave, supplyCheck, supplyLine } from '../src/sim/stats.js';
import { run } from './helpers.js';
import { supplyAdvice } from '../src/netplan.js';
import { ammoBalance } from '../src/sim/supply.js';

test('no supply line before the first wave', () => {
  const s = createState(1);
  assert.equal(supplyCheck(s), null);
  assert.equal(supplyLine(null), '');
});

test('a wave without empty towers: "Nachschub reicht"; empty towers: count and ammo', () => {
  const s = createState(1);
  const st = ensureStats(s);
  s.buildings.push({ id: 901, type: 'crossbow' }, { id: 902, type: 'crossbow' }, { id: 903, type: 'crossbow' });
  s.wave = 5;
  st.waveDry = {};
  recordWave(s);
  const ok = supplyCheck(s);
  assert.deepEqual(ok, { ok: true, wave: 5 });
  assert.equal(supplyLine(ok), 'Nachschub reicht in Welle 5');
  s.wave = 6;
  st.waveDry = { 901: 20, 902: 9 };
  recordWave(s);
  const low = supplyCheck(s);
  assert.equal(low.ok, false);
  assert.equal(low.count, 2);
  assert.equal(low.ammo, 'bolts');
  const towers = s.buildings.filter((b) => CONFIG.buildings[b.type]?.tower).length;
  assert.equal(supplyLine(low), `Bolzen: 2 von ${towers} Türmen leer in Welle 6`);
  // Mixed ammo: the general word.
  assert.equal(supplyLine({ ok: false, wave: 7, count: 3, towers: 3, ammo: null }), 'Munition: alle 3 Türme leer in Welle 7');
});

test('old history entries (one dry tower without count) still give a clear line', () => {
  const s = createState(1);
  ensureStats(s).history.push({ wave: 2, lives: 20, dry: { id: 1, type: 'crossbow', secs: 14 } });
  const c = supplyCheck(s);
  assert.equal(c.ammo, 'bolts');
  assert.equal(supplyLine(c), 'Bolzen: 1 Turm leer in Welle 2');
});

test('a real wave with a crossbow without bolts ends with the red supply line', () => {
  const s = createState(3);
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 }).ok);
  for (const b of s.buildings) {
    if (b.type === 'crossbow') b.input.bolts = 0;
    if (b.store) b.store.bolts = 0;
  }
  applyAction(s, { type: 'startWave' });
  let guard = 0;
  while (s.phase === 'wave' && guard++ < 400) run(s, 1);
  const c = supplyCheck(s);
  assert.equal(c.ok, false, 'the empty crossbow is reported');
  // QA 2026-12-01: the line tells how bad it was (share of fire time) – the only crossbow had no bolts at all.
  assert.ok(c.lost >= CONFIG.preview.supplyLowShare, `lost ${c.lost} %`);
  assert.equal(c.level, 'low');
  assert.match(supplyLine(c), /^Welle 1: Türme \d+ % der Zeit ohne Bolzen$/);
  // Its one step: the chain has no sawmill and no workshop – build the first missing link.
  assert.equal(supplyAdvice(s, c), 'Baue eine Werkstatt für Bolzen');
});

test('severity: a short gap is orange, a long one red; at least 1 %', () => {
  const s = createState(1);
  const st = ensureStats(s);
  s.buildings.push({ id: 901, type: 'crossbow' }, { id: 902, type: 'crossbow' });
  s.wave = 3;
  st.towerTime = 100; st.readyTime = 100;
  recordWave(s);
  s.wave = 4;
  st.towerTime = 300; st.readyTime = 290; // 200 s of tower time, 10 s without ammo: 5 %
  st.waveDry = { 901: 10 };
  recordWave(s);
  const fair = supplyCheck(s);
  assert.equal(fair.lost, 5);
  assert.equal(fair.level, 'fair');
  assert.equal(fair.id, 901);
  assert.equal(supplyLine(fair), 'Welle 4: Türme 5 % der Zeit ohne Bolzen');
  s.wave = 5;
  st.towerTime = 400; st.readyTime = 350; // 40 % of 100 s
  st.waveDry = { 902: 40 };
  recordWave(s);
  assert.equal(supplyCheck(s).level, 'low');
  assert.equal(supplyCheck(s).lost, 40);
  s.wave = 6;
  st.towerTime = 1400; st.readyTime = 1349.9; // 0.01 % rounds to 0: shows 1 %
  st.waveDry = { 902: 3 };
  recordWave(s);
  assert.equal(supplyCheck(s).lost, 1);
});

test('one best step: too little production names the building that closes the gap', () => {
  const s = createState(3);
  s.gold = 5000;
  for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9]]) assert.ok(applyAction(s, { type: 'build', building, col, row }).ok);
  // Many crossbows on one small chain: the towers use more bolts than it makes.
  let n = 0;
  for (let r = 0; r < s.world.rows && n < 12; r++) {
    for (let c = 0; c < s.world.cols && n < 12; c++) if (applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok) n++;
  }
  const b = s.buildings.find((x) => x.type === 'crossbow');
  const check = { ok: false, wave: 3, count: 5, towers: n, ammo: 'bolts', lost: 30, level: 'low', id: b.id };
  const bal = ammoBalance(s, 'crossbow');
  assert.ok(bal.need > bal.made, `need ${bal.need} > made ${bal.made}`);
  // QA 2026-12-02 (Rostfluss W14): a large gap names the number and the price.
  assert.match(supplyAdvice(s, check), /^Zu wenig Bolzen: \+\d+ Sägewerke, \+\d+ Werkstätten \(\d+ Gold\)$/);
  assert.equal(supplyAdvice(s, { ok: true, wave: 3 }), null);
});

test('the guide value for the time in reach is above the warning value', () => {
  assert.ok(CONFIG.preview.coverGoodSeconds > CONFIG.breach.coverLowSeconds);
});
