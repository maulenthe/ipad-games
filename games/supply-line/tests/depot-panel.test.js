// Clean-Pass 2026-12-03 (Art, Depot-Panel): depot and HQ panel built like the tower panel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { depotView } from '../src/depotview.js';
import { costParts } from '../src/ui.js';

const base = { kind: 'depot', level: 1, stages: 3, load: 0.26, loadLevel: 'ok', now: { radius: 3, throughput: 4 }, gold: 200,
  next: { level: 2, cost: 50, radius: 4, throughput: 8, tech: null } };

test('load is a bar with one word, a full depot says what to do', () => {
  assert.deepEqual(depotView(base).load, { share: 0.26, word: 'frei', tone: 'good', tip: '' });
  assert.equal(depotView({ ...base, loadLevel: 'busy' }).load.word, 'knapp');
  const full = depotView({ ...base, load: 1.4, loadLevel: 'full' }).load;
  assert.equal(full.share, 1);
  assert.equal(full.tone, 'bad');
  assert.match(full.tip, /Depot daneben/);
  assert.match(depotView({ ...base, kind: 'hq', loadLevel: 'full' }).load.tip, /HQ aus/);
  assert.equal(depotView({ ...base, load: null }).load, null, 'outside the network: no load bar');
  // QA 04.12.: the cableway has no upgrade, so its tip must not suggest one.
  const cable = depotView({ ...base, kind: 'cableway', loadLevel: 'full', next: null }).load.tip;
  assert.match(cable, /Seilbahn trägt/);
  assert.doesNotMatch(cable, /aus/);
});

test('upgrade card: stage tree, price chip and values before → after (no percent, no stage line)', () => {
  const v = depotView(base);
  assert.deepEqual(v.nodes.map((n) => n.state), ['done', 'next', 'later']);
  assert.equal(v.next.name, 'Stufe II');
  assert.equal(v.next.price, '50 Gold');
  assert.equal(v.next.ok, true);
  assert.deepEqual(v.next.rows.map((r) => [r.label, r.from, r.to, r.unit]), [['Netzradius', 3, 4, 'Felder'], ['Durchsatz', 4, 8, 'Güter/s']]);
  assert.equal(v.doneText, '');
});

test('locked by research: the chip names the research and the price, the node shows the lock', () => {
  const v = depotView({ ...base, next: { ...base.next, tech: 'Depot II' } });
  assert.equal(v.next.price, '🔒 Depot II · 50 Gold');
  assert.deepEqual(costParts(v.next.price), { why: '🔒 Depot II', price: '50 Gold', warn: true });
  assert.equal(v.next.ok, false);
  assert.equal(v.nodes[1].tech, true);
  const poor = depotView({ ...base, gold: 38 });
  assert.equal(poor.next.price, 'fehlen 12 Gold');
  assert.equal(poor.next.ok, false);
});

test('top stage: no card button, the current values stand once', () => {
  const v = depotView({ ...base, level: 2, stages: 2, next: null, now: { radius: 4, throughput: 8 } });
  assert.deepEqual(v.nodes.map((n) => n.state), ['done', 'done']);
  assert.equal(v.next, null);
  assert.equal(v.doneText, 'Netzradius 4 Felder · Durchsatz 8 Güter/s');
});
