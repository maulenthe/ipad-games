// Kommandant (v1.1, VISION §0.3): the menu model of the talent tree – points from stars, states, Vorher/Nachher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { commanderModel, nodeDelta } from '../src/commander.js';

const stars = {
  kohlental: { normal: { win: true, lives: true, challenge: true } },
  messingkueste: { normal: { win: true, lives: true, challenge: false } },
  kupferschlucht: { normal: { win: true, lives: false, challenge: false } },
};

test('Modell: TP aus Sternen, verteilt und frei; 3 Äste in fester Reihenfolge', () => {
  const m = commanderModel(stars, { quickCarriers: true, wideNet: true });
  assert.equal(m.points, 6);
  assert.equal(m.spent, 3);
  assert.equal(m.free, 3);
  assert.deepEqual(m.branches.map((b) => b.name), ['Logistik', 'Industrie', 'Feuerkraft']);
  assert.equal(m.branches[0].spent, 3);
});

test('Jeder Knoten zeigt Zustand, Kosten, Grund und eine Vorher/Nachher-Zahl', () => {
  const m = commanderModel(stars, { quickCarriers: true, wideNet: true });
  const n = Object.fromEntries(m.branches.flatMap((b) => b.nodes).map((x) => [x.id, x]));
  assert.equal(n.quickCarriers.state, 'on');
  assert.equal(n.fullTowers.state, 'open');
  assert.equal(n.bigHub.state, 'locked');
  assert.match(n.bigHub.need, /Wähle zuerst „Volle Türme“/);
  assert.equal(commanderModel(stars, { quickCarriers: true, wideNet: true, fullTowers: true, startGold: true }).branches[1].nodes[1].need, 'Dir fehlen 2 TP.');
  for (const id of Object.keys(CONFIG.commander.nodes)) {
    const d = nodeDelta(id);
    assert.ok(d && d.before !== d.after, `${id}: keine Wirkung in der Vorschau`);
    assert.match(d.text, /→/);
  }
  assert.equal(nodeDelta('wideNet').text, '4 → 4,5 Felder');
  assert.equal(nodeDelta('fullRefund').text, '70 → 100 %');
});

test('Ohne Sterne: 0 TP, alles erste Knoten „zu wenig TP“', () => {
  const m = commanderModel({}, {});
  assert.equal(m.points, 0);
  for (const br of m.branches) assert.equal(br.nodes[0].state, 'poor');
});

// Art 2026-12-02: three coloured branches, one line per branch, clear states, icon of the strongest branch.
test('Ast-Farben, Ast-Balken und Icon des stärksten Asts', async () => {
  const { THEME } = await import('../src/theme.js');
  const { readFileSync } = await import('node:fs');
  assert.deepEqual(THEME.branch, { logistics: THEME.ok, industry: THEME.copper, firepower: THEME.brass });
  const m = commanderModel(stars, { drill: true, bigMags: true, quickCarriers: true });
  assert.deepEqual(m.branches.map((b) => b.max), [12, 12, 12]);
  assert.equal(m.top, 'crossbow');
  assert.equal(commanderModel({}, {}).top, 'depot'); // nothing taken: first branch
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /--branch:\$\{THEME\.branch\[br\.id\]\}/);
  // Clean-Pass 2026-12-03 (Hauptmenü): the menu button has no icon any more; the HUD badge keeps `top`.
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.cmd-node:has\(\+ \.cmd-node\.on\)::after/);
  assert.match(css, /\.cmd-node\.locked \.cmd-delta b \{ color: var\(--muted\)/);
});

// QA 2026-12-03 (Clean-Pass): the circle shows only the state; the cost stands once, next to the name.
test('Talent-Kreis zeigt nur den Zustand, Kosten einmal neben dem Namen', async () => {
  const { nodeMark } = await import('../src/commander.js');
  assert.equal(nodeMark('on'), 'tick');
  assert.equal(nodeMark('locked'), 'lock');
  assert.equal(nodeMark('open'), '');
  assert.equal(nodeMark('poor'), '');
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /String\(n\.cost\)/);
  assert.equal((ui.match(/n\.cost\} TP`/g) || []).length, 1); // only the name line
});
