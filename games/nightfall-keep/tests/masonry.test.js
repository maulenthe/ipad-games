// NK-171: stone walls and gates are drawn as masonry seen from above (render-only geometry, tested here).
import test from 'node:test';
import assert from 'node:assert/strict';
import { wallFootprint, visibleFaces, courseJoints, portcullisDrop, stoneStrips } from '../src/render-walls.js';
import { THEME } from '../src/theme.js';

test('a wall running east–west shows its south face; one running north–south shows only its south end', () => {
  const ew = visibleFaces(wallFootprint({ x: 0, y: 0 }, { x: 100, y: 0 }, 16));
  assert.equal(ew.length, 1);
  assert.equal(Math.round(ew[0].len), 100, 'the long face');
  assert.ok(Math.min(ew[0].a.y, ew[0].b.y) > 0, 'the face on the side of the viewer (down the screen)');
  const ns = visibleFaces(wallFootprint({ x: 0, y: 0 }, { x: 0, y: 100 }, 16));
  assert.equal(ns.length, 1);
  assert.equal(Math.round(ns[0].len), 16, 'only the end cap faces the viewer');
});

test('the footprint is the wall width around the line, in either direction of drawing', () => {
  for (const [a, b] of [[{ x: 0, y: 0 }, { x: 60, y: 80 }], [{ x: 60, y: 80 }, { x: 0, y: 0 }]]) {
    const pts = wallFootprint(a, b, 20);
    assert.equal(Math.round(Math.hypot(pts[0].x - pts[3].x, pts[0].y - pts[3].y)), 20);
    assert.equal(Math.round(Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)), 100);
    assert.equal(visibleFaces(pts).length, 2, 'a diagonal wall shows its long face and one end');
  }
});

test('a face turned away from the light (upper left) is darker than one turned to it', () => {
  const down = (dx) => visibleFaces(wallFootprint({ x: 0, y: 0 }, { x: 100, y: dx }, 10)).find(f => f.len > 50);
  const toLight = down(40); const away = down(-40); // the long face looks down-left (to the light) or down-right
  assert.ok(toLight.shade < 0.5 && away.shade > 0.5, `${toLight.shade} < ${away.shade}`);
});

test('joints never run through two courses and stay inside the face', () => {
  const M = THEME.masonry;
  for (const seed of [1, 7, 42]) {
    const { rows, joints } = courseJoints(200, 14, seed);
    assert.equal(rows, Math.round(14 / M.course));
    for (const [d] of joints) assert.ok(d > 2 && d < 198);
    const row = (k) => joints.filter(j => Math.abs(j[1] - k * 14 / rows) < 1e-9).map(j => j[0]);
    for (let k = 1; k < rows; k++) {
      for (const d of row(k)) for (const e of row(k - 1)) assert.ok(Math.abs(d - e) >= 1.5, `course ${k}: ${d} vs ${e}`);
    }
    assert.ok(row(0).length >= 15, 'a block about every 10 px');
  }
});

test('the portcullis hangs partly raised by day and is down at night', () => {
  assert.equal(portcullisDrop(0), THEME.masonry.gate.raised);
  assert.equal(portcullisDrop(1), 1);
  assert.ok(portcullisDrop(0.5) > portcullisDrop(0) && portcullisDrop(0.5) < 1);
});

test('NK-180: a stone wall stands among the buildings in strips, each at the lowest point of the wall in it', () => {
  for (const [a, b] of [[{ x: 0, y: 0 }, { x: 280, y: 70 }], [{ x: 280, y: 70 }, { x: 0, y: 0 }]]) {
    const strips = stoneStrips({ start: a, end: b });
    assert.equal(strips.length, Math.round(280 / THEME.masonry.strip));
    assert.equal(strips[0].x0, -Infinity, 'the first strip is open to the left (corner tower, pad)');
    assert.equal(strips.at(-1).x1, Infinity, 'the last strip is open to the right');
    for (let i = 1; i < strips.length; i++) {
      assert.equal(strips[i].x0, strips[i - 1].x1, 'strips touch, no gap and no overlap');
      assert.ok(strips[i].key > strips[i - 1].key, 'the wall runs down the screen to the right');
    }
    assert.equal(strips.at(-1).key, 70, 'the front strip counts at the front end');
    // A house at y 30 in the middle: the strips to its left lie behind it, the strips to its right in front of it.
    assert.ok(strips.some(s => s.key < 30) && strips.some(s => s.key > 30));
  }
});

test('NK-180: a steep stone wall is cut across: each strip shows the top of the wall above its feet', () => {
  for (const [a, b] of [[{ x: 0, y: 0 }, { x: 20, y: 224 }], [{ x: 20, y: 224 }, { x: 0, y: 0 }]]) {
    const strips = stoneStrips({ start: a, end: b }, 14);
    assert.equal(strips.length, 4);
    assert.equal(strips[0].y0, -Infinity); assert.equal(strips.at(-1).y1, Infinity);
    for (let i = 0; i < strips.length; i++) {
      assert.ok(strips[i].x0 === -Infinity && strips[i].x1 === Infinity);
      if (i) assert.equal(strips[i].y0, strips[i - 1].y1, 'strips touch');
      if (i < strips.length - 1) assert.equal(strips[i].y1, strips[i].key - 14, 'the cut lies one wall height above the feet');
    }
    assert.equal(strips.at(-1).key, 224);
  }
});

test('NK-180: a short stone wall is one strip at its front end', () => {
  const one = stoneStrips({ start: { x: 0, y: 10 }, end: { x: 30, y: 0 } });
  assert.equal(one.length, 1);
  assert.equal(one[0].key, 10);
  assert.ok(one[0].x0 === -Infinity && one[0].x1 === Infinity && one[0].y0 === -Infinity && one[0].y1 === Infinity);
});
