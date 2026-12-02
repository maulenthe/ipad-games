// Politur-Pass (CEO 2026-11-30): the end screen fits at 1180×820 and tower values never end in „…“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const rule = (sel) => css.split('}').find((r) => r.trim().split('{')[0].includes(sel));

test('the end screen shows its three stars in one row', () => {
  assert.match(rule('.end-stars .star-list'), /flex-direction: row/);
});

test('tower values wrap instead of ending in an ellipsis', () => {
  const r = rule('.stat b');
  assert.doesNotMatch(r, /text-overflow: ellipsis/);
  assert.doesNotMatch(r, /white-space: nowrap/);
});

test('the lives star names lives left of the start lives', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /Wenig Leben verloren \(\$\{m\.lives\} von \$\{m\.startLives\} übrig\)/);
});

test('QA 2026-12-02: „Nochmal“ after a defeat in two lines, map and difficulty never wrap', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /class: 'btn primary retry'[^\n]*\n\s*el\('b', \{\}, 'Nochmal'\), el\('span', \{\}, `\$\{opts\.mapName\} · \$\{m\.difficulty\}`\)/);
  assert.match(rule('.end-buttons .btn.retry'), /flex-direction: column/);
  assert.match(rule('.btn.retry span'), /white-space: nowrap/);
});
