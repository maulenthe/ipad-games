// Clean-Pass 2026-12-03 (CEO 3 + 4, QA): one fact once, one card at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('a warning waits while the tutorial card speaks (the open tower panel still shows it)', () => {
  const i = main.indexOf('function updateBanner(');
  const body = main.slice(i, main.indexOf('\n}\n', i));
  assert.match(body, /if \(model && model\.kind !== 'tip' && tutorialActive\(\)\) model = null;/);
  assert.ok(body.indexOf('panelWarn = sel') < body.indexOf('tutorialActive()) model = null'), 'panel warning first');
});

test('the running wave names no wave number on its button (the top bar has it)', () => {
  assert.match(main, /const WAVE_RUN = \{ show: t\('[^']+'\), coming: t\('[^']+'\) \}/);
  assert.ok(!/`Welle \$\{state\.wave\} läuft`/.test(main));
});
