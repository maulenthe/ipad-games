import { test } from 'node:test';
import assert from 'node:assert/strict';
import { queueView } from '../src/queueview.js';
import { CONFIG } from '../src/config.js';

test('map queue shows at most six destination symbols and a bounded pressure ring', () => {
  const destinations = Array.from({ length: 10 }, (_, i) => [`city${i}`, 10 - i]);
  const view = queueView({ waiting: 75, full: false, destinations }, 100);
  assert.deepEqual(view.symbols, destinations.slice(0, 6).map(([id]) => id));
  assert.equal(CONFIG.ui.queueDestinations, 6);
  assert.deepEqual(view.counts, destinations.slice(0, 6).map(([, n]) => n));
  assert.ok(CONFIG.ui.queueSymbolRadius * 1.5 >= 14);
  assert.equal(view.fill, 0.75);
  assert.equal(view.full, false);
  const full = queueView({ waiting: 180, full: true, destinations }, 100);
  assert.equal(full.fill, 1);
  assert.equal(full.full, true);
});

test('empty and invalid-capacity queues do not produce invalid progress', () => {
  assert.deepEqual(queueView({ waiting: 0, full: false, destinations: [['BER', 0]] }, 0), { symbols: [], counts: [], fill: 0, full: false });
});
