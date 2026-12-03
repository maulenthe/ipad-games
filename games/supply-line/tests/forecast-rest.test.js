// QA 2026-12-03 (Kupferschlucht W8): „Prognose: −9 ♥“ with 10 ♥ read as „I hold“. The preview names the lives left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { livesLeft } from '../src/wavebar.js';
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

test('Die Vorschau zeigt den Rest in beiden Formen der Nachschub-Zeile', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.equal((ui.match(/\.\.\.restEl\(supply\.rest\)/g) || []).length, 2);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.chip\.supply small\.rest\.tight \{ color: var\(--danger\); font-weight: 700; \}/);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /rest: livesLeft\(f, st\.lives\)/);
});
