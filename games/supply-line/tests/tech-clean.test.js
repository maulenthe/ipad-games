// Clean-Pass 2026-12-03 (Art, Forschung): every number once, all nodes built the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { techNodeView, offeredDepth } from '../src/techview.js';
import { CONFIG } from '../src/config.js';

const node = (state, extra = {}) => ({ state, cost: 120, missing: 0, reason: '', requires: [], ...extra });

test('12 FP for a 120 FP node: the price stands on the node, the rest only on the button', () => {
  const v = techNodeView(node('poor', { missing: 108, reason: 'Dir fehlen 108 FP.' }));
  assert.equal(v.foot, '120 FP');
  assert.equal(v.footTone, 'short');
  assert.equal(v.button.label, 'Noch 108 FP');
  assert.equal(v.button.ok, false);
  const all = [v.foot, v.button.label].join(' ');
  assert.equal(all.split('108').length - 1, 1, '„108“ appears exactly once');
  assert.equal(all.split('120').length - 1, 1, 'the price appears exactly once');
});

test('affordable: brass price, button names the price; researched: no price at all', () => {
  const ok = techNodeView(node('ok'));
  assert.equal(ok.footTone, 'afford');
  assert.equal(ok.button.label, 'Erforschen · 120 FP');
  assert.equal(ok.button.ok, true);
  const done = techNodeView(node('done'));
  assert.equal(done.foot, '');
  assert.equal(done.button.label, 'Erforscht ✓');
  assert.equal(techNodeView(node('locked')).button.label, '🔒 Gesperrt');
  assert.equal(techNodeView(node('soon')).foot, 'bald');
});

test('a node whose prerequisite the map does not offer sits in the first row (no line into nothing)', () => {
  const N = CONFIG.tech.nodes;
  const all = new Set(Object.keys(N));
  assert.equal(offeredDepth('service', N, all), 1);
  const noChainB = new Set([...all].filter((id) => id !== 'chainB'));
  assert.equal(offeredDepth('service', N, noChainB), 0, 'Eisenkessel: Wartung next to Depot II');
  assert.equal(offeredDepth('reserve', N, all), 1);
  assert.equal(offeredDepth('chainD', N, all), 2);
});
