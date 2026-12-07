// Gesellschafter 07.12. („Tagesbefehl: raus“): no daily order, no board, no result codes. A daily match from before
// goes on as an ordinary match (save v37); endless and deliveries no longer ask for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
import { endlessOffered } from '../src/sim/endless.js';

test('no daily order anywhere: config, menu, end screen', () => {
  assert.equal(CONFIG.daily, undefined);
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /openDaily|Tagesbefehl|copyDaily/);
  assert.equal(createState(1, 'kohlental', 'normal', 'campaign').daily, undefined);
});

test('an old daily match (v36) loads as an ordinary match and may go on into endless', () => {
  const old = JSON.parse(JSON.stringify(createState(5, 'rostfluss', 'iron', 'campaign')));
  old.saveVersion = 36;
  old.daily = { seed: 5, date: '2026-12-07', mapId: 'rostfluss', difficulty: 'iron', modifiers: [] };
  const s = migrate(old);
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.daily, undefined);
  s.phase = 'won';
  assert.equal(endlessOffered(s), true);
});
