// QA 2026-12-01: the iPad has no hover – the scale of „je Gold“ stands in the heading line, values with one decimal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasPerGold, PER_GOLD_NOTE } from '../src/ui.js';

test('„je Gold“ badge only for an upgrade with more Wirkung and a known ratio', () => {
  assert.equal(hasPerGold({ power: [10, 14], perGold: 1.4 }), true);
  assert.equal(hasPerGold({ power: [10, 10], perGold: 1.4 }), false);
  assert.equal(hasPerGold({ power: [10, 10.02], perGold: 1.4 }), false, 'shows +0 %: no badge');
  assert.equal(hasPerGold({ power: [10, 14], perGold: 0 }), false);
  assert.equal(hasPerGold(null), false);
});

test('legend names the comparison without hover and fits beside „AUSBAU“', () => {
  assert.match(PER_GOLD_NOTE, /neuer Turm/);
  assert.ok(PER_GOLD_NOTE.length <= 40, 'one line beside the heading');
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.ctl-label \.ctl-note \{[^}]*text-transform: none/);
});

test('upgrade values show one decimal', () => {
  const src = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(src, /const DEC = new Intl\.NumberFormat\('de-DE', \{ maximumFractionDigits: 1 \}\)/);
});
