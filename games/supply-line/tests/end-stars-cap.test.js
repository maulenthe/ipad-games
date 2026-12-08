// POLISH 4 (QA 05.12., Ende-Bühne): star captions stand on a dark pill without strike-through; the end screen lists
// every made good up to CONFIG.stats.goodsMax (salt and acid were cut at 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');

test('star captions: dark pill, ≥ 12 px, a missed star is not struck through', () => {
  const cap = css.match(/\.star-slot \.cap \{([^}]*)\}/)[1];
  assert.match(cap, /background: var\(--panel-solid\)/);
  assert.ok(parseFloat(THEME.css[cap.match(/font-size: var\(--(fs-[a-z]+)\)/)[1]]) >= 12);
  assert.doesNotMatch(css, /\.star-slot\.off \.cap \{[^}]*line-through/);
});

test('the end screen has room for every good of the longest chains', () => {
  assert.ok(CONFIG.stats.goodsMax >= 6, 'Bolzen, Holz, Kohle, Erz, Eisen, Granaten, Salz, Säure');
  assert.ok(CONFIG.stats.chartLabelGap > 0);
});
