// SL-050 Lieferwege-Rest (QA 03.12.): „Die Sperre ändert nichts, was ich sehe.“ A tap on a link chip says what the
// lock changes: load of the relieved depot before → after, the detour, and a depot that would run full.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { getNetwork, linkKey } from '../src/sim/network.js';
import { send, routeTraffic } from '../src/sim/logistics.js';
import { lockEffect, linkLockText } from '../src/sim/lockplan.js';

/** Same ring as delivery-routes.test.js: HQ – A – C, A – B – D – C; a sawmill only B reaches, a shop only C reaches. */
function ring() {
  const s = createState(1);
  s.mapId = undefined;
  const hq = s.buildings[0];
  hq.col = 0; hq.row = 0;
  const add = (type, col, row) => { const b = makeBuilding(s, type, col, row); s.buildings.push(b); return b; };
  const A = add('depot', 4, 1);
  const B = add('depot', 4, 4);
  const C = add('depot', 7, 1);
  const D = add('depot', 7, 4);
  const far = add('sawmill', 3, 6);
  const shop = add('boltshop', 9, 0);
  far.output.wood = 20;
  s.netRev += 1;
  return { s, hq, A, B, C, D, far, shop };
}

test('Sperre A–C: der Verkehr B → C weicht über D aus, A wird frei', () => {
  const { s, A, B, C, D, far, shop } = ring();
  for (let i = 0; i < 6; i++) { s.time += 0.5; for (const d of [A, B, C, D]) d.tokens = 4; assert.equal(send(s, far, shop, 'wood'), 1); }
  const traffic = routeTraffic(s);
  assert.equal(traffic.length, 1);
  assert.deepEqual(traffic[0].ids, [B.id, A.id, C.id]);
  A.load = 0.9;
  const e = lockEffect(s, A.id, C.id, true);
  assert.ok(e.moved > 0);
  assert.equal(e.longer, 0, 'B–D–C ist genauso lang');
  assert.equal(e.relief.id, A.id);
  assert.ok(e.relief.after < 0.9 && e.relief.after >= 0);
  assert.equal(e.strain.id, D.id);
  const text = linkLockText(e, true);
  assert.match(text, /^Verbindung gesperrt · entlastet Depot 90 % → \d+ %/);
  // The prediction is the way the next carrier really takes.
  applyAction(s, { type: 'lockLink', a: A.id, b: C.id, locked: true });
  assert.deepEqual(getNetwork(s).route(B.id, C.id), [B.id, D.id, C.id]);
});

test('Umweg wird genannt, wenn der neue Weg länger ist', () => {
  const { s, hq, A, C, shop } = ring();
  const saw = makeBuilding(s, 'sawmill', 2, 1); // the HQ is its depot
  s.buildings.push(saw); saw.output.wood = 5; s.netRev += 1;
  s.time = 1; send(s, saw, shop, 'wood');
  assert.deepEqual(routeTraffic(s)[0].ids, [hq.id, A.id, C.id]);
  const e = lockEffect(s, A.id, C.id, true);
  assert.equal(e.longer, 2);
  assert.match(linkLockText(e, true), /Umweg \+2 Depots/);
});

test('QA 04.12. (Bergpass W10): eine Sperre ohne entlastetes Depot nennt zuerst das Urteil', () => {
  const strain = { id: 9, name: 'Depot', before: 0.35, after: 0.43, change: 0.08 };
  const text = linkLockText({ moved: 1, longer: 1, relief: null, strain }, true);
  assert.equal(text, 'Verbindung gesperrt · lohnt nicht: kein Depot wird frei · Umweg +1 Depot · Depot 35 % → 43 %');
  // Freeing a link keeps the plain before → after.
  const relief = { id: 3, name: 'HQ', before: 1, after: 0.7, change: -0.3 };
  assert.equal(linkLockText({ moved: 1, longer: 0, relief, strain: null }, false), 'Verbindung frei · HQ 100 % → 70 %');
});

test('Ohne Verkehr über die Verbindung sagt der Hinweis, dass die Sperre nichts ändert', () => {
  const { s, A, C, B, D } = ring();
  const e = lockEffect(s, B.id, D.id, true);
  assert.equal(e.moved, 0);
  assert.match(linkLockText(e, true), /ändert gerade nichts/);
  assert.equal(linkLockText(lockEffect(s, A.id, C.id, false), false), 'Verbindung frei');
});

test('Alter Verkehr verblasst (Fenster CONFIG.logistics.trafficWindow)', () => {
  const { s, far, shop } = ring();
  s.time = 1; send(s, far, shop, 'wood');
  assert.equal(routeTraffic(s).length, 1);
  s.time += 120;
  assert.equal(routeTraffic(s).length, 0);
});
