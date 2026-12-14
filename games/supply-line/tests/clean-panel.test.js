// Clean-Pass 2026-12-03 (Gesellschafter + CEO): the tower panel shows each fact once and both upgrade paths
// are built the same way – no price under the tree nodes, one grid for both columns, details behind a toggle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOWER_HEAD_LINES, DETAILS_LABEL } from '../src/ui.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');

test('Turm-Panel (HUD-Entwurf 09.12.): Kopf zeigt nur Munition und Engpass, der Rest liegt hinter „Details“', () => {
  // SL-053: „Rang“ and „Verbund“ exist only on maps with veteran ranks / bonds.
  assert.deepEqual([...TOWER_HEAD_LINES].sort(), ['Engpass', 'Munition', 'Zersetzt']);
  for (const k of ['Verbrauch', 'Nachschub', 'Schaden', 'Feuerrate', 'Reichweite', 'Rang', 'Verbund', 'Zeughaus']) assert.ok(!TOWER_HEAD_LINES.has(k), k);
  assert.ok(DETAILS_LABEL.closed.length <= 36, DETAILS_LABEL.closed);
  assert.match(css, /\.pdetails\.hidden \{ display: none; \}/);
  assert.match(css, /\.btn\.pmore \{[^}]*min-height: 44px/);
});

test('Ausbau-Pfade: gleiche Zeilen in beiden Spalten (Subgrid), keine Preise unter den Stufen', () => {
  assert.match(css, /\.paths:not\(\.one\) > \.path \{[^}]*grid-template-rows: subgrid/);
  assert.match(css, /\.paths:not\(\.one\) > \.path > \.deltas \{ display: contents; \}/);
  assert.ok(!/el\('small', \{\}, n\.state === 'done'/.test(ui), 'kein Preis unter dem Stufen-Kreis');
  // Each open path has the same 8 slots: head, tree, button, headline, bar, extra row, chain, note.
  assert.match(ui, /slot\('dmain', mainEl\), slot\('dbar', barEl\)/);
  assert.match(ui, /chainEl \?\? el\('div', \{ class: 'dslot upchain' \}\)/);
});

test('QA 14.12.: Werke, Depots und HQ haben keine Turm-Pfade – das Fenster liest paths nie ohne Prüfung', () => {
  const panel = readFileSync(new URL('../src/infopanel.js', import.meta.url), 'utf8');
  // The per-frame patch (outside the `if (model.paths)` build block) runs for every building.
  assert.ok(!/infoRefs\.all\w+ = model\.paths\.map\(/.test(panel), 'model.paths ist bei Gebäuden ohne Turm null');
  // The smoke run opens a work, a workshop and the HQ, and a crash in the frame loop is a console error.
  const hooks = readFileSync(new URL('../src/devhooks.js', import.meta.url), 'utf8');
  assert.match(hooks, /\['sawmill', 'boltshop', 'hq'\]/);
});
