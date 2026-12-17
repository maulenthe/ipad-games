// QA 2026-12-03 (Kohlental tutorial step 7, CEO play test step 2/10): the wave preview shows the counter of a new
// enemy only when the forecast shows a loss and never in the tutorial – one advice, not two that disagree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { enemyLine } from '../src/hints.js';
import { EN } from '../src/lang/en.js';
import { CONFIG } from '../src/config.js';

test('without advice a new enemy shows only its traits, a plain runner „Standardgegner“', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(enemyLine(s, 'runner', false), 'Standardgegner');
  s.wave = 7;
  assert.equal(enemyLine(s, 'beetle', false), 'Panzerung 4 · 2 ♥ am Tor');
  assert.doesNotMatch(enemyLine(s, 'runner', false), /baue/);
});

test('with a forecast loss the counter stays', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(enemyLine(s, 'runner', true), 'baue mehr Türme am Pfad');
});

test('the preview asks for advice only outside the tutorial and with a forecast loss', () => {
  const main = ['main.js', 'forecastrun.js', 'freshmarks.js'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  // SL-042: the rule itself lives in enemyAdvise (hints.js, same-fire-step.test.js) and also drops the counter
  // when the preview names a proven fire step.
  // Erstspieler-Pass 2026-12-03: … and never an upgrade path while upgrades are locked (first-match.test.js).
  // QA 04.12.: … and never a tower while the forecast says the ammo runs short (dry, qa-dry-cut.test.js).
  assert.match(main, /enemyAdvise\(tutorialActive\(\), forecastLoss\(state\), duelAdvice\(\) || nextForecast\(\)\?\.air,\s*!!learnBlock\(state, 'upgrade'\), !!\(fc\.shown && fc\.shown\.wave === state\.wave \+ 1 && !fc\.shown\.ok\)\)/);
  assert.match(main, /threatLine\(state, it\.type, advise, !!it\.surge\)/); // Ernte 08.12.: enemyLine with the danger first (hints.js)
  assert.match(main, /fc\.shown\.lives > 0/);
});

test('every trait has an English text', () => {
  for (const k of Object.keys(CONFIG.preview.trait)) {
    if (typeof CONFIG.preview.trait[k] === 'string') assert.ok(EN.config.preview.trait[k], k);
  }
});
