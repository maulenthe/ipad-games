// SL-050 Lieferwege (Gesellschafter 03.12., Issue #92): a carrier avoids a busy depot over free depots
// (at most `detourMax` depots longer, also loading at another depot in reach), and the player can lock a
// depot link in the network view. A lock that would cut a depot off the HQ is refused.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { getNetwork, linkKey, linkHit, linkMid } from '../src/sim/network.js';
import { send, linkFlowing } from '../src/sim/logistics.js';
import { migrate } from '../src/sim/migrate.js';

/**
 * HQ (centre 1,1) – A (4.5,1.5) – C (7.5,1.5); A – B (4.5,4.5) – D (7.5,4.5) – C. A sawmill next to the HQ
 * (the HQ is its nearest depot, A is in reach too), a bolt shop next to C (only C in reach).
 */
function ring() {
  const s = createState(1);
  s.mapId = undefined; // free geometry, no map rules
  const hq = s.buildings[0];
  hq.col = 0; hq.row = 0;
  const add = (type, col, row) => { const b = makeBuilding(s, type, col, row); s.buildings.push(b); return b; };
  const A = add('depot', 4, 1);
  const B = add('depot', 4, 4);
  const C = add('depot', 7, 1);
  const D = add('depot', 7, 4);
  const saw = add('sawmill', 2, 1);
  const shop = add('boltshop', 9, 0);
  saw.output.wood = 3;
  s.netRev += 1;
  return { s, hq, A, B, C, D, saw, shop };
}

test('Netz: Verbindungen und mögliche Ladestellen', () => {
  const { s, hq, A, B, C, D, saw } = ring();
  const net = getNetwork(s);
  assert.deepEqual(net.links.map((l) => l.key).sort(), [linkKey(hq.id, A.id), linkKey(A.id, B.id), linkKey(A.id, C.id), linkKey(B.id, D.id), linkKey(C.id, D.id)].sort());
  assert.equal(net.homeOf.get(saw.id), hq.id, 'nächstes Depot der Säge ist das HQ');
  assert.deepEqual(net.homesOf(saw), [hq.id, A.id]);
  assert.deepEqual(net.route(hq.id, C.id), [hq.id, A.id, C.id]);
});

test('Umweg: Depot A auf dem Weg ausgelastet – der Träger fährt über D', () => {
  const { s, A, B, C, D, shop } = ring();
  const far = makeBuilding(s, 'sawmill', 3, 6); // only B in reach
  s.buildings.push(far); far.output.wood = 3; s.netRev += 1;
  const net = getNetwork(s);
  assert.deepEqual(net.route(B.id, C.id), [B.id, A.id, C.id], 'kürzester Weg über A');
  A.tokens = 0;
  const d0 = D.tokens;
  assert.equal(send(s, far, shop, 'wood'), true);
  const k = s.carriers.at(-1);
  const pts = [];
  for (let i = 0; i < k.pts.length; i += 2) pts.push(`${k.pts[i]},${k.pts[i + 1]}`);
  assert.ok(!pts.includes('4.5,1.5'), 'nicht über A');
  assert.ok(pts.includes('7.5,4.5'), 'über D');
  assert.ok(D.tokens < d0);
  assert.equal(A.blocked, 1, 'A bleibt als Engpass markiert');
  assert.ok(linkFlowing(s, linkKey(B.id, D.id)) && linkFlowing(s, linkKey(C.id, D.id)));
  assert.ok(!linkFlowing(s, linkKey(A.id, C.id)));
});

test('Kein Umweg am eigenen Depot: ist das Start- oder Ziel-Depot voll, wartet die Lieferung', () => {
  const { s, hq, A, C, saw, shop } = ring();
  assert.equal(CONFIG.logistics.detourMax, 2);
  assert.equal(CONFIG.logistics.detourHomes, false, 'Balance der Karten 1–5 bleibt');
  hq.tokens = 0; // the HQ is the depot of the sawmill
  assert.equal(send(s, saw, shop, 'wood'), false);
  hq.tokens = 6; C.tokens = 0; // C is the only depot of the shop
  assert.equal(send(s, saw, shop, 'wood'), false);
  assert.equal(s.carriers.length, 0);
  // A on the way busy and no way around it from the HQ: no delivery either.
  C.tokens = 4; A.tokens = 0;
  assert.equal(send(s, saw, shop, 'wood'), false);
});

test('Umweg über B und D, wenn die Verbindung A–C gesperrt ist; keine Schleifen', () => {
  const { s, hq, A, B, C, D } = ring();
  assert.equal(applyAction(s, { type: 'lockLink', a: C.id, b: A.id, locked: true }).ok, true);
  assert.deepEqual(s.locks, [linkKey(A.id, C.id)]);
  const net = getNetwork(s);
  assert.equal(net.links.find((l) => l.key === linkKey(A.id, C.id)).locked, true);
  const r = net.route(hq.id, C.id);
  assert.deepEqual(r, [hq.id, A.id, B.id, D.id, C.id]);
  assert.equal(new Set(r).size, r.length);
  // Free it again.
  assert.equal(applyAction(s, { type: 'lockLink', a: A.id, b: C.id, locked: false }).ok, true);
  assert.deepEqual(s.locks, []);
  assert.deepEqual(getNetwork(s).route(hq.id, C.id), [hq.id, A.id, C.id]);
});

test('Sperre, die ein Depot vom HQ trennt, wird abgelehnt', () => {
  const { s, hq, A, B } = ring();
  const r = applyAction(s, { type: 'lockLink', a: hq.id, b: A.id, locked: true });
  assert.equal(r.ok, false);
  assert.match(r.reason, /einzige Weg/);
  assert.deepEqual(s.locks, []);
  assert.equal(getNetwork(s).depots.length, 5);
  assert.equal(applyAction(s, { type: 'lockLink', a: hq.id, b: B.id, locked: true }).ok, false, 'keine Verbindung');
});

test('Abriss entfernt die Sperren seiner Verbindungen', () => {
  const { s, A, C, D } = ring();
  applyAction(s, { type: 'lockLink', a: A.id, b: C.id, locked: true });
  assert.equal(applyAction(s, { type: 'demolish', id: D.id }).ok, true);
  assert.deepEqual(s.locks, [linkKey(A.id, C.id)], 'A–C bleibt (D lag nicht daran)');
  assert.equal(applyAction(s, { type: 'demolish', id: C.id }).ok, true);
  assert.deepEqual(s.locks, []);
});

test('Tippen in der Netz-Ansicht trifft die Mitte einer Verbindung', () => {
  const { s, A, C } = ring();
  const links = getNetwork(s).links;
  const m = linkMid(links.find((l) => l.key === linkKey(A.id, C.id)));
  assert.equal(linkHit(links, m.x + 0.1, m.y, 0.5).key, linkKey(A.id, C.id));
  assert.equal(linkHit(links, 20, 20, 0.5), null);
});

test('Spielstand v20 bekommt eine leere Sperrliste', () => {
  assert.ok(SAVE_VERSION >= 21);
  const old = createState(1);
  delete old.locks;
  old.saveVersion = 20;
  const s = migrate(old);
  assert.deepEqual(s.locks, []);
  assert.equal(s.saveVersion, SAVE_VERSION);
});
