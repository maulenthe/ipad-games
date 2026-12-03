// QA 2026-12-03 (Messingküste W10): in the network view the lock chip of a link lay on a workshop, and a tap on the
// workshop locked the link. The chip now slides along its line to a tile without a building; a tap on a building
// always opens the building.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding, buildingAt } from '../src/sim/buildings.js';
import { getNetwork, linkKey, linkHit, linkMid, linkSpot, centerOf } from '../src/sim/network.js';

function hqLink() {
  const s = createState(1);
  s.mapId = undefined;
  const hq = s.buildings[0];
  hq.col = 0; hq.row = 0; // centre 1,1
  const add = (type, col, row) => { const b = makeBuilding(s, type, col, row); s.buildings.push(b); return b; };
  const A = add('depot', 4, 1); // centre 4.5,1.5 – middle of HQ–A is 2.75,1.25 = tile 2,1
  const shop = add('boltshop', 2, 1);
  s.netRev += 1;
  return { s, hq, A, shop };
}

test('the chip of a link never sits on a building tile when its line has a free tile', () => {
  const { s, hq, A, shop } = hqLink();
  const l = getNetwork(s).links.find((k) => k.key === linkKey(hq.id, A.id));
  const m = linkMid(l);
  assert.equal(buildingAt(s, Math.floor(m.x), Math.floor(m.y)), null, 'chip off the workshop');
  // still on the line between both centres
  const a = centerOf(hq);
  const b = centerOf(A);
  const cross = (b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x);
  assert.ok(Math.abs(cross) < 1e-9, 'on the line');
  assert.ok(m.x > a.x && m.x < b.x);
  // a tap on the workshop middle does not reach the chip at zoom 1
  const r = CONFIG.logistics.linkTapPx / CONFIG.world.tile;
  const hit = linkHit(getNetwork(s).links, shop.col + 0.5, shop.row + 0.5, r);
  assert.ok(!hit || Math.hypot(linkMid(hit).x - (shop.col + 0.5), linkMid(hit).y - (shop.row + 0.5)) <= r);
});

test('linkSpot: free middle stays the middle, a full line keeps the middle', () => {
  const a = { type: 'depot', col: 0, row: 0 };
  const b = { type: 'depot', col: 4, row: 0 };
  assert.deepEqual(linkSpot(a, b, () => false), { x: 2.5, y: 0.5 });
  assert.deepEqual(linkSpot(a, b, () => true), { x: 2.5, y: 0.5 });
  const p = linkSpot(a, b, (c) => c === 2);
  assert.notEqual(Math.floor(p.x), 2);
  assert.ok(Math.abs(p.x - 2.5) < 1, 'nearest free point, not the far end');
});

test('main.js: a tap on a building in the network view opens the building, not the link', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /function tapLink\(x, y\) \{\n\s+const \{ col, row \} = tileAt\(x, y\);\n\s+if \(buildingAt\(state, col, row\)\) return false;/);
});
