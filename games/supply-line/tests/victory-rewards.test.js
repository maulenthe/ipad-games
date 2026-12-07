// QA 2026-12-03 (Rostfluss): the next map stands once on the end screen (button „Weiter“), not twice.
// Since the Kommandant is gone (Gesellschafter 07.12.), a victory gives no talent points and no button to spend them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { victoryRewards } from '../src/campaign.js';
import { tr } from '../src/i18n.js';

test('a map the button „Weiter“ names gets no own sign', () => {
  assert.deepEqual(victoryRewards(['Eisenkessel'], 'Eisenkessel').unlocked, []);
  assert.deepEqual(victoryRewards(['Eisenkessel'], null).unlocked, ['Eisenkessel']);
});

test('no talent points and no commander anywhere in the menus', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /tp-gain|openCommander|Talentpunkt/);
  assert.equal(tr('en', 'Neue Karte frei: {name}', { name: 'Iron Basin' }), 'New map unlocked: Iron Basin');
});
