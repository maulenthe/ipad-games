// QA 2026-12-01: the toast „★ Herausforderung: Höchstens 6 Depots“ lay on the research window.
// An open window is always free to read: the toast sits above the window or waits until it is closed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { toastFitsAbove } from '../src/dodge.js';

const W = CONFIG.toast.window;

test('toast fits above a window with free space at the top', () => {
  assert.equal(toastFitsAbove(40, 120, W.top, W.gap), true);
});

test('toast waits when the window reaches the top edge (research window at 1180 × 820)', () => {
  assert.equal(toastFitsAbove(40, 33, W.top, W.gap), false);
  assert.equal(toastFitsAbove(40, W.top + 40 + W.gap - 1, W.top, W.gap), false);
  assert.equal(toastFitsAbove(40, W.top + 40 + W.gap, W.top, W.gap), true);
});

test('UI holds a toast while a window covers it and shows it again when the window closes', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const toasts = readFileSync(new URL('../src/toastview.js', import.meta.url), 'utf8');
  assert.match(toasts, /toastFitsAbove\(/);
  assert.match(toasts, /function holdToast\(/);
  assert.match(ui, /function closeModal\(\) \{[\s\S]*?releaseToast\(\);/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.toast\.top \{[^}]*top:/);
});

test('UI checks the room again when a taller window replaces a small one (menu → Kampagne)', () => {
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(readFileSync(new URL('../src/toastview.js', import.meta.url), 'utf8'), /function toastRoom\(\)/);
  assert.match(ui, /\} else fitToast\(\);/);
  assert.match(ui, /requestAnimationFrame\(fitToast\);/);
  // The size class (e.g. „maps“ at 92 % height) comes after openModal: the room is checked again then.
  assert.match(ui, /function panelClass\(\.\.\.cls\) \{\s*modal\.firstChild\.classList\.add\(\.\.\.cls\);\s*fitToast\(\);/);
  assert.doesNotMatch(ui, /modal\.firstChild\.classList\.add\('/);
});
