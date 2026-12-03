// QA 2026-12-03 (Messingküste, Kupferschlucht W1–11): the bar shows only what the player can build now.
// Locked buildings are not on the bar, so maps 2–5 start with one row and one tap per card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { isAvailable, isUnlocked } from '../src/sim/buildings.js';
import { def } from '../src/sim/network.js';
import { learnBlock } from '../src/sim/learn.js';
import { barMode, barTypes, freshTypes } from '../src/buildbar.js';

const ALL = CONFIG.buildTabs.flatMap((t) => t.items);
function bar(s) {
  const types = Object.keys(CONFIG.buildings).filter((t) => !def(t).fixed);
  const available = new Set(types.filter((t) => isAvailable(s, t) && !learnBlock(s, t)));
  const unlocked = new Set(types.filter((t) => isUnlocked(s, t)));
  return barTypes(ALL, available, unlocked);
}

for (const mapId of ['messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel']) {
  test(`${mapId} wave 1: only buildable cards on the bar`, () => {
    const s = createState(1, mapId, 'normal', 'campaign');
    const shown = bar(s);
    assert.ok(shown.length >= 3, shown.join());
    for (const t of shown) assert.ok(isUnlocked(s, t), `${t} is buildable`);
    assert.ok(!shown.some((t) => def(t).tech && !isUnlocked(s, t)), 'no locked card');
    // Tabs only when more than CONFIG.buildBar.flatMax cards are buildable (later maps start with chains open).
    assert.equal(barMode(CONFIG.buildTabs, shown).flat, shown.length <= CONFIG.buildBar.flatMax, shown.join());
  });
}

test('Messingküste wave 1: 5 buildable cards in one row, no tab (QA)', () => {
  const shown = bar(createState(1, 'messingkueste', 'normal', 'campaign'));
  assert.ok(shown.length <= CONFIG.buildBar.flatMax, shown.join());
  assert.equal(barMode(CONFIG.buildTabs, shown).flat, true);
});

test('research during the match adds the card with a dot; a load counts as seen', () => {
  const before = new Set(['sawmill', 'boltshop', 'crossbow']);
  const after = new Set([...before, 'mine', 'mortar']);
  assert.deepEqual(freshTypes(before, after, false), ['mine', 'mortar']);
  assert.deepEqual(freshTypes(new Set(), after, true), []);
  assert.deepEqual(barTypes(['sawmill', 'mine', 'crossbow'], null, before), ['sawmill', 'crossbow']);
});

test('the bar keeps no locked card and no „⚗ Forschung“ label', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /class: 'lock' }, t\('⚗ Forschung'\)/);
  assert.match(ui, /barTypes\(\[\.\.\.buildButtons\.keys\(\)\], available, unlocked\)/);
});
