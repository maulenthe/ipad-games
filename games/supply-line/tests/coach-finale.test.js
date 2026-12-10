// ART H4 rest (POLISH 1, 07.12.): the last tutorial step ends with all lamps blinking once (on, off, on), and a stage
// card that opens a building points at its button with the finder. Browser checks: tests/coach-size.mjs (card ≤ 330 × 190 px),
// tests/shot-learn-spot.mjs (finder on „Labor“ after Kohlental wave 5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the finale blinks 150 ms per phase and then closes the card', () => {
  const at = CONFIG.anim.tutorial;
  assert.equal(at.blink, 0.15);
  assert.ok(at.blinkHold > 0 && at.blinkHold <= 0.5);
  const ui = read('src/coachview.js');
  assert.match(ui, /function finale\(\)/);
  assert.match(ui, /lampIndex === lampCount - 1/, 'only the last step blinks (a skip in the middle closes at once)');
  const css = read('style.css');
  assert.match(css, /\.coach-lamps\.blink i \{ animation: lamp-blink/);
  assert.match(css, /@keyframes lamp-blink/);
});

test('a stage card points at the button of the building it opens, not during the tutorial', () => {
  const ui = read('src/ui.js');
  assert.match(ui, /function pointLearn\(stage\)/);
  assert.match(ui, /root\.classList\.contains\('coaching'\) \? null/);
  assert.match(ui, /learnSpot\?\.classList\.add\('hidden'\); \/\/ the finder goes with the card/);
  assert.ok(CONFIG.anim.tutorial.learnPad >= 0);
  assert.match(read('style.css'), /\.learn-spot \{ box-shadow: none;/, 'no dim: the map stays playable');
});
