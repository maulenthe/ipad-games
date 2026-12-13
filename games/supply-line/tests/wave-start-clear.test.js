// QA 2026-11-30: when a wave starts, the path entrance is free. The wave report folds into a small
// „Bilanz“ button and the wave banner is one line directly under the goal bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const rule = (css, sel) => css.split('}').find((r) => new RegExp(`\\n${sel.replace('.', '\\.')} \\{`).test(r));
const topPx = (r) => Number(/top: calc\(var\(--safe-t\) \+ (\d+)px\)/.exec(r)?.[1]);

test('the wave banner is one line under the goal bar, not on the map', () => {
  const css = read('style.css');
  const b = rule(css, '.banner');
  assert.ok(b, '.banner rule');
  assert.ok(topPx(b) <= 70, `banner top ${topPx(b)} px`);
  assert.match(b, /white-space: nowrap/);
  assert.doesNotMatch(b, /flex-direction: column/);
});

test('the folded report is a small button (≥ 44 px) at the top left', () => {
  const css = read('style.css');
  const c = rule(css, '.report-chip');
  assert.ok(c, '.report-chip rule');
  assert.match(c, /min-height: 44px/);
  assert.match(c, /left: calc\(var\(--safe-l\)/);
});

test('a wave start folds the report; a new match clears it', () => {
  const main = read('src/main.js');
  const start = main.indexOf('function onPhaseChange() {'); // Code-Atlas: out of updateUI
  assert.ok(start > 0);
  assert.ok(main.slice(start, start + 400).includes('ui.foldReport()'));
  assert.ok(((main + read('src/endflow.js')).match(/ui\.clearReport\(\)/g) ?? []).length >= 3); // Code-Atlas Scheibe 35: the end screen in endflow.js
  const ui = read('src/ui.js');
  assert.match(ui, /foldReport,/);
  assert.match(ui, /banner\.classList\.contains\('show'\)/, 'tips wait while the banner shows');
});

test('the boss card sits under the goal bar in place of the boss bar and stays clear of the side panel', () => {
  const css = read('style.css');
  const c = rule(css, '.bosscard');
  assert.ok(c, '.bosscard rule');
  assert.ok(topPx(c) <= 70, `boss card top ${topPx(c)} px`);
  assert.match(c, /max-width: min\(460px, calc\(100vw - 720px\)\)/);
  assert.match(css, /\.boss\.under-card \{ visibility: hidden; \}/);
  const ui = read('src/ui.js');
  assert.match(ui, /bossBar\.classList\.add\('under-card'\)/);
  assert.match(ui, /bossBar\.classList\.remove\('under-card'\)/);
});
