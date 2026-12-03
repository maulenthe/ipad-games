// QA 2026-12-01 (Eisenkessel): both gates lay at the left edge, half under the HUD and the „Neu“ card.
// A sign at the screen edge names every gate that is off screen and points to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

// QA 2026-12-01 (Rostfluss): the sign stood mid-map although the gate was visible between build bar and wave button.
test('a gate on screen and under no HUD element gets no sign; under the build bar it gets one', () => {
  const view = { l: 0, r: 1180, t: 0, b: 820 };
  const hud = [{ left: 335, top: 708, right: 845, bottom: 808 }, { left: 968, top: 726, right: 1166, bottom: 808 }];
  const seen = { route: 0, name: 'Tor', s: { x: 905, y: 760 } };
  assert.equal(gateSigns([seen], box, [], view, hud).length, 0, 'between build bar and wave button: seen');
  const under = { route: 0, name: 'Tor', s: { x: 600, y: 760 } };
  assert.equal(gateSigns([under], box, [], view, hud).length, 1, 'under the build bar: sign');
  const off = { route: 0, name: 'Tor', s: { x: 600, y: 900 } };
  assert.equal(gateSigns([off], box, [], view, hud).length, 1, 'below the screen: sign');
});

test('a sign on the bottom edge slides along the edge past a card, not up into the map; tap target ≥ 44 px', () => {
  const G = CONFIG.gateSign;
  assert.ok(2 * G.halfH >= 44, 'sign height ≥ 44 px');
  const card = { left: 960, top: 640, right: 1170, bottom: 720 }; // wave preview
  const [s] = gateSigns([{ route: 0, name: 'Tor', s: { x: 1000, y: 1200 } }], box, [card]);
  assert.equal(s.y, box.b, 'stays on the bottom edge');
  assert.ok(s.x + G.halfW <= card.left, `left of the card: ${s.x}`);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.gate-sign \{[^}]*height: 44px/);
});

test('the build hint and the ✓ button count as cards: a sign on the bottom edge slides past the hint (QA Rostfluss 2026-12-01)', () => {
  const src = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const list = src.match(/function cardRects\(\) \{[\s\S]*?return \[([^\]]*)\]/)[1];
  assert.match(list, /toolInfo/);
  assert.match(list, /confirmBtn/);
  // Measured at 1180 × 820, Rostfluss, depot chosen: hint 373..807 × 582..658, gate off screen below the hint.
  const hint = { left: 373, top: 582, right: 807, bottom: 658 };
  const [s] = gateSigns([{ route: 0, name: 'Tor', s: { x: 700, y: 900 } }], box, [hint]);
  const G = CONFIG.gateSign;
  assert.ok(s.x - G.halfW >= hint.right || s.x + G.halfW <= hint.left, 'sign beside the hint, not on it');
  assert.equal(s.y, box.b, 'stays on the bottom edge');
});

// QA 2026-12-03 (Eisenkessel W5): the chip „Welle 4 geschafft ›“ lay on the sign „♥ Nordtor“. The report, its chip and
// the warning count as cards; a sign that moves off one card onto the next moves again.
test('the report chip and the warning count as cards; a sign never ends on any card', () => {
  const src = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  const list = src.match(/function cardRects\(\) \{[\s\S]*?return \[([^\]]*)\]/)[1];
  for (const n of ['reportChip', 'report', 'alert']) assert.match(list, new RegExp(`\\b${n}\\b`), n);
  const G = CONFIG.gateSign;
  // Gate north-west off screen: its sign sits on the left edge near the top, where the chip is.
  const chip = { left: 14, top: 210, right: 330, bottom: 256 };
  const alertBox = { left: 14, top: 160, right: 400, bottom: 208 };
  const [s] = gateSigns([{ route: 0, name: 'Nordtor', s: { x: -200, y: 170 } }], box, [alertBox, chip]);
  const over = (a) => !(s.x + s.halfW < a.left || s.x - s.halfW > a.right || s.y + G.halfH < a.top || s.y - G.halfH > a.bottom);
  assert.ok(!over(chip), `sign off the chip: ${s.x}, ${s.y}`);
  assert.ok(!over(alertBox), `sign off the warning: ${s.x}, ${s.y}`);
  assert.ok(s.y >= box.t && s.y <= box.b, 'inside the box');
});

test('a sign pushed below a card keeps going down, never back up onto it', () => {
  const G = CONFIG.gateSign;
  const top = { left: 0, top: 80, right: 300, bottom: 150 }; // no room above it
  const next = { left: 0, top: 152, right: 300, bottom: 200 };
  const [s] = gateSigns([{ route: 0, name: 'Tor', s: { x: -50, y: 120 } }], box, [top, next]);
  for (const a of [top, next]) assert.ok(s.y - G.halfH > a.bottom || s.y + G.halfH < a.top, `off ${a.top}: ${s.y}`);
});
