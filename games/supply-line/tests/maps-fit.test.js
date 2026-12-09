// QA 2026-12-01: the campaign panel shows all 5 cards whole at 1180 × 820, also during a running match
// (measured in the browser: 743 px content in a 754 px panel, before 778 px).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { level } from '../src/sim/difficulty.js';
import { CONFIG } from '../src/config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the difficulty text for the campaign is one short line (no Endlos sentence)', () => {
  for (const id of CONFIG.difficulty.order) {
    const l = level(id);
    assert.ok(l.campaignBlurb.length <= 80, `${id}: ${l.campaignBlurb.length}`);
    assert.doesNotMatch(l.campaignBlurb, /Endlos/);
  }
  assert.match(level('iron').blurb, /Endlos/, 'the main menu keeps the full text');
});

test('ui: difficulty text and the warning share one line, the picked map as a row with a plan picture', () => {
  const ui = read('src/ui.js') + read('src/campaignwindow.js');
  assert.match(ui, /el\('div', \{ class: 'diff-line' \}, diffText,/);
  assert.match(ui, /diffText\.textContent = l\.campaignBlurb \?\? l\.blurb;/);
  const css = read('style.css');
  // SLC-022 Scheibe 2: the net replaces the list; the picked map keeps its row with the plan picture below it.
  assert.match(css, /\.camp-net \{ position: relative;/);
  assert.match(ui, /detail\.replaceChildren\(card\.card\)/);
  assert.match(ui, /drawMapPlan\(pic, m\.id, CONFIG\.campaign\.pic\.h\)/);
  assert.match(css, /\.maps-foot \.diff-line \{ display: flex;/);
});
