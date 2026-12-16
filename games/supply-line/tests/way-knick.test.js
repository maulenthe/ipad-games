// ART AI „Ein Weg fährt Linie“ (Art 16.12.): a way is drawn straight, or as a 45° piece at the node end and a straight
// piece into the other building, with a round bend. Only the picture: the sim keeps the straight line.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { wayPath, wayLine, pathLengths, pathAt, HARD } from '../src/waypath.js';
import { CONFIG } from '../src/config.js';

const K = CONFIG.ways.knick;
const ang = (dx, dy) => (Math.round((Math.atan2(dy, dx) * 180) / Math.PI) + 360) % 360;

test('straight, vertical and 45° ways stay one straight line', () => {
  assert.deepEqual(wayPath(1, 1, 6, 1, true), [1, 1, 6, 1]);
  assert.deepEqual(wayPath(1, 1, 1, 7, false), [1, 1, 1, 7]);
  assert.deepEqual(wayPath(1, 1, 4, 4, true), [1, 1, 4, 4]);
});

test('a skew way: 45° at the node, then straight into the building – in one of 8 directions at both ends', () => {
  const p = wayPath(10, 10, 16, 12, true); // node at a: 2 tiles diagonal, then 4 tiles east
  const n = p.length;
  assert.deepEqual([p[0], p[1], p[n - 2], p[n - 1]], [10, 10, 16, 12], 'starts and ends at the centres');
  assert.equal(ang(p[2] - p[0], p[3] - p[1]), 45, 'leaves the node at 45°');
  assert.equal(ang(p[n - 2] - p[n - 4], p[n - 1] - p[n - 3]), 0, 'enters the building straight');
  for (let i = 2; i < n; i += 2) assert.ok(Math.abs(p[i + 1] - 12) < 1e-9 || p[i + 1] < 12 + 1e-9, 'no overshoot');
  // node at b: straight first, 45° at the node end
  const q = wayPath(16, 12, 10, 10, false);
  assert.equal(ang(q[2] - q[0], q[3] - q[1]), 180, 'straight out of the building');
  assert.equal(ang(q.at(-2) - q.at(-4), q.at(-1) - q.at(-3)), 225, 'into the node at 45°');
});

test('the bend is round and short: tangent ≤ share of the shorter piece, the line ≤ 8.3 % longer than straight', () => {
  const p = wayPath(0, 0, 9, 3, true);
  const L = pathLengths(p);
  const len = L.at(-1), straight = Math.hypot(9, 3);
  assert.ok(len > straight && len <= straight * 1.083, `${len} vs ${straight}`);
  assert.equal(p.length / 2, K.arcSteps + 3, 'one bend with arcSteps pieces');
  const tl = Math.hypot(p[2] - 3, p[3] - 3); // knee at (3, 3)
  assert.ok(Math.abs(tl - K.r * Math.tan(Math.PI / 8)) < 1e-9, 'radius 0.5 on a path');
  const rail = wayPath(0, 0, 9, 3, true, () => false, 2);
  assert.ok(Math.abs(Math.hypot(rail[2] - 3, rail[3] - 3) - K.rail * Math.tan(Math.PI / 8)) < 1e-9, 'radius 0.8 on rails');
  const short = wayPath(0, 0, 1.5, 0.5, true, () => false, 2); // pieces 0.71 and 1: the rail bend gets smaller
  assert.ok(Math.hypot(short[2] - 0.5, short[3] - 0.5) <= K.share * Math.hypot(0.5, 0.5) + 1e-9);
  // no sharp corner: neighbouring pieces turn by at most 45° / arcSteps
  for (let i = 2; i < p.length - 2; i += 2) {
    const a1 = Math.atan2(p[i + 1] - p[i - 1], p[i] - p[i - 2]), a2 = Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]);
    assert.ok(Math.abs(a2 - a1) <= Math.PI / 4 / K.arcSteps + 1e-6, `turn at point ${i / 2}`);
  }
});

test('a foreign building on the knee: the other order, and straight when both cross one', () => {
  // node at a (0.5, 0.5) → b (6.5, 2.5): first form knee at (2.5, 2.5)
  const onFirstKnee = (c, r) => c === 2 && r === 2;
  const p = wayPath(0.5, 0.5, 6.5, 2.5, true, onFirstKnee);
  assert.equal(ang(p[2] - p[0], p[3] - p[1]), 0, 'straight at the node, 45° at the building');
  assert.equal(ang(p.at(-2) - p.at(-4), p.at(-1) - p.at(-3)), 45);
  const both = (c, r) => (c === 2 && r === 2) || (c === 4 && r === 0);
  assert.deepEqual(wayPath(0.5, 0.5, 6.5, 2.5, true, both), [0.5, 0.5, 6.5, 2.5], 'straight as before');
});

