// Clean-Pass 2026-12-03 (QA Kohlental W3–W9 + Art Rostfluss W12): the wave preview says in 2 seconds whether the
// wave holds and what to build. Head with the wave size, one forecast, one bar, one step; details behind a button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { forecastLevel, previewRow } from '../src/wavebar.js';
import { signHalfW, gateSigns } from '../src/gatesign.js';

const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8')) + readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
// ui.js touches the DOM only inside createUI, so its pure helpers can be imported in node.
const { previewCount, previewCoverShown, PREVIEW_MORE } = await import('../src/ui.js');

test('head names the wave and its size once', () => {
  assert.equal(previewCount([{ type: 'runner', count: 20 }]), '20 Läufer');
  assert.equal(previewCount([{ type: 'swarm', count: 30 }]), '30 Schwärme');
  assert.equal(previewCount([{ type: 'swarm', count: 30 }, { type: 'colossus', count: 2 }]), '32 Gegner');
  for (const [k, e] of Object.entries(CONFIG.enemies)) if (!e.boss) assert.ok(e.plural, `${k}: plural`);
});

test('„In Reichweite“ stands in the preview only when it asks for a step', () => {
  assert.equal(previewCoverShown(null, {}), false);
  assert.equal(previewCoverShown({ low: false, level: 'good' }, { advice: null, gold: null }), false);
  assert.equal(previewCoverShown({ low: false, level: 'fair' }, { advice: null, gold: null }), false, 'knapp without a step waits');
  assert.equal(previewCoverShown({ low: true, level: 'low' }, { advice: null, gold: null }), true);
  assert.equal(previewCoverShown({ low: false, level: 'fair' }, { advice: 'crossbow', gold: null }), true);
  assert.equal(previewCoverShown({ low: false, level: 'fair' }, { advice: null, gold: { gold: 90 } }), true);
  // Strength and enemy growth wait behind the same details button as in the tower panel.
  assert.match(ui, /const extra = \[detailChip, strChip, coverAct \? null : coverChip\]/);
  assert.match(ui, /class: 'btn pmore', 'aria-expanded'/);
  assert.match(PREVIEW_MORE.closed, /^Details/);
  assert.match(css, /\.preview \.btn\.pmore \{ pointer-events: auto;/);
});

test('forecast colour: amber below the low share, red from it (Art)', () => {
  const low = CONFIG.preview.forecastLowShare;
  assert.equal(forecastLevel({ ok: true }), null);
  assert.equal(forecastLevel({ ok: false, lost: 1 }), 'fair');
  assert.equal(forecastLevel({ ok: false, lost: low - 1 }), 'fair');
  assert.equal(forecastLevel({ ok: false, lost: low }), 'low');
  assert.equal(forecastLevel({ ok: false, lost: null }), 'low');
});

test('need bar: one number pair, „mit Bau“ as a legend without number and ✓', () => {
  const fn = ui.slice(ui.indexOf('function needBarEl'), ui.indexOf('function renderBalance'));
  assert.doesNotMatch(fn, /el\('em', \{\}, `−/);
  assert.doesNotMatch(fn, /✓/);
  assert.match(fn, /'mit Bau'/);
});

test('boss row: name in one cell, „Boss“ as a badge; preview at most as wide as the tower panel (336 px, HUD-Entwurf)', () => {
  assert.equal(previewRow({ type: 'colossus', count: 2 }).name, CONFIG.enemies.colossus.name);
  assert.equal(CONFIG.preview.maxWidth, 336);
  assert.match(ui, /Math\.min\(room\.preview, CONFIG\.preview\.maxWidth\)/);
});

test('gate signs: width from the text with 8 px padding (design system, 8 grid), an entrance shows no »', () => {
  const S = CONFIG.gateSign.size;
  assert.equal(S.pad, 8);
  const gate = signHalfW(60, 'gate');
  const entry = signHalfW(60, 'entry');
  assert.equal(gate - entry, (S.heart + S.gap) / 2);
  assert.ok(2 * signHalfW(64, 'entry') >= 64 + 2 * S.pad + S.arrow, 'text never touches the frame');
  assert.doesNotMatch(ui, /'»'/);
  // Two measured signs on one edge never overlap.
  const box = { l: 0, r: 1000, t: 0, b: 700 };
  const [a, b] = gateSigns([{ route: 0, name: 'Anmarsch', kind: 'entry', s: { x: 1200, y: 100 }, halfW: 70 },
    { route: 1, name: 'Tor', s: { x: 1200, y: 110 }, halfW: 40 }], box);
  assert.equal(a.halfW, 70);
  assert.ok(Math.abs(a.y - b.y) >= 2 * CONFIG.gateSign.halfH || Math.abs(a.x - b.x) >= a.halfW + b.halfW);
});

test('HUD-Entwurf: the head is „Welle N“ plus the size, the forecast shows the lives left as a bar', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/supplypreview.js', import.meta.url), 'utf8');
  assert.match(ui, /el\('b', \{\}, label\), el\('small', \{\}, previewCount\(items\)\)/);
  assert.match(main, /keep: st\.lives > 0 \? Math\.max\(0, st\.lives - f\.lives\) \/ st\.lives : 0/);
  assert.match(main, /text: holds\.text, keep: 1,/);
  assert.match(css, /\.preview \.chip\.supply \.keep \{[^}]*var\(--p, 0\)/);
  assert.doesNotMatch(css.slice(css.indexOf('(6) Wave preview')), /text-transform: uppercase/);
});
