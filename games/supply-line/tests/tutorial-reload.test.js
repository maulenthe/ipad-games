// QA 2026-12-03: after a reload the tutorial step fits the loaded match – builds and wave calls save at once,
// and a step ahead of the match goes back to the first build or wave the match does not show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { rewind } from '../src/tutorial.js';

const idx = (id) => CONFIG.tutorial.steps.findIndex((s) => s.id === id);
const fake = (types, wave = 0) => ({ wave, buildings: types.map((type, id) => ({ id, type })) });

test('step „Depot“ with one crossbow in the save goes back to „2. Armbrust“', () => {
  const st = fake(['hq', 'sawmill', 'boltshop', 'crossbow']);
  assert.equal(rewind(idx('depot'), st), idx('tower2'));
});

test('step „Welle 2“ before wave 1 in the save goes back to „Rufe Welle 1“', () => {
  const st = fake(['hq', 'sawmill', 'boltshop', 'crossbow', 'crossbow', 'depot']);
  assert.equal(rewind(idx('tower3'), st), idx('wave'));
});

test('a step that fits the match stays; button and time steps never repeat', () => {
  const st = fake(['hq', 'sawmill', 'boltshop', 'crossbow', 'crossbow'], 1);
  assert.equal(rewind(idx('depot'), st), idx('depot'));
  assert.equal(rewind(idx('flow'), fake(['hq', 'sawmill', 'boltshop', 'crossbow', 'crossbow'], 1)), idx('flow'), 'the watched wave');
  assert.equal(rewind(idx('flow'), fake(['hq', 'sawmill', 'boltshop', 'crossbow', 'crossbow'], 0)), idx('wave'), 'wave 1 not in the save');
  assert.equal(rewind('done', fake(['hq'])), 'done');
  assert.equal(rewind(null, fake(['hq'])), null);
});

test('main.js saves at once after build, upgrade and wave call, and rewinds at boot', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(result\.ok && SAVE_NOW\.has\(action\.type\)\) saver\.save\(state\)/);
  for (const t of ['build', 'startWave', 'upgradeTower']) assert.match(main, new RegExp(`SAVE_NOW = new Set\\(\\[[^\\]]*'${t}'`));
  assert.match(main, /meta\.tutorial = rewind\(initialProgress\(/);
});
