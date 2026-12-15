// NK-173: the wooden palisade as logs – layout is pure render geometry, tested here; colours by day, night and winter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { palisadeLogs, logRuns, hiddenAt } from '../src/render-walls.js';

const W = THEME.wall;

test('palisade: a wall across the screen stands in one row of logs, a gate leaves the road free', () => {
  const a = { x: 0, y: 0 }; const b = { x: 200, y: 0 };
  const logs = palisadeLogs(a, b);
  assert.equal(logs.length, Math.round(200 / W.gap) + 1, 'one log every gap');
  const gate = { x: 100, y: 0 };
  const open = palisadeLogs(a, b, [gate]);
  assert.ok(open.length < logs.length, 'fewer logs with a gate');
  assert.ok(open.every(g => Math.hypot(g.x - gate.x, g.y - gate.y) >= W.gate.wood.half), 'no log stands in the gate');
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

test('palisade (QA 15.12.): no log spears a building drawn before it; the rest of the wall stands', () => {
  const H = W.hide;
  // The Graupass smoke stand: an archer tower 70 px north of a single palisade that runs away from the viewer.
  const a = { x: 190, y: -W.single }; const b = { x: 190, y: W.single };
  const tower = { x: 190, y: -70 };
  const all = palisadeLogs(a, b);
  const logs = palisadeLogs(a, b, [], [tower]);
  assert.ok(logs.length < all.length && logs.length > all.length / 2, 'only the far end gives way');
  assert.ok(logs.every(g => g.y >= tower.y + H.foot + H.clear), 'the tips end at the foot of the tower');
  // A wall across the screen in front of a house only gives way behind the house's foot (the house covers those logs).
  const house = { x: 100, y: -10 };
  const flat = palisadeLogs({ x: 0, y: 0 }, { x: 200, y: 0 }, [], [house]);
  const gone = palisadeLogs({ x: 0, y: 0 }, { x: 200, y: 0 }).length - flat.length;
  assert.ok(gone > 0 && gone <= Math.ceil(2 * H.half / W.gap) + 1, 'a short gap behind the house');
  assert.ok(flat.every(g => Math.abs(g.x - house.x) >= H.half || g.y >= house.y + H.foot), 'no log behind the house foot');
  assert.ok(palisadeLogs({ x: 0, y: 0 }, { x: 200, y: 0 }, [], [{ x: 100, y: -200 }]).length === palisadeLogs({ x: 0, y: 0 }, { x: 200, y: 0 }).length,
    'a building far behind leaves the wall whole');
});

test('palisade (QA 15.12.): rope and walk run only where logs stand; a guard behind a building is covered', () => {
  const a = { x: 0, y: 0 }; const b = { x: 200, y: 0 };
  assert.deepEqual(logRuns(palisadeLogs(a, b), 200), [[0, 200]], 'a whole wall is one stretch');
  const house = { x: 100, y: -10 };
  const runs = logRuns(palisadeLogs(a, b, [], [house]), 200);
  assert.equal(runs.length, 2, 'the house splits the wall in two stretches');
  assert.ok(runs[0][0] === 0 && runs[1][1] === 200, 'the ends stay');
  assert.ok(runs[0][1] < house.x - W.hide.half + W.gap && runs[1][0] > house.x + W.hide.half - W.gap, 'the gap sits behind the house');
  assert.equal(logRuns(palisadeLogs(a, b, [{ x: 100, y: 0 }]), 200).length, 2, 'a gate parts the rope too');
  assert.ok(hiddenAt([house], 100, 0), 'a guard just behind the house foot is covered');
  assert.ok(!hiddenAt([house], 100, 30) && !hiddenAt([house], 160, 0) && !hiddenAt(undefined, 100, 0), 'in front, beside, or no building: seen');
});
