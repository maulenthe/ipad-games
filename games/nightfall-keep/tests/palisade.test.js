// NK-173: the wooden palisade as logs – layout is pure render geometry, tested here; colours by day, night and winter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { palisadeLogs, solidRuns } from '../src/render-walls.js';

const W = THEME.wall;

test('palisade: a wall across the screen stands in one row of logs, a gate leaves the road free', () => {
  const a = { x: 0, y: 0 }; const b = { x: 200, y: 0 };
  const logs = palisadeLogs(a, b);
  assert.equal(logs.length, Math.round(200 / W.gap) + 1, 'one log every gap');
  const gate = { x: 100, y: 0 };
  const [left, right] = solidRuns({ start: a, end: b }, [gate], 1);
  assert.deepEqual([left[0], right[1]], [a, b], 'the wall stands on both sides of the gate');
  assert.equal(right[0].x - left[1].x, 2 * W.gate[1].half, 'the way stays free');
  assert.ok(logs.every(g => g.h >= W.height && g.h <= W.height + W.jitter), 'heights vary within the jitter');
});

test('palisade: a wall running away from the viewer stands in two staggered rows, drawn back to front', () => {
  const steep = palisadeLogs({ x: 0, y: 200 }, { x: 0, y: 0 });
  assert.equal(steep.length, Math.round(200 / W.gap) * 2 + 1, 'twice the logs: it has body');
  for (let i = 1; i < steep.length; i++) assert.ok(steep[i].y >= steep[i - 1].y, 'sorted by depth');
  const xs = new Set(steep.map(g => Math.sign(Math.round(g.x))));
  assert.ok(xs.has(1) && xs.has(-1), 'logs on both sides of the line');
  const flat = palisadeLogs({ x: 0, y: 0 }, { x: 200, y: 40 });
  assert.equal(flat.length, Math.round(Math.hypot(200, 40) / W.gap) + 1, 'a gentle slope keeps one row');
});

test('palisade: logs have a cut tip lighter than the bark, a shaded side darker; winter puts snow on the tips', () => {
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
  const P = THEME.landscape;
  for (const k of [0, 1]) {
    assert.ok(lum(P.stakeCut[k]) > lum(P.stake[k]), 'cut wood is lighter than the log');
    assert.ok(lum(P.stakeShade[k]) < lum(P.stake[k]), 'the shaded side is darker');
    assert.ok(lum(P.rope[k]) > lum(P.bridgeDark[k]), 'the rope reads on the dark under-stroke');
  }
  const winter = THEME.looks.winter;
  assert.ok(lum(winter.stakeCut[0]) > 240, 'snow caps on the tips by day');
});
