import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSlopes } from '../src/slopeview.js';
import { THEME } from '../src/theme.js';

test('slope marks use a readable stroke and restore canvas state', () => {
  const calls = [];
  const ctx = { save() { calls.push('save'); }, restore() { calls.push('restore'); },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() { calls.push([this.strokeStyle, this.globalAlpha, this.lineWidth]); } };
  drawSlopes(ctx, [[10, 6, 3, 5]], 48);
  assert.deepEqual(calls, ['save', [THEME.steam, 0.28, 1.5], 'restore']);
});
