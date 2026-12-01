// SL-025 (Checkliste 6): the front breaks during a wave – enemies pass towers without ammo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { centerOf } from '../src/sim/network.js';
import { frontBreak } from '../src/sim/breach.js';
import { warning } from '../src/hints.js';

const camp = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  return s;
};
const tower = (s, col, row, status) => {
  const b = makeBuilding(s, 'crossbow', col, row);
  b.status = status;
  s.buildings.push(b);
  return b;
};
const enemyAt = (s, b, dx = 1, pos = 10) => {
  const c = centerOf(b);
  const e = { id: 900 + s.enemies.length, type: 'runner', hp: 10, x: c.x + dx, y: c.y, route: 0, pos };
  s.enemies.push(e);
  return e;
};

test('an enemy in reach of a dry tower, and of no armed tower, breaks the front', () => {
  const s = camp();
  const dry = tower(s, 9, 5, 'noAmmo');
  enemyAt(s, dry);
  const f = frontBreak(s);
  assert.ok(f, 'the front breaks');
  assert.equal(f.enemies, 1);
  assert.deepEqual(f.towers, [dry.id]);
  assert.equal(f.type, 'crossbow');
  assert.equal(f.offline, false);
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0; // nothing waits in the HQ: build makers
  const w = warning(s, f);
  assert.equal(w.kind, 'danger');
  assert.match(w.text, /^⚠ Front bricht: Ein Gegner zieht an leeren Armbrüsten vorbei\. Bolzen fehlen\. Baue eine Bolzenwerkstatt\./);
});

test('an armed tower in reach holds the front; outside a wave nothing breaks', () => {
  const s = camp();
  const dry = tower(s, 9, 5, 'noAmmo');
  tower(s, 9, 7, 'ok');
  enemyAt(s, dry, 0.5);
  assert.equal(frontBreak(s), null, 'the armed tower reaches the enemy');
  const t = camp();
  const d2 = tower(t, 9, 5, 'noAmmo');
  enemyAt(t, d2, 30); // far away from every tower
  assert.equal(frontBreak(t), null, 'an enemy no tower reaches is a range gap, not a broken front');
  t.phase = 'build';
  enemyAt(t, d2);
  assert.equal(frontBreak(t), null);
});

test('the most advanced slipping enemy is the spot; towers out of the network get the depot advice', () => {
  const s = camp();
  const dry = tower(s, 9, 5, 'offline');
  enemyAt(s, dry, 0.5, 5);
  const lead = enemyAt(s, dry, -0.5, 20);
  const f = frontBreak(s);
  assert.equal(f.enemies, 2);
  assert.equal(f.x, lead.x);
  assert.equal(f.offline, true);
  assert.match(warning(s, f).text, /2 Gegner ziehen an leeren Armbrüsten vorbei\. Diese Türme liegen außerhalb des Netzes/);
});
