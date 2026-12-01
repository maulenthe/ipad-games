// QA 2026-12-01 (v0.56.0): the wave preview warns about the supply, too – „Bolzen: 4 von 5 Türmen leer in Welle 6“
// in red, or „Nachschub reicht in Welle 6“ in green. Supply is the core of the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { ensureStats, recordWave, supplyCheck, supplyLine } from '../src/sim/stats.js';
import { run } from './helpers.js';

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
  assert.match(supplyLine(c), /^Bolzen: .* leer in Welle 1$/);
});

test('the guide value for the time in reach is above the warning value', () => {
  assert.ok(CONFIG.preview.coverGoodSeconds > CONFIG.breach.coverLowSeconds);
});
