// Gesellschafter 07.12. („Kommandant: raus“): no talent tree, no talent points. A running match from before loses its
// talents on load (save v35); the start gold is the gold of the difficulty again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
import { level } from '../src/sim/difficulty.js';

test('a new match has no talents and the start gold of its difficulty', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(s.talents, undefined);
  assert.equal(CONFIG.commander, undefined);
  assert.ok(s.gold > 0 && s.gold <= level('normal').gold + 1000);
});

test('an old save (v34) with talents loads without them', () => {
  const old = JSON.parse(JSON.stringify(createState(3, 'kohlental', 'normal', 'campaign')));
  old.saveVersion = 34;
  old.talents = { startGold: true, fullTowers: true };
  const s = migrate(old);
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.talents, undefined);
});
