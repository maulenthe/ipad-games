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
    assert.deepEqual(waveReport(s).dry, { id: 902, type: 'mortar', secs: 12 });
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
