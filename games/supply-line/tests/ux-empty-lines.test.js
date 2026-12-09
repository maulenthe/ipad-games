// UX-Pass U11 (Gesellschafter 2026-12-03, STANDARDS §4a): a line stands only when it says something.
// No empty-state line in the goal card, no „Rekord: Noch keine Partie“ on a campaign card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/campaignwindow.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/menumodel.js', import.meta.url), 'utf8') /* Code-Umbau Scheibe 5 */;

test('goal card: no empty-state line', () => {
  assert.doesNotMatch(main, /Keine Talente in dieser Partie/);
  const card = ui.slice(ui.indexOf('function showGoalCard()'), ui.indexOf('function glow('));
  assert.doesNotMatch(card, /g\.none|talent/);
});

test('campaign card: no record line before the first match', () => {
  assert.match(main, /records: [^\n]+r \? recordText\(r\) : null/);
  // SLC-003: the line names what a victory brings; the record joins it only once there is one.
  const camp = ui.slice(ui.indexOf('function label()'), ui.indexOf("const head = el('p', { class: 'muted' }, '');"));
  assert.match(camp, /if \(cm\.records\[diff\]\) parts\.push\(el\('span', \{ class: 'rec-best' \}, t\('Rekord: \{n\} Punkte \(\{rec\}\)'/);
  assert.doesNotMatch(camp, /Rekord \(\{diff\}\)/, 'the difficulty stands at the switch, not in the record line');
});
