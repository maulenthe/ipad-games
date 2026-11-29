// SL-030: safe building – the ✓ button sits next to the pinned preview and always stays on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { confirmPlace } from '../src/placement.js';

const C = CONFIG.buildConfirm;
const W = 1180;
const H = 820;
const inside = (p) => p.x >= C.margin && p.x + p.w <= W - C.margin && p.y >= C.top && p.y + p.h <= H - C.bottom;
const overlaps = (p, a, b) => p.x < b.x && p.x + p.w > a.x && p.y < b.y && p.y + p.h > a.y;

test('✓ sits right of the building when there is room', () => {
  const a = { x: 400, y: 300 };
  const b = { x: 448, y: 348 };
  const p = confirmPlace(a, b, W, H, true, 40);
  assert.equal(p.x, b.x + C.gap);
  assert.ok(inside(p));
  assert.ok(!overlaps(p, a, b));
  assert.equal(p.cost, 40);
  assert.equal(p.ok, true);
});

test('✓ moves to the left at the right screen edge and never covers the building', () => {
  const a = { x: 1100, y: 300 };
  const b = { x: 1148, y: 348 };
  const p = confirmPlace(a, b, W, H, true, 50);
  assert.ok(p.x + p.w <= a.x);
  assert.ok(inside(p));
  assert.ok(!overlaps(p, a, b));
});

test('✓ stays clear of the HUD and the build bar', () => {
  for (const y of [0, 40, 700, 800]) {
    const p = confirmPlace({ x: 500, y }, { x: 548, y: y + 48 }, W, H, true, 30);
    assert.ok(inside(p), `inside for y=${y}`);
  }
});

test('the ✓ button is large enough for a finger (≥ 44 px)', () => {
  assert.ok(C.w >= 44 && C.h >= 44);
});
