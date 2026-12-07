// QA 2026-12-03 (Rostfluss, Sackgasse): new talent points after a victory are a button to the commander,
// so the player spends them before the next map. The next map stands once (button „Weiter“), not twice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { victoryRewards } from '../src/campaign.js';
import { tr } from '../src/i18n.js';

test('new stars give a button „+N TP verteilen ›“, no stars give none', () => {
  assert.deepEqual(victoryRewards(2).tp, { n: 2, label: '+2 Talentpunkte verteilen ›' });
  assert.equal(victoryRewards(0).tp, null);
});

test('a map the button „Weiter“ names gets no own sign', () => {
  assert.deepEqual(victoryRewards(1, ['Eisenkessel'], 'Eisenkessel').unlocked, []);
  assert.deepEqual(victoryRewards(1, ['Eisenkessel'], null).unlocked, ['Eisenkessel']);
});

test('the end screen opens the commander and comes back to the victory', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /class: 'btn tp-gain', onclick: \(\) => \{ modalLocked = false; openCommander\(\(\) => openEnd\(m, opts\)\); \}/);
  assert.doesNotMatch(ui, /Kommandant im Hauptmenü/);
});

test('the button text exists in English', () => {
  assert.equal(tr('en', '+{n} Talentpunkte verteilen ›', { n: 2 }), 'Spend +2 talent points ›');
  assert.equal(tr('en', 'Neue Karte frei: {name}', { name: 'Iron Basin' }), 'New map unlocked: Iron Basin');
});
