// QA 2026-11-30: the toast "Welle 1 geschafft" covered the ✓ button and its price. The toast now moves away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { toastShift } from '../src/dodge.js';

const T = CONFIG.toast;
const H = 820;
const toast = { x: 440, y: 500, w: 300, h: 44 };

test('toast stays where it is when the ✓ button is far away or hidden', () => {
  assert.equal(toastShift(toast, null, T.gap, T.top, H - T.bottom), 0);
  assert.equal(toastShift(toast, { x: 100, y: 200, w: 132, h: 56 }, T.gap, T.top, H - T.bottom), 0);
});

test('toast over the ✓ button moves up and leaves the gap', () => {
  const btn = { x: 520, y: 490, w: 132, h: 56 };
  const dy = toastShift(toast, btn, T.gap, T.top, H - T.bottom);
  assert.ok(dy < 0, 'up');
  assert.equal(toast.y + dy + toast.h + T.gap, btn.y, 'toast ends one gap above the button');
});

test('toast moves down when the ✓ button is near the top', () => {
  const t = { ...toast, y: 120 };
  const btn = { x: 520, y: 100, w: 132, h: 56 };
  const dy = toastShift(t, btn, T.gap, T.top, H - T.bottom);
  assert.ok(dy > 0, 'down');
  assert.equal(t.y + dy, btn.y + btn.h + T.gap);
  assert.ok(t.y + dy + t.h <= H - T.bottom, 'stays above the build bar');
});

test('the gap counts: a toast just touching the button moves', () => {
  const btn = { x: 520, y: toast.y + toast.h + T.gap - 1, w: 132, h: 56 };
  assert.notEqual(toastShift(toast, btn, T.gap, T.top, H - T.bottom), 0);
});

test('ui.js places the toast after a toast and after a ✓ change', () => {
  const src = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(src, /function placeToast\(\)/);
  assert.ok((src.match(/placeToast\(\);/g) ?? []).length >= 2, 'showToast and setConfirm call placeToast');
});
