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

test('jamZone: before a jammer wave it names the ways within range of the path, and only those', async () => {
  const { jamZone } = await import('../src/sim/jammer.js');
  const { wavePreview } = await import('../src/sim/waves.js');
  const { getNetwork } = await import('../src/sim/network.js');
  const { CONFIG } = await import('../src/config.js');
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  assert.equal(jamZone(s, wavePreview(1, 1, s)), null, 'no jammers in wave 1');
  const pre = wavePreview(10, 1, s);
  assert.deepEqual(jamZone(s, pre), { count: jamZone(s, pre).count, routes: [0], links: [] }, 'no link yet');
  assert.ok(jamZone(s, pre).count > 0, 'wave 10 has jammers');
  // HQ (12, 7) → depot (15, 9): the way ends 2.5 tiles from the path bend at (17.5, 9.5) – inside the radio hole.
  s.buildings.push(makeBuilding(s, 'depot', 15, 9));
  s.netRev += 1;
  const key = getNetwork(s).links[0].key;
  assert.deepEqual(jamZone(s, pre).links, [key]);
  // With a tiny range the same way lies outside.
  const J = CONFIG.enemies.jammer.jammer;
  const range = J.range;
  J.range = 0.5;
  try { assert.deepEqual(jamZone(s, pre).links, []); } finally { J.range = range; }
});

test('the jammer line before the wave fits the alert (≤ 30 characters, German and English)', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/lang/en.js', import.meta.url), 'utf8');
  for (const de of ['Funkloch in Welle {w}: {n} Wege', 'Funkloch in Welle {w}: 1 Weg', 'Störsender in Welle {w}']) {
    const fill = (x) => x.replace('{w}', '15').replace('{n}', '12');
    assert.ok(fill(de).length <= 30, de);
    const en = src.match(new RegExp(`'${de.replace(/[{}]/g, '\\$&')}': '([^']+)'`))?.[1];
    assert.ok(en && fill(en).length <= 30, `${de} → ${en}`);
  }
});
