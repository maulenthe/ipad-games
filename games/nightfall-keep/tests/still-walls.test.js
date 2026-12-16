import test from 'node:test';
import assert from 'node:assert/strict';
import { clearStamps } from '../src/drawing.js';
import { drawGate } from '../src/render-walls.js';
import { sheepKey } from '../src/village-animals.js';
import { THEME } from '../src/theme.js';

// NK-191 (60 FPS on the iPad): gates, posterns and sheep are painted once per look and then drawn as one picture.
function withCanvas(fn) {
  const original = globalThis.document;
  let made = 0;
  const any = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = { createElement: () => { made++; return { getContext: any }; } };
  try { return fn(() => made); } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}

function recorder() {
  const calls = [];
  const ctx = { globalAlpha: 1, drawImage(image, x, y, w, h) { calls.push({ x, y, w, h }); } };
  return { ctx, calls };
}

test('NK-191: a gate is one picture by day; wooden gates share it, stone gates keep their own pattern and damage', () => withCanvas((made) => {
  clearStamps();
  const { ctx, calls } = recorder();
  const gate = (x, y, stage, damage = null) => ({ x, y, stage, damage, hit: 0 });
  drawGate(ctx, gate(100, 50, 'wood'), 0, null, 0);
  drawGate(ctx, gate(400, -80, 'wood'), 0, null, 0);
  assert.equal(calls.length, 2, 'one drawImage per gate, nothing else by day');
  assert.equal(made(), 1, 'both wooden gates use the same picture');
  const [bx, by, bw, bh] = THEME.wall.gate.box;
  assert.deepEqual([calls[0].x, calls[0].y, calls[0].w, calls[0].h], [100 + bx, 50 + by, bw, bh], 'the box hangs on the gate foot');
  drawGate(ctx, gate(100, 50, 'wood', 'smoke'), 0, null, 0);
  assert.equal(made(), 2, 'a hurt gate shows its damage');
  drawGate(ctx, gate(100, 50, 'stone'), 0, null, 0);
  drawGate(ctx, gate(100, 50, 'stone'), 0, null, 0);
  drawGate(ctx, gate(300, 50, 'stone'), 0, null, 0);
  assert.equal(made(), 4, 'a stone gate keeps the stone pattern of its place');
}));

test('NK-191: a gate hit by the enemy shakes as a picture; its door glows red live', () => withCanvas(() => {
  clearStamps();
  const calls = [];
  const fills = [];
  const ctx = new Proxy({ globalAlpha: 1, drawImage(i, x) { calls.push(x); }, fill() { fills.push(this.fillStyle); } },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  drawGate(ctx, { x: 100, y: 50, stage: 'wood', damage: null, hit: 0.1 }, 0, null, 0);
  assert.equal(calls.length, 1);
  assert.deepEqual(fills, [THEME.hit.door], 'the red door is drawn over the picture');
}));

test('NK-191: a sheep picture follows facing, lying, leg step and head; standing still uses the middle leg step', () => {
  const A = THEME.life.animals;
  const p = { face: 1, lying: false, moving: false, graze: 0 };
  const base = sheepKey(p, 0, 1);
  assert.equal(sheepKey({ ...p }, 5, 7), base, 'standing still: the same picture at any time');
  assert.notEqual(sheepKey({ ...p, face: -1 }, 0, 1), base, 'facing');
  assert.notEqual(sheepKey({ ...p, lying: true }, 0, 1), base, 'lying');
  assert.notEqual(sheepKey({ ...p, graze: 1 }, 0, 1), base, 'head down to graze');
  const walking = new Set();
  for (let now = 0; now < 2; now += 0.01) walking.add(sheepKey({ ...p, moving: true }, now, 1));
  assert.equal(walking.size, A.legs, 'walking runs through all leg steps');
  assert.ok(walking.has(base), 'the middle step is the standing pose');
  const all = new Set();
  for (const face of [-1, 1]) for (const lying of [false, true]) for (let g = 0; g <= 1; g += 0.05) for (let now = 0; now < 1; now += 0.02) {
    all.add(sheepKey({ face, lying, moving: !lying, graze: g }, now, 3));
  }
  assert.ok(all.size <= 2 * 2 * A.legs * A.heads, 'a small, fixed number of sheep pictures');
});
