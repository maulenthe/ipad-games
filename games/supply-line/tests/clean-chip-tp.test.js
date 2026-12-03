// Clean-Pass (Art 2026-12-03): the limit chip on a build card leaves icon, name and price free, and the head of the
// Kommandant window says the TP number once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tpHead } from '../src/commander.js';

const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
const rule = (sel) => css.match(new RegExp(`${sel.replace(/[.*]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] ?? '';
const px = (r, k) => Number(r.match(new RegExp(`(?:^|[\\s;])${k}: (-?\\d+)px`))?.[1]);

test('limit chip: centred on the top edge, its rect ends above the drawn icon', () => {
  const chip = rule('.build-btn .blim');
  const card = rule('.build-btn');
  assert.match(chip, /left: 50%; transform: translateX\(-50%\)/);
  const border = 2;
  const padTop = Number(card.match(/padding: (\d+)px/)[1]);
  const INK = 3; // building icons at 40 px start drawing 3 px below the canvas top (measured, iconCanvas)
  const chipBottom = border + px(chip, 'top') + px(chip, 'height'); // from the card's outer top
  const iconInk = border + padTop + INK; // the card is full: the icon starts right after the padding
  assert.ok(chipBottom <= iconInk, `chip ends at ${chipBottom}px, icon ink starts at ${iconInk}px`);
  assert.ok(px(chip, 'top') < 0, 'half outside the card');
});

test('Kommandant head: the TP number exactly once', () => {
  const once = (s, n) => (s.match(new RegExp(`\\b${n}\\b`, 'g')) ?? []).length === 1;
  const free = tpHead(6, 0);
  assert.equal(free.tone, 'free');
  assert.ok(once(free.text, 6), free.text);
  assert.match(free.text, /TP frei/);
  const some = tpHead(6, 4);
  assert.ok(once(some.text, 2) && !/\b[46]\b/.test(some.text), some.text);
  const all = tpHead(6, 6);
  assert.equal(all.tone, 'done');
  assert.ok(once(all.text, 6), all.text);
  assert.equal(tpHead(0, 0).tone, 'none');
});

test('the head shows tpHead and a bar without a number', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /const tp = tpHead\(m\.points, m\.spent\);/);
  assert.doesNotMatch(ui, /TP: \{spent\} von \{points\} verteilt/);
});
