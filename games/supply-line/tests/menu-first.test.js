// QA 2026-11-30: after a restart the main menu comes first; a finished match waits behind "Letzte Partie ansehen".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');

test('the end screen never opens over the main menu', () => {
  assert.match(main, /isOver\(state\) && !endShown && !ui\.isModalOpen\(\) && !ui\.isTitleOpen\(\)/);
});

test('the main menu offers the finished match as a button', () => {
  assert.match(main, /last: isOver\(state\) \?/);
  assert.match(ui, /m\.last \? titleBtn\('Letzte Partie ansehen'/);
  assert.match(main, /onLastMatch\(\) \{\s*closeTitle\(\);\s*if \(endShown\) openEndScreen\(\);/);
});
