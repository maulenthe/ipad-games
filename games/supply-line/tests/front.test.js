// SL-025 (Checkliste 6): the front breaks during a wave – enemies pass towers without ammo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { centerOf } from '../src/sim/network.js';
import { frontBreak } from '../src/sim/breach.js';
import { warning, mapAlert } from '../src/hints.js';
import { getMap, pointOnPath } from '../src/sim/map.js';
import { tr } from '../src/i18n.js';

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

// QA 07.12. (Frostsee W15): „Front bricht: 9 durch“ at 17 of 17 ♥ – the inner towers took every enemy.
const along = (s, d, route = 0) => {
  const p = { x: 0, y: 0 };
  pointOnPath(getMap(s.mapId), d, p, route);
  return p;
};
const towerOn = (s, type, d, status) => {
  const p = along(s, d);
  const b = makeBuilding(s, type, Math.floor(p.x), Math.floor(p.y));
  b.status = status;
  s.buildings.push(b);
  return b;
};
const walker = (s, type, d) => {
  const p = along(s, d);
  s.enemies.push({ id: 950 + s.enemies.length, type, hp: 10, x: p.x, y: p.y, route: 0, pos: d });
};

test('QA 07.12.: an armed second row down the route holds the front – yellow, not red', () => {
  const s = camp();
  towerOn(s, 'crossbow', 8, 'noAmmo');
  walker(s, 'runner', 8);
  assert.equal(frontBreak(s).held, false, 'no second row: the enemy reaches the gate');
  towerOn(s, 'crossbow', 25, 'ok');
  const f = frontBreak(s);
  assert.equal(f.held, true, 'the armed crossbow further on meets the enemy');
  assert.equal(f.enemies, 1);
  const w = warning(s, f);
  assert.equal(w.kind, 'caution', 'no life at stake: no red');
  assert.equal(w.short, 'Armbrust leer – 1 Gegner an der ersten Reihe vorbei');
  assert.match(w.text, /Die zweite Reihe hält noch\./);
  assert.equal(mapAlert(w).act, w.act, 'the yellow line keeps its step');
  assert.equal(tr('en', '{tower} leer – {n} Gegner an der ersten Reihe vorbei'), '{tower} empty – {n} enemies past the first row');
});

test('QA 07.12.: a tower behind the enemy is no second row; red counts only the enemies without one', () => {
  const s = camp();
  towerOn(s, 'crossbow', 8, 'ok');
  towerOn(s, 'crossbow', 40, 'noAmmo');
  walker(s, 'runner', 40);
  const f = frontBreak(s);
  assert.equal(f.held, false, 'the armed tower stands behind the enemy');
  assert.equal(warning(s, f).kind, 'danger');
  const t = camp();
  towerOn(t, 'crossbow', 8, 'noAmmo');
  towerOn(t, 'crossbow', 40, 'noAmmo');
  towerOn(t, 'crossbow', 25, 'ok');
  walker(t, 'runner', 8); // meets the armed row at 25
  walker(t, 'runner', 40); // past every armed tower
  const g = frontBreak(t);
  assert.equal(g.held, false);
  assert.equal(g.enemies, 1, 'red counts only the enemy that reaches the gate');
  assert.equal(g.passed, 2);
});

test('QA 07.12.: a ground-only tower is no second row (and no cover) for a flyer', () => {
  const s = createState(1, 'frostsee', 'normal', 'campaign');
  s.phase = 'wave';
  towerOn(s, 'flak', 8, 'noAmmo');
  towerOn(s, 'mortar', 25, 'ok');
  walker(s, 'flyer', 8);
  const f = frontBreak(s);
  assert.ok(f, 'the flak is empty, the mortar cannot shoot up');
  assert.equal(f.held, false);
  assert.equal(f.type, 'flak');
});
