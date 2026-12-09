// Politur-Pass (CEO 2026-11-30): the end screen fits at 1180×820 and tower values never end in „…“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const rule = (sel) => css.split('}').find((r) => r.trim().split('{')[0].includes(sel));

test('the end screen shows its three stars in one row (ART H3.1: star slots on the stage)', () => {
  assert.match(rule('.stage-stars .slots'), /display: flex/);
  assert.doesNotMatch(rule('.stage-stars .slots'), /column/);
});

test('tower values wrap instead of ending in an ellipsis', () => {
  const r = rule('.stat b');
  assert.doesNotMatch(r, /text-overflow: ellipsis/);
  assert.doesNotMatch(r, /white-space: nowrap/);
});

test('the lives star names lives left of the start lives', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /t\('Wenig Leben verloren \(\{n\} von \{of\} übrig\)', \{ n: m\.lives, of: m\.startLives \}\)/);
});

test('Clean-Pass 2026-12-03: every end button has one line and the same height', () => {
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/endwindow.js', import.meta.url), 'utf8'));
  assert.match(ui, /class: 'btn primary retry'[^\n]*END_BUTTONS\.retry\)/);
  assert.match(rule('.end-buttons .btn'), /height: 56px; white-space: nowrap;/);
  assert.ok(!/\.btn\.retry span|\.btn\.replay span|next-chal/.test(css), 'no second button line');
});
