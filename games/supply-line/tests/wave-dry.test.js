// Spielgefühl (v0.47.0): the wave report shows the tower that stood empty longest ("Zeigen ›" at the bottleneck).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { deserialize } from '../src/sim/save-format.js';
import { waveReport, ensureStats } from '../src/sim/stats.js';
import { run } from './helpers.js';

/** A match with one crossbow next to the path, no bolts in the HQ and no sawmill: the crossbow runs dry in wave 1. */
function dryMatch() {
  const s = createState(3);
  const r = applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  assert.ok(r.ok, r.reason);
  for (const b of s.buildings) {
    if (b.type === 'crossbow') b.input.bolts = 0;
    if (b.store) b.store.bolts = 0;
  }
  return s;
}

test('a tower without ammo during a wave is the bottleneck of the wave report', () => {
  const s = dryMatch();
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  applyAction(s, { type: 'startWave' });
  let guard = 0;
  while (s.phase === 'wave' && guard++ < 400) run(s, 1);
  const rep = waveReport(s);
  assert.ok(rep, 'wave 1 has a report');
  assert.ok(rep.dry, 'the dry tower is named');
  assert.equal(rep.dry.id, tower.id);
  assert.equal(rep.dry.type, 'crossbow');
  assert.ok(rep.dry.secs >= CONFIG.stats.drySeconds);
  assert.deepEqual(s.stats.waveDry, {}, 'the counter starts again with the next wave');
});

test('short dry spells and demolished towers are no bottleneck; the longest one wins', () => {
  const s = createState(1);
  const st = ensureStats(s);
  s.buildings.push({ id: 901, type: 'crossbow' }, { id: 902, type: 'mortar' });
  st.waveDry = { 901: CONFIG.stats.drySeconds - 0.5, 999: 60 };
  s.wave = 1;
  // recordWave is called by the wave end; call it through the module to keep the test small.
  return import('../src/sim/stats.js').then(({ recordWave }) => {
    recordWave(s);
    assert.equal(waveReport(s).dry, null, 'below drySeconds and the demolished tower 999 do not count');
    s.wave = 2;
    st.waveDry = { 901: 8.4, 902: 12.2 };
    recordWave(s);
    assert.deepEqual(waveReport(s).dry, { id: 902, type: 'mortar', secs: 12, count: 2, towers: 2, ammo: null,
      list: [{ id: 902, secs: 12 }, { id: 901, secs: 8 }] }); // v0.65.0: every empty tower, longest first
    // QA 2026-12-01: towers with the same ammo name it.
    s.wave = 3;
    s.buildings.push({ id: 903, type: 'crossbow' });
    st.waveDry = { 901: 9, 903: 30 };
    recordWave(s);
    assert.deepEqual(waveReport(s).dry, { id: 903, type: 'crossbow', secs: 30, count: 2, towers: 3, ammo: 'bolts',
      list: [{ id: 903, secs: 30 }, { id: 901, secs: 9 }] });
  });
});

test('migration v16 -> v17: old saves get the empty-time counter', () => {
  const s = createState(2);
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 16;
  delete old.stats.waveDry;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.deepEqual(back.stats.waveDry, {});
  run(back, 2);
});

test('QA 2026-12-01: the bottleneck line counts the empty towers and names their ammo', async () => {
  const { dryText } = await import('../src/sim/stats.js');
  assert.equal(dryText(null), '');
  assert.equal(dryText({ id: 1, type: 'crossbow', secs: 14 }), 'Eine Armbrust stand 14 s ohne Bolzen', 'old entries: one tower');
  assert.equal(dryText({ id: 1, type: 'crossbow', secs: 14, count: 1, towers: 5, ammo: 'bolts' }), 'Eine Armbrust stand 14 s ohne Bolzen');
  assert.equal(dryText({ id: 1, type: 'crossbow', secs: 100, count: 14, towers: 17, ammo: 'bolts' }), '14 von 17 Türmen standen ohne Bolzen (längste Zeit 100 s)');
  assert.equal(dryText({ id: 1, type: 'mortar', secs: 20, count: 3, towers: 3, ammo: null }), 'Alle 3 Türme standen ohne Munition (längste Zeit 20 s)');
});
