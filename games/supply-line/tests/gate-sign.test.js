// QA 2026-12-01 (Eisenkessel): both gates lay at the left edge, half under the HUD and the „Neu“ card.
// A sign at the screen edge names every gate that is off screen and points to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { gateSigns, gateName, edgePoint } from '../src/gatesign.js';
import { getMap, gatesOf } from '../src/sim/map.js';

const box = { l: 62, r: 1118, t: 84, b: 644 }; // 1180 × 820 with CONFIG.alarm.inset

test('Eisenkessel names its gates Nordtor and Südtor, other maps say Tor', () => {
  const gates = gatesOf(getMap('eisenkessel'));
  assert.equal(gates.length, 2);
  assert.equal(gateName(CONFIG.maps.eisenkessel, 0), 'Nordtor');
  assert.equal(gateName(CONFIG.maps.eisenkessel, 1), 'Südtor');
  assert.equal(gateName(CONFIG.maps.kohlental, 0), 'Tor');
  assert.ok(gates[0].y < gates[1].y, 'route 0 leaves in the north');
});

test('a gate on screen gets no sign, a gate off screen gets one on the box edge that points to it', () => {
  const on = gateSigns([{ route: 0, name: 'Tor', s: { x: 500, y: 300 } }], box);
  assert.equal(on.length, 0);
  const [s] = gateSigns([{ route: 0, name: 'Nordtor', s: { x: 20, y: 60 } }], box);
  assert.equal(s.name, 'Nordtor');
  assert.ok(s.x >= box.l + CONFIG.gateSign.inset && s.y >= box.t && s.y <= box.b, `sign inside the box: ${s.x}, ${s.y}`);
  assert.ok(Math.cos(s.angle) < 0, 'the arrow points left to the gate');
  const e = edgePoint({ x: 2000, y: 364 }, box);
  assert.deepEqual(e, { x: box.r, y: 364 });
});

test('a sign moves off an open card and two signs never overlap', () => {
  const card = { left: 12, top: 420, right: 352, bottom: 700 };
  const signs = gateSigns([
    { route: 0, name: 'Nordtor', s: { x: 10, y: 40 } },
    { route: 1, name: 'Südtor', s: { x: 10, y: 600 } },
  ], box, [card]);
  assert.equal(signs.length, 2);
  const [n, sd] = signs;
  const G = CONFIG.gateSign;
  assert.ok(sd.y + G.halfH <= card.top, `south sign above the card: ${sd.y}`);
  assert.ok(Math.abs(n.y - sd.y) >= 2 * G.halfH || Math.abs(n.x - sd.x) >= 2 * G.halfW, 'no overlap');
  assert.ok(Math.sin(sd.angle) > 0, 'the south arrow points down to its gate');
});

test('a sign under the open building panel is left out', () => {
  const panel = { left: 830, top: 70, right: 1170, bottom: 660, drop: true };
  const gates = [{ route: 0, name: 'Tor', s: { x: 1300, y: 500 } }, { route: 1, name: 'Südtor', s: { x: 10, y: 600 } }];
  const signs = gateSigns(gates, box, [panel]);
  assert.deepEqual(signs.map((s) => s.name), ['Südtor']);
});
