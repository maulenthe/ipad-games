// CEO 2026-12-03 (App Store), Englisch Schritt 5: the research window speaks English – tree, detail card, reasons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { overlay } from '../src/lang/overlay.js';
import { EN } from '../src/lang/en.js';
import { CONFIG } from '../src/config.js';
import { tr } from '../src/i18n.js';

const GERMAN = /[äöüßÄÖÜ]|\b(und|der|die|das|mit|für|Türme|Kette|schneller|frei)\b/;

test('every research node and branch has an English name and text without German words', () => {
  const en = structuredClone(CONFIG);
  assert.deepEqual(overlay(en, EN.config), []);
  for (const br of en.tech.branches) assert.doesNotMatch(br.name, GERMAN, br.name);
  for (const [id, n] of Object.entries(en.tech.nodes)) {
    assert.ok(EN.config.tech.nodes[id]?.desc, `${id} has an English text`);
    assert.doesNotMatch(`${n.name} ${n.desc}`, GERMAN, id);
  }
});

test('research window texts: English, RP instead of FP, same {marks}', () => {
  assert.equal(tr('en', 'Erforschen · {n} FP', { n: 120 }), 'Research · 120 RP');
  assert.equal(tr('en', 'Noch {n} FP', { n: 8 }), '8 RP to go');
  assert.equal(tr('en', '{done}/{total} erforscht', { done: 2, total: 12 }), '2/12 researched');
  assert.equal(tr('en', 'Erforsche zuerst: {list}.', { list: 'Depot II' }), 'Research first: Depot II.');
  const ui = readFileSync(new URL('../src/techwindow.js', import.meta.url), 'utf8');
  const start = ui.indexOf('function openTechWindow');
  const body = ui.slice(start, ui.indexOf('panelClass(', start));
  // No bare German string literal is left as a child of an element in the research window.
  assert.doesNotMatch(body, /el\('[a-z0-9]+', \{[^}]*\}, '[A-ZÄÖÜ][a-zäöüß]/);
});
