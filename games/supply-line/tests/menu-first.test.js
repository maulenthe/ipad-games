// QA 2026-11-30: after a restart the main menu comes first; a finished match waits behind "Letzte Partie ansehen".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/menumodel.js', import.meta.url), 'utf8') /* Code-Umbau Scheibe 5 */;
const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');

test('the end screen never opens over the main menu', () => {
  assert.match(main, /isOver\(state\) && !endShown && !ui\.isModalOpen\(\) && !ui\.isTitleOpen\(\)/);
});

test('the main menu offers the finished match (POLISH 4: as a small line under the main button)', async () => {
  assert.match(main, /last: isOver\(state\) \?/);
  const { titleButtons, titleLastLine } = await import('../src/titleview.js');
  const m = { cont: null, last: 'Sieg · Kohlental', next: { name: 'Kohlental' }, stars: { got: 0, max: 15 } };
  assert.deepEqual(titleButtons(m).map((b) => b.id), ['next', 'campaign']); 
  assert.equal(titleLastLine(m).sub, 'Sieg · Kohlental');
  assert.match(ui, /class: 'title-last', onclick: titleAction\.last/);
  assert.match(ui, /last: \(\) => handlers\.onLastMatch\(\)/);
  assert.match(main, /onLastMatch\(\) \{\s*closeTitle\(\);\s*if \(endShown\) openEndScreen\(\);/);
});
