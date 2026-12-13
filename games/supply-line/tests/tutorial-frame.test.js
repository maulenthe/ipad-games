// Art 2026-11-30: the tutorial frame and the selection frame look different at a glance.
// Tutorial (ART H4.1): brass corners only, breathing (DOM). Selection: solid gold frame (canvas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const rule = (css, sel) => css.split('}').find((x) => new RegExp(`\\n\\${sel} \\{`).test(x)) ?? '';

test('ART H4.1: the tutorial finder is 4 brass corners with a light pool, it breathes and glides', () => {
  const css = read('style.css');
  const spot = rule(css, '.spot');
  assert.doesNotMatch(spot, /border:/, 'no frame line – only corners');
  assert.match(spot, /transition: transform/, 'the finder glides to the next target');
  assert.match(css, /\.spot::before \{[^}]*radial-gradient\(closest-side, var\(--spot-pool\)/, 'a light pool');
  assert.match(css, /\.spot-in i\.tl, \.spot-gate i\.tl \{[^}]*border-top-width: 3px; border-left-width: 3px/);
  assert.match(css, /\.spot-gate i \{ border-color: var\(--danger\); \}/, 'the gate finder is red');
  assert.equal(THEME.css['spot-arm'], THEME.gold);
  const A = CONFIG.anim.tutorial;
  assert.ok(A.breathe > 1 && A.breathe <= 1.05 && A.breatheS >= 1.5, 'slow, small breathing');
  assert.ok(A.glide >= 0.3 && A.glide <= 0.6);
  assert.ok(A.armMin >= 16);
});

test('the selection frame on the map stays solid gold', () => {
  const src = read('src/sitemarks.js'); // Code-Atlas Scheibe 18: drawSelection moved out of render.js
  const i = src.indexOf('export function drawSelection');
  const block = src.slice(i, i + 300);
  assert.match(block, /strokeStyle = THEME\.gold/);
  assert.doesNotMatch(block, /setLineDash/, 'no dashes on the selection');
});

test('ART H4.2: the card shows a theme sign per step and the quoted keyword in gold', async () => {
  const { stepSign, keyParts } = await import('../src/tutorial.js');
  const steps = CONFIG.tutorial.steps;
  const by = (id) => steps.find((s) => s.id === id);
  assert.deepEqual(stepSign(by('welcome')), { kind: 'foe' });
  assert.deepEqual(stepSign(by('sawmill')), { kind: 'building', type: 'sawmill' });
  assert.deepEqual(stepSign(by('flow')), { kind: 'building', type: 'crossbow' });
  assert.deepEqual(stepSign(by('wave')), { kind: 'wave' });
  assert.deepEqual(stepSign(by('done')), { kind: 'wave' });
  for (const s of steps) assert.ok(stepSign(s), `${s.id} has a sign`);
  assert.deepEqual(keyParts('Tippe auf „Sägewerk“, dann auf ✓.'), [
    { text: 'Tippe auf ', key: false }, { text: '„Sägewerk“', key: true }, { text: ', dann auf ✓.', key: false }]);
  assert.deepEqual(keyParts('Tap “Sawmill”, then ✓.')[1], { text: '“Sawmill”', key: true });
  assert.deepEqual(keyParts('ohne'), [{ text: 'ohne', key: false }]);
  const css = read('style.css');
  assert.match(css, /\.coach-lamps i\.on \{[^}]*var\(--gold\)/, 'a done step is a lit lamp');
  assert.match(css, /\.coach-next \{[^}]*background: var\(--brass\)/, 'one filled brass button');
});
