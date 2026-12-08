// QA 08.12. (Hafenfestung W18, Probe „Sturm auf ein Tor“): the folded preview said „! Munition knapp“ while the storm
// at the north gate cost all 15 ♥. Preview and defeat window now name the storm and its gate first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, run } from './helpers.js';
import { ALL_H, stormReact } from './bots-hafen.js';
import { applyAction } from '../src/sim/actions.js';
import { startWave, waveStorms, waveGroups } from '../src/sim/waves.js';
import { forecastRun } from '../src/sim/forecast.js';
import { breachReport } from '../src/sim/breach.js';
import { previewVerdict } from '../src/wavebar.js';
import { createState } from '../src/sim/state.js';

test('storm before W18 at Hafenfestung: forecast, folded line and defeat window name the north gate', () => {
  const s = playBot(ALL_H, { mapId: 'hafenfestung', rules: 'campaign', untilWave: 15, spend: true });
  while (s.wave < 17) { startWave(s, false); while (s.phase === 'wave') run(s, 1); }
  assert.deepEqual(waveStorms(18, s), [{ front: 0, type: 'shield', count: 36 }]);
  const f = forecastRun(s);
  assert.ok(f.lives > 0, `forecast −${f.lives} ♥`);
  assert.equal(f.storm?.gate, 'Nordtor');
  assert.deepEqual(previewVerdict(null, { lives: f.lives, storm: f.storm }), { level: 'low', text: `✗ Sturm Nordtor · −${f.lives} ♥` });
  startWave(s, false);
  while (s.phase === 'wave') run(s, 1);
  assert.equal(s.phase, 'lost');
  const r = breachReport(s);
  assert.equal(r.title, 'Durchbruch: Sturm am Nordtor');
  assert.match(r.text, /^36 Schildträger stürmten nur das Nordtor\./);
});

test('no storm: maps without a front group and small front groups (the Leviathan of W15) have none', () => {
  assert.deepEqual(waveStorms(10, createState(1, 'kohlental', 'normal', 'campaign')), []);
  assert.deepEqual(waveStorms(15, createState(1, 'hafenfestung', 'normal', 'campaign')), []);
});

test('the first storm (W16, north gate) teaches: no build costs at least 3 ♥, two towers at the gate hold it', () => {
  const opts = { mapId: 'hafenfestung', rules: 'campaign', untilWave: 15, spend: true };
  const s = playBot(ALL_H, opts);
  const before = s.lives;
  startWave(s, false);
  while (s.phase === 'wave') run(s, 1);
  assert.ok(before - s.lives >= 3, `no build: −${before - s.lives} ♥`);
  const r = playBot(ALL_H, { ...opts, untilWave: 16, each: stormReact(waveGroups, applyAction) });
  assert.ok(r.lives >= before - 1, `two towers: ${r.lives} ♥`);
});
