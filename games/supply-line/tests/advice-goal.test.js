// Erstspieler-Pass (CEO 2026-12-03, Kohlental W9–W13): a newcomer who followed only tips and preview lost with over
// 1,000 gold. The preview said „HQ ausbauen“ (locked behind research) and „rufe, wenn die Türme voll sind“ without
// a way to the goal. Now a tap on the advice leads there, and „Kurz leer“ shows how full the towers are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { capOf } from '../src/sim/tech.js';
import { researchNeed, stepTarget, towerFill, fairText } from '../src/netplan.js';

const kohlental = () => createState(1, 'kohlental', 'normal', 'campaign');

test('a node step leads to the lab, then to research, then to the node itself', () => {
  const s = kohlental();
  const hq = s.buildings[0];
  assert.deepEqual(researchNeed(s, hq), { tech: 'depot2', lab: false });
  assert.deepEqual(stepTarget(s, { kind: 'node', node: hq }), { kind: 'lab', label: 'Labor ›', tech: 'depot2' });
  s.buildings.push(makeBuilding(s, 'lab', 20, 20));
  assert.deepEqual(stepTarget(s, { kind: 'node', node: hq }), { kind: 'tech', label: 'Forschung ›', tech: 'depot2' });
  s.tech.depot2 = true;
  assert.equal(researchNeed(s, hq), null);
  assert.deepEqual(stepTarget(s, { kind: 'node', node: hq }), { kind: 'node', label: 'HQ ›', id: hq.id });
});

test('other steps keep „Zeigen ›“ (the dry towers)', () => {
  const s = kohlental();
  assert.equal(stepTarget(s, { kind: 'depot', text: '' }).label, 'Zeigen ›');
  assert.equal(stepTarget(s, { kind: 'fair', text: '' }).kind, 'towers');
  assert.equal(stepTarget(s, null).kind, 'towers');
});

test('„Kurz leer“ names how full the dry towers are', () => {
  const s = kohlental();
  const a = makeBuilding(s, 'crossbow', 10, 10);
  const b = makeBuilding(s, 'crossbow', 12, 10);
  s.buildings.push(a, b);
  const cap = capOf(s, a, 'bolts');
  a.input.bolts = cap;
  b.input.bolts = 0;
  assert.equal(towerFill(s, [a.id, b.id]), 0.5);
  assert.equal(fairText(0.5), 'Kurz leer: Türme zu 50 % voll · rufe bei 100 %');
  assert.equal(fairText(0.999), 'Kurz leer: Türme zu 99 % voll · rufe bei 100 %', 'never rounds up to 100');
  b.input.bolts = cap;
  assert.equal(fairText(towerFill(s, [a.id, b.id])), 'Türme voll · rufe jetzt die Welle');
  assert.equal(towerFill(s, []), null);
  assert.equal(fairText(null), 'Kurz leer: rufe, wenn die Türme voll sind');
});

test('main.js and ui.js: the advice button names its goal and a tap goes there', () => {
  const main = readFileSync(new URL('../src/drytowers.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 40
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));
  assert.match(main, /if \(goToStep\(stepTarget\(state, step\)\)\) return;/);
  assert.match(main, /if \(target\.kind === 'tech'\) \{ deps\.ui\(\)\.openResearch\(target\.tech\); return true; \}/);
  assert.match(main, /tool: 'lab'/);
  assert.match(ui, /supply\.go \?\? t\('Zeigen ›'\)/);
});