// QA 16.12. (Kohlental W9): in a dense core both knee forms touched a building, so all 5 skew ways at the HQ stayed
// straight – but the straight line crossed as many buildings. Now the knee with the fewest foreign tiles wins.
test('a dense core: the knee with the fewest foreign tiles, straight only when it crosses fewer; never over water', () => {
  // a (0.5, 0.5) → b (6.5, 2.5). Straight crosses (2, 1); knee 1 at (2.5, 2.5) crosses (2, 2); knee 2 at (4.5, 0.5) crosses (4, 0).
  const core = (c, r) => (c === 2 && r === 1) || (c === 2 && r === 2) || (c === 4 && r === 0);
  const p = wayPath(0.5, 0.5, 6.5, 2.5, true, core);
  assert.equal(ang(p[2] - p[0], p[3] - p[1]), 45, 'a tie with the straight line bends – the node order first');
  const twoOnFirst = (c, r) => (c === 2 && r === 1) || (c === 1 && r === 1) || (c === 2 && r === 2) || (c === 4 && r === 0);
  const q = wayPath(0.5, 0.5, 6.5, 2.5, true, twoOnFirst);
  assert.equal(ang(q[2] - q[0], q[3] - q[1]), 0, 'the other order when it crosses fewer');
  const wetKnees = (c, r) => ((c === 2 && r === 2) || (c === 4 && r === 0) ? HARD : c === 2 && r === 1);
  assert.deepEqual(wayPath(0.5, 0.5, 6.5, 2.5, true, wetKnees), [0.5, 0.5, 6.5, 2.5], 'no bend over water');
});

test('pathAt: point and direction by length along the line (share t of the straight = share t of the line)', () => {
  const p = wayPath(0, 0, 9, 3, true);
  const L = pathLengths(p);
  const o = {};
  assert.deepEqual([pathAt(p, L, 0, o).x, o.y], [0, 0]);
  pathAt(p, L, L.at(-1), o);
  assert.ok(Math.abs(o.x - 9) < 1e-6 && Math.abs(o.y - 3) < 1e-6);
  assert.ok(Math.abs(o.ux - 1) < 1e-6 && Math.abs(o.uy) < 1e-6, 'east at the end');
  pathAt(p, L, 1, o);
  assert.ok(Math.abs(o.ux - Math.SQRT1_2) < 1e-6 && Math.abs(o.uy - Math.SQRT1_2) < 1e-6, '45° at the start');
  pathAt(p, L, L.at(-1) / 2, o);
  assert.ok(o.x > 3 && o.x < 9 && Math.abs(o.y - 3) < 1e-6, 'the middle lies on the straight piece');
});

// Lead 16.12. (v0.361.0): a bent depot link moved the Polarnacht saboteurs from the depot chain to the Vorposten link
// (bot BRIDGE_P: won with 7 ♥ → lost in W22). The sim cuts the straight line, so the picture keeps it straight.
test('a depot link (depot or HQ at both ends) stays straight – the line saboteurs and jammers act on', () => {
  assert.deepEqual(wayLine(10, 10, 16, 12, true, true), [10, 10, 16, 12]);
  assert.deepEqual(wayLine(10, 10, 16, 12, false, true), wayPath(10, 10, 16, 12, true), 'a workshop way bends at the node');
});

test('wayview: depot links straight, water blocks a bend like a foreign building', () => {
  const src = readFileSync(new URL('../src/wayview.js', import.meta.url), 'utf8');
  assert.match(src, /const link = !!\(def\(a\.type\)\.depot && def\(b\.type\)\.depot\);\n\s+const pts = wayLine\(ax, ay, bx, by, link,/);
  assert.match(src, /\(wet && map\.wetAt\(c, r\)\)/);
  // the bend takes the other form when the knee of the first lies in water
  const pond = (c, r) => c === 2 && r === 2;
  assert.equal(wayPath(0.5, 0.5, 6.5, 2.5, true, pond)[3], 0.5, 'straight east first, 45° at the far end');
});
