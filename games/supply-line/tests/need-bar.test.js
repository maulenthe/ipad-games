// QA 2026-12-02 (Eisenkessel W10): demand against production as a bar in the wave preview.
import test from 'node:test';
import assert from 'node:assert/strict';
import { needBar } from '../src/wavebar.js';

test('no bar without a shortage', () => {
  assert.equal(needBar(null), null);
  assert.equal(needBar({ good: 'bolts', need: 600, made: 600 }), null);
  assert.equal(needBar({ good: 'bolts', need: 500, made: 600 }), null);
});

test('gap of the QA case: 600 of 628, mark at the demand', () => {
  const n = needBar({ good: 'bolts', need: 628, made: 600 });
  assert.equal(n.made, 600);
  assert.equal(n.need, 628);
  assert.equal(n.gap, 28);
  assert.equal(n.after, null);
  assert.equal(n.closes, false);
  assert.equal(n.share.need, 1);
  assert.ok(Math.abs(n.share.made - 600 / 628) < 0.001);
});

test('the advised build shows as a light part up to the production after the build', () => {
  const n = needBar({ good: 'bolts', need: 628, made: 600 }, 60);
  assert.equal(n.after, 660);
  assert.equal(n.closes, true);
  assert.equal(n.share.after, 1); // the longest value fills the track
  assert.ok(n.share.need < 1 && n.share.need > n.share.made);
  const part = needBar({ good: 'bolts', need: 628, made: 400 }, 100);
  assert.equal(part.after, 500);
  assert.equal(part.closes, false);
  assert.equal(part.share.need, 1);
});
