// Spielgefühl (v0.65.0, QA 2026-12-01): a tap on the supply line of the preview marks the towers that stood empty.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { ensureStats, recordWave, supplyCheck } from '../src/sim/stats.js';

test('the wave record keeps every empty tower, longest first; short gaps do not count', () => {
  const s = createState(1);
  const st = ensureStats(s);
  s.buildings.push({ id: 901, type: 'crossbow' }, { id: 902, type: 'crossbow' }, { id: 903, type: 'crossbow' });
  s.wave = 4;
  const short = CONFIG.stats.drySeconds - 1;
  st.waveDry = { 901: 9.2, 902: 21.6, 903: short };
  recordWave(s);
  const c = supplyCheck(s);
  assert.deepEqual(c.list, [{ id: 902, secs: 22 }, { id: 901, secs: 9 }]);
  assert.equal(c.id, 902);
});

test('old history entries without a list show the longest tower', () => {
  const s = createState(1);
  ensureStats(s).history.push({ wave: 2, lives: 20, dry: { id: 7, type: 'crossbow', secs: 14 } });
  assert.deepEqual(supplyCheck(s).list, [{ id: 7, secs: 14 }]);
});

test('a wave without empty towers has nothing to show', () => {
  const s = createState(1);
  ensureStats(s).waveDry = {};
  s.wave = 1;
  recordWave(s);
  assert.equal(supplyCheck(s).list, undefined);
});

test('the supply button is a 44 px target and the marks last a few seconds', () => {
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  const block = css.match(/\.preview \.chip\.supply\.go \{([^}]*)\}/)[1];
  assert.match(block, /pointer-events: auto/);
  assert.ok(Number(block.match(/min-height: (\d+)px/)[1]) >= 44);
  assert.ok(CONFIG.preview.dryMarkSeconds >= 4 && CONFIG.preview.dryMarkSeconds <= 10);
});
