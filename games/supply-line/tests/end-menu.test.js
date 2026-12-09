// Fehler (Gesellschafter über CEO, 2026-12-03 20:00): after a match there was no way back to the main menu.
// The end window now always has „Zum Hauptmenü“ – one tap, after a victory, a defeat and the end of an endless match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { endButtonIds, END_BUTTONS } from '../src/ui.js';

const f = () => {};

test('every end window has „Zum Hauptmenü“', () => {
  // Defeat on a campaign map: map, main menu, „Nochmal“ (main button).
  assert.deepEqual(endButtonIds({ onRetry: f }), ['look', 'menu', 'retry']);
  // Victory with endless and the next map.
  assert.deepEqual(endButtonIds({ onEndless: f, next: {} }), ['look', 'endless', 'menu', 'next']);
  // Victory with an open star (replay), the last map (no next).
  assert.deepEqual(endButtonIds({ onEndless: f, replay: {} }), ['look', 'endless', 'replay', 'menu']);
  // End of an endless match (no retry, no endless): map and main menu.
  assert.deepEqual(endButtonIds({}), ['look', 'menu']);
  for (const o of [{ onRetry: f }, { onEndless: f, next: {} }, {}]) assert.ok(endButtonIds(o).includes('menu'));
  assert.equal(END_BUTTONS.menu, 'Zum Hauptmenü');
});

test('the button opens the main menu and the campaign no longer loops back into the end window', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /menu: \(\) => el\('button', \{ class: `btn menu[^`]*`, onclick: \(\) => \{ host\.lock\(false\); host\.closeModal\(\); host\.onMainMenu\(\); \} \}/);
  assert.doesNotMatch(ui, /openCampaign\(\(\) => openEnd\(m, opts\)\)/);
});
