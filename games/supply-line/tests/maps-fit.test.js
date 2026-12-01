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

test('ui: difficulty text and the warning share one line, one row per map with a plan picture', () => {
  const ui = read('src/ui.js');
  assert.match(ui, /el\('div', \{ class: 'diff-line' \}, diffText,/);
  assert.match(ui, /diffText\.textContent = l\.campaignBlurb \?\? l\.blurb;/);
  const css = read('style.css');
  // QA 2026-12-01: one row per map (5 rows fit), the plan picture sets its own size (CONFIG.campaign.pic.h).
  assert.match(css, /\.map-cards \{ display: flex; flex-direction: column;/);
  assert.match(ui, /drawMapPlan\(pic, m\.id, CONFIG\.campaign\.pic\.h\)/);
  assert.match(css, /\.maps-foot \.diff-line \{ display: flex;/);
});
