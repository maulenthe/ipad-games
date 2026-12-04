// QA 2026-12-04 (Probe Störsender, Ausgeschöpft W10): a tower whose carriers stand in a radio hole names the jammer
// as the cause (feedcause.js, panel and map line from one model: radioHole), not „Baue ein Depot“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { radioHole } from '../src/sim/jammer.js';
import { feedCause } from '../src/feedcause.js';

function scene() {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  const hq = s.buildings[0];
  const tower = makeBuilding(s, 'crossbow', hq.col + 3, hq.row);
  tower.status = 'lowAmmo';
  s.buildings.push(tower);
  s.netRev = (s.netRev ?? 0) + 1;
  const c = { x: hq.col + 1, y: hq.row + 0.5 };
  s.carriers.push({ id: s.nextId++, good: 'bolts', n: 1, to: tower.id, pts: [c.x, c.y, c.x + 3, c.y], len: 3, d: 0.5 });
  return { s, tower, c };
}
function jammerAt(s, x, y) {
  spawnEnemy(s, 'jammer', 1, 0, 0);
  const e = s.enemies.at(-1);
  e.x = x; e.y = y;
  return e;
}

test('radioHole: counts the carriers to the given buildings inside a jammer range, with the jammer spot', () => {
  const { s, tower, c } = scene();
  assert.equal(radioHole(s, [tower.id]), null, 'no jammer');
  const far = jammerAt(s, c.x + 30, c.y + 20);
  assert.equal(radioHole(s, [tower.id]), null, 'jammer out of range');
  const e = jammerAt(s, c.x + 1, c.y + 1);
  const h = radioHole(s, [tower.id]);
  assert.deepEqual(h, { count: 1, x: e.x, y: e.y }, 'the jammer that holds the carrier');
  assert.equal(radioHole(s, [tower.id + 99]), null, 'other targets do not count');
  assert.equal(radioHole(s)?.count, 1, 'null = every building');
  e.hp = 0;
  assert.equal(radioHole(s, [tower.id]), null, 'a dead jammer holds nothing');
  assert.ok(far);
});

test('feedCause: a tower in a radio hole names the jammer, one step, „Zeigen ›“ to the jammer', () => {
  const { s, tower, c } = scene();
  assert.notEqual(feedCause(s, tower).kind, 'radio');
  const e = jammerAt(s, c.x + 1, c.y);
  const f = feedCause(s, tower);
  assert.equal(f.kind, 'radio');
  assert.match(f.row[1], /^Funkloch · 1 Träger stehen$/);
  assert.match(f.step, /Störsender/);
  assert.doesNotMatch(`${f.row[1]} ${f.step}`, /Depot/);
  assert.deepEqual(f.target, { jammer: { x: e.x, y: e.y } });
});
