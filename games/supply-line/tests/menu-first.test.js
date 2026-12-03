// QA 2026-11-30: after a restart the main menu comes first; a finished match waits behind "Letzte Partie ansehen".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');

test('the end screen never opens over the main menu', () => {
  assert.match(main, /isOver\(state\) && !endShown && !ui\.isModalOpen\(\) && !ui\.isTitleOpen\(\)/);
});

test('the main menu offers the finished match as a button', async () => {
  assert.match(main, /last: isOver\(state\) \?/);
  const { titleButtons } = await import('../src/titleview.js');
  const m = { cont: null, last: 'Sieg · Kohlental', next: { name: 'Kohlental' }, stars: { got: 0, max: 15 }, talents: { points: 0, spent: 0, free: 0 } };
  assert.deepEqual(titleButtons(m).map((b) => b.id), ['next', 'last', 'campaign']); // Erstspieler-Pass: commander from the first star on
  assert.match(ui, /last: \(\) => handlers\.onLastMatch\(\)/);
  assert.match(main, /onLastMatch\(\) \{\s*closeTitle\(\);\s*if \(endShown\) openEndScreen\(\);/);
});
