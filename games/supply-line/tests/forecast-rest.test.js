// QA 2026-12-03 (Kupferschlucht W8): „Prognose: −9 ♥“ with 10 ♥ read as „I hold“. The preview names the lives left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { livesLeft, forecastHead, barLevel } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';

test('Prognose nennt die Leben, die bleiben – rot ab höchstens 2', () => {
  assert.deepEqual(livesLeft({ lives: 9 }, 10), { left: 1, text: '1 von 10 ♥ bleibt', tight: true });
  assert.deepEqual(livesLeft({ lives: 3 }, 10), { left: 7, text: '7 von 10 ♥ bleiben', tight: false });
  assert.equal(livesLeft({ lives: 8 }, 10).tight, CONFIG.preview.tightLives >= 2);
  assert.equal(livesLeft({ lives: 7 }, 10).tight, false);
});

test('Kein Rest ohne Verlust und bei Niederlage (dort sagt der Titel es schon)', () => {
  assert.equal(livesLeft({ lives: 0, ok: true }, 10), null);
  assert.equal(livesLeft({ lives: 10, fatal: true }, 10), null);
  assert.equal(livesLeft(null, 10), null);
});

test('Clean-Pass (Art, Kohlental W12): der Kopf nennt den Rest in einer Zeile, keine eigene Zeile mehr', () => {
  assert.equal(forecastHead({ lives: 16 }, 20), 'Prognose: 4 von 20 ♥ bleiben');
  assert.equal(forecastHead({ lives: 0, ok: true }, 20), 'Prognose: ✓ hält');
  assert.equal(forecastHead({ lives: 20, fatal: true }, 20), 'Prognose: Niederlage');
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));
  assert.doesNotMatch(ui, /restEl/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/supplypreview.js', import.meta.url), 'utf8');
  assert.match(main, /text: forecastHead\(f, st\.lives\)/);
});

test('Clean-Pass (Art): der Balken nimmt die Farbe der Prognose, bei Verlust immer Rot', () => {
  assert.equal(barLevel({ lives: 3, ok: true }), 'low');
  assert.equal(barLevel({ lives: 3, ok: false, lost: 1 }), 'low');
  assert.equal(barLevel({ lives: 0, ok: true }), null);
  assert.equal(barLevel({ lives: 0, ok: false, lost: 1 }), CONFIG.preview.forecastLowShare > 1 ? 'fair' : 'low');
  assert.equal(barLevel({ lives: 0, ok: false, lost: 50 }), 'low');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.need-bar\.lv-low \.nb-track \.made \{ background: var\(--danger\); \}/);
});

test('Clean-Pass (Art): bei Munitionsmangel steht „Türme N % leer“ nur hinter „Details“', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/supplypreview.js', import.meta.url), 'utf8');
  // SL-042: with a fire step first, the supply step joins the cause behind „Details“.
  // POLISH 1 „Was fehlt?“: with little dry time (powerFirst) the cause „Türme zu schwach · Bolzen: nur N % leer“ stays visible.
  // QA 07.12. (Frostsee W8): a tower empty the whole wave („Flak leer – Flakwerk bekommt zu wenig Eisen“) stays visible too.
  // QA-SOFORT 14.12. (Eisgang W25, Normal): without an advice line in front (no hint, no gold plan) the cause stays visible.
  assert.match(main, /const front = f\.ok \|\| powerFirst \|\| !!empty \|\| \(!gold && !hint\);/);
  assert.match(main, /cause: front \? cause : null, detail: front \? null : fire && !gold \? `\$\{cause\} · \$\{sstep\.text\}` : `\$\{cause\}\$\{step2\}`/);
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));
  assert.match(ui, /const extra = \[detailChip, strChip/);
});
