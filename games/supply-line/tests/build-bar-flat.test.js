// Clean-Pass (QA 2026-12-03, Kohlental W1–12): up to 6 buildings on offer stand in one row without tabs,
// one tap each; tabs come back from 7 buildings. The tutorial names no tab in the flat bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { isAvailable } from '../src/sim/buildings.js';
import { def } from '../src/sim/network.js';
import { learnBlock } from '../src/sim/learn.js';
import { barMode } from '../src/buildbar.js';
import { stepText } from '../src/tutorial.js';

const shown = (s) => Object.keys(CONFIG.buildings).filter((t) => !def(t).fixed && isAvailable(s, t) && !learnBlock(s, t));

test('Kohlental wave 1: 3–6 build cards in one row, no tab, a line before every new group', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const types = shown(s);
  assert.ok(types.length >= 3 && types.length <= 6, types.join());
  const m = barMode(CONFIG.buildTabs, types);
  assert.equal(m.flat, true);
  assert.deepEqual(m.starts, ['boltshop', 'crossbow', 'depot'].filter((t) => types.includes(t)));
});

test('from 7 buildings the bar has tabs again', () => {
  const seven = ['sawmill', 'mine', 'boltshop', 'smelter', 'crossbow', 'mortar', 'depot'];
  assert.deepEqual(barMode(CONFIG.buildTabs, seven), { flat: false, starts: [] });
  assert.equal(barMode(CONFIG.buildTabs, seven.slice(0, 6)).flat, true);
});

test('the tutorial step names no tab when the bar is flat (openTab null)', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const step = CONFIG.tutorial.steps.find((st) => st.build === 'boltshop');
  assert.equal(stepText(step, s, null, null), step.text);
  assert.doesNotMatch(stepText(step, s, null, null), /Verarbeitung/);
});

test('the flat bar hides the tabs and gives openTab null', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /tabsRow\.classList\.toggle\('hidden', flat\)/);
  assert.match(ui, /openTab: \(\) => \(flat \? null : activeTab\)/);
  assert.match(ui, /const show = flat \|\| btn\.dataset\.tab === id;/);
});
