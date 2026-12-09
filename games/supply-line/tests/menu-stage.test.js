// ART H2.5 (Art 05.12.): the main menu stands on the title picture of the chapter of the next map (a running match:
// its chapter) – a small WebP, never the 2-MB PNG; the match is not drawn behind it; „Weiterspielen“ shows the plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { chapterOf } from '../src/campaignview.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('every chapter has a menu picture: WebP 1536 × 1024, at most 150 kB', () => {
  for (const c of CONFIG.campaign.chapters) {
    assert.match(c.menu, /^assets\/chapter-\d-[a-z-]+-menu\.webp$/);
    const buf = readFileSync(new URL(`../${c.menu}`, import.meta.url));
    assert.ok(buf.length <= 150000, `${c.menu}: ${buf.length} bytes`);
    assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
    assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  }
});

test('the stage follows the chapter of the map (maps outside the campaign: chapter I)', () => {
  assert.equal(chapterOf('kohlental'), 0);
  assert.equal(chapterOf('bergpass'), 1);
  assert.equal(chapterOf('polarnacht'), 2);
  assert.equal(chapterOf('nowhere'), -1);
  const ui = read('src/ui.js');
  assert.match(ui, /const src = CONFIG\.campaign\.chapters\[k < 0 \? 0 : k\]\?\.menu \?\? null;/);
  assert.match(ui, /setStage\(m\.stageMap\);/);
  assert.doesNotMatch(ui, /chapter-\d-[a-z-]+\.png/, 'the menu never loads the big PNG');
  const main = read('src/main.js') + read('src/menumodel.js'); // Code-Umbau Scheibe 5
  assert.match(main, /stageMap: running \? state\.mapId : next,/);
  assert.match(main, /if \(ui\.titleStageReady\(\)\) \{ ui\.tickTitle\(t0 \/ 1000\); return; \}/);
});

test('css: cover at 70 % 55 %, slow move only without reduced motion, gradient ends at 58 %', () => {
  const css = read('style.css');
  assert.match(css, /\.title-stage \{[^}]*background-position: 70% 55%;/);
  assert.match(css, /\.title-stage\.ready \{ opacity: 1; animation: title-drift 40s ease-in-out infinite alternate; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.title-stage\.ready \{ animation: none; \} \}/);
  assert.match(css, /var\(--title-shade-end\) 58%\)/);
});
