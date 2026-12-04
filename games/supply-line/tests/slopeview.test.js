import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSlopes, slopeFlashStrength, drawSlopeFlash } from '../src/slopeview.js';
import { THEME } from '../src/theme.js';

test('slope marks use a readable stroke and restore canvas state', () => {
  const calls = [];
  const ctx = { save() { calls.push('save'); }, restore() { calls.push('restore'); },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() { calls.push([this.strokeStyle, this.globalAlpha, this.lineWidth]); } };
  drawSlopes(ctx, [[10, 6, 3, 5]], 48);
  assert.deepEqual(calls, ['save', [THEME.steam, 0.28, 1.5], 'restore']);
});

test('the lesson highlight fades and stops without changing the canvas state', () => {
  assert.equal(slopeFlashStrength(-1, 2), 0);
  assert.equal(slopeFlashStrength(0, 2), 1);
  assert.equal(slopeFlashStrength(1, 2), 0.5);
  assert.equal(slopeFlashStrength(2, 2), 0);
  const calls = [];
  const ctx = { save() { calls.push('save'); }, restore() { calls.push('restore'); },
    fillRect(...rect) { calls.push(rect); } };
  drawSlopeFlash(ctx, [[13, 2, 4, 22]], 48, 0.5);
  assert.deepEqual(calls, ['save', [624, 96, 192, 1056], 'restore']);
});
