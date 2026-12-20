// SL-028: status chip on buildings names the missing input or the full good.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusMark } from '../src/marks.js';

test('status mark: missing input, full store, offline, paused, nothing when fine', () => {
  assert.deepEqual(statusMark({ type: 'boltshop', status: 'noInput', input: { wood: 0 } }), { kind: 'noInput', good: 'wood' });
  assert.equal(statusMark({ type: 'foundry', status: 'noInput', input: { iron: 0 } }).good, 'iron');
  assert.deepEqual(statusMark({ type: 'boltshop', status: 'outputFull', output: { bolts: 12 } }), { kind: 'outputFull', good: 'bolts' });
  assert.deepEqual(statusMark({ type: 'lab', status: 'noInput', input: {} }), { kind: 'noInput', good: 'bolts' });
  assert.deepEqual(statusMark({ type: 'sawmill', status: 'offline' }), { kind: 'offline', good: null });
  assert.deepEqual(statusMark({ type: 'sawmill', status: 'paused' }), { kind: 'paused', good: null });
  assert.equal(statusMark({ type: 'sawmill', status: 'working' }), null);
  // Towers show their ammo gauge; only "offline" gets a chip.
  assert.equal(statusMark({ type: 'crossbow', status: 'noAmmo' }), null);
  assert.equal(statusMark({ type: 'crossbow', status: 'offline' }).kind, 'offline');
});

test('status mark: the missing input is the one below the recipe amount', async () => {
  const { CONFIG } = await import('../src/config.js');
  const r = CONFIG.buildings.smelter.recipe;
  const goods = Object.keys(r.in);
  assert.ok(goods.length >= 2);
  const input = Object.fromEntries(goods.map((g) => [g, r.in[g]]));
  input[goods[1]] = 0;
  assert.equal(statusMark({ type: 'smelter', status: 'noInput', input }).good, goods[1]);
});

// Art 2026-12-02 (Eisenkessel W10): 8 dark „Lager voll“ chips around the HQ hid the 1–2 buildings with a problem.
test('a chip means „act here“: store full only in the network view', async () => {
  const { chipShown } = await import('../src/marks.js');
  const full = statusMark({ type: 'boltshop', status: 'outputFull', output: { bolts: 12 } });
  assert.equal(chipShown(full, false), false);
  assert.equal(chipShown(full, true), true);
  // Bedarf sichtbar (20.12.): a waiting factory has no chip – the red need sign speaks (sim/need.js)
  assert.equal(chipShown(statusMark({ type: 'boltshop', status: 'noInput', input: { wood: 0 } }), true), false);
  assert.equal(chipShown(statusMark({ type: 'boltshop', status: 'offline' }), false), true);
  assert.equal(chipShown(null, true), false);
});

test('the chip stays on its building: values for the edge and the size share', async () => {
  const { CONFIG } = await import('../src/config.js');
  const M = CONFIG.anim.statusMark;
  assert.ok(M.edgePx <= 4);
  assert.ok(M.maxShare > 0 && M.maxShare <= 0.8);
});
