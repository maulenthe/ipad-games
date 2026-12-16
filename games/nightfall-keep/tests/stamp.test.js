import test from 'node:test';
import assert from 'node:assert/strict';
import { clearStamps, drawStamp } from '../src/drawing.js';
import { THEME } from '../src/theme.js';

// NK-190 (60 FPS on the iPad): still props, plinths and wall guards are painted once and then drawn as one picture.
function recorder() {
  const calls = [];
  const ctx = { globalAlpha: 1, drawImage(image, x, y, w, h) { calls.push({ image, x, y, w, h, alpha: this.globalAlpha }); } };
  return { ctx, calls };
}

function withCanvas(fn) {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ setTransform() {} }) }) };
  try { return fn(); } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}

test('NK-190: a still picture is painted once per key and day/night, then only stamped', () => withCanvas(() => {
  clearStamps();
  const painted = [];
  const paint = (c, n, arg) => painted.push([n, arg]);
  const { ctx, calls } = recorder();
  for (let i = 0; i < 5; i++) drawStamp(ctx, 'hay', 100 + i, 50, 0, paint, 'a');
  assert.deepEqual(painted, [[0, 'a']], 'by day: painted once');
  assert.equal(calls.length, 5, 'one drawImage per prop');
  const [x0, y0, w, h] = THEME.stamp.box;
  assert.deepEqual([calls[0].x, calls[0].y, calls[0].w, calls[0].h], [100 + x0, 50 + y0, w, h], 'box around the anchor in world px');
  drawStamp(ctx, 'logs', 0, 0, 0, paint, 'b');
  assert.equal(painted.length, 2, 'another key, another picture');
}));

test('NK-190: dusk lays the night picture over the day one; full night draws only the night picture', () => withCanvas(() => {
  clearStamps();
  const paint = () => {};
  const { ctx, calls } = recorder();
  ctx.globalAlpha = 0.8;
  drawStamp(ctx, 'well', 0, 0, 0.25, paint);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].alpha, 0.8);
  assert.ok(Math.abs(calls[1].alpha - 0.2) < 1e-9, 'night picture at alpha × t');
  assert.notEqual(calls[0].image, calls[1].image);
  assert.equal(ctx.globalAlpha, 0.8, 'alpha restored');
  drawStamp(ctx, 'well', 0, 0, 1, paint);
  assert.equal(calls.length, 3);
  assert.equal(calls[2].image, calls[1].image);
}));

test('NK-190: a new map look forgets the pictures (they carry the old colours)', () => withCanvas(() => {
  clearStamps();
  let n = 0;
  const paint = () => n++;
  const { ctx } = recorder();
  drawStamp(ctx, 'stump', 0, 0, 0, paint);
  drawStamp(ctx, 'stump', 0, 0, 0, paint);
  clearStamps();
  drawStamp(ctx, 'stump', 0, 0, 0, paint);
  assert.equal(n, 2);
}));
