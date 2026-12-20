// Smooth motion between sim steps (Gesellschafter 20.12.): interpolation, soft step aside, steps tied to the distance walked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { rememberPositions, shownEnemies, stepPose, troopBetween } from '../src/motion.js';
import { DT } from './helpers.js';

const M = THEME.motion;

test('the picture shows every enemy between its last two sim positions and never changes the state', () => {
  const s = createState(1, 'normal', 'graupass');
  applyAction(s, { type: 'startNight' });
  for (let i = 0; i < 400 && s.enemies.length < 3; i++) step(s, DT);
  assert.ok(s.enemies.length >= 3);
  const before = s.enemies.map(e => [e.x, e.y]);
  rememberPositions(s);
  step(s, DT);
  const frozen = JSON.stringify(s);
  const e = s.enemies[0];
  const moved = Math.hypot(e.x - before[0][0], e.y - before[0][1]);
  assert.ok(Math.abs(moved - CONFIG.enemies[e.type].speed * DT) < 0.01, 'one step = speed × dt');
  // Three pictures per sim step: the figure moves the same distance in each (no standing, no jump).
  let last = before[0];
  for (const alpha of [1 / 3, 2 / 3, 1]) {
    const view = shownEnemies(s, alpha, 0).find(v => v.id === e.id);
    const d = Math.hypot(view.x - last[0], view.y - last[1]);
    assert.ok(Math.abs(d - moved / 3) < 0.02, `a third of the step per picture, got ${d.toFixed(3)} of ${moved.toFixed(3)}`);
    last = [view.x, view.y];
    assert.equal(view.hp, e.hp, 'everything else is read from the enemy itself');
    assert.equal(view.type, e.type);
  }
  assert.equal(JSON.stringify(s), frozen, 'the state is untouched');
  // The same array and the same views every frame: nothing new per picture.
  const a = shownEnemies(s, 1, 0); const first = a[0];
  assert.equal(shownEnemies(s, 1, 0), a);
  assert.equal(a[0], first);
});

test('a jump (the way around a wall ends, a loaded game) is shown at once and not as a slide across the map', () => {
  const s = createState(1, 'normal', 'graupass');
  applyAction(s, { type: 'startNight' });
  for (let i = 0; i < 400 && !s.enemies.length; i++) step(s, DT);
  const e = s.enemies[0];
  rememberPositions(s);
  e.x += M.snap + 40;
  const view = shownEnemies(s, 0.5, 0).find(v => v.id === e.id);
  assert.equal(view.x, e.x);
});

test('figures on the same spot step apart softly; flyers pass over everyone', () => {
  const s = createState(1, 'normal', 'graupass');
  const make = (id, type, x) => ({ id, type, pathId: 0, d: 0, off: 0, x, y: 500, ux: 1, uy: 0, hp: 10, maxHp: 10, cd: 0, target: null, hit: 0 });
  s.enemies = [make(9001, 'raider', 300), make(9002, 'raider', 300), make(9003, 'bat', 300)];
  rememberPositions(s);
  let views = shownEnemies(s, 1, 1 / 60);
  const gap = () => Math.hypot(views[0].x - views[1].x, views[0].y - views[1].y);
  const first = gap();
  assert.ok(first > 0 && first < 3, 'soft: only a small move in the first picture, got ' + first.toFixed(2));
  for (let i = 0; i < 120; i++) views = shownEnemies(s, 1, 1 / 60);
  assert.ok(Math.abs(gap() - M.gap) < 0.5, 'after two seconds they stand a body apart: ' + gap().toFixed(1));
  assert.equal(views[2].x, 300, 'the bat stays on its line');
  assert.deepEqual(s.enemies.map(e => e.x), [300, 300, 300], 'only the picture moves, the sim positions stay');
});

test('the step follows the distance walked: one footfall per stride, no step while standing', () => {
  const body = CONFIG.map.slotRadius;
  const stride = body * M.stride;
  const pose = { lift: 0, tilt: 0 };
  assert.equal(stepPose(0, body, pose).lift, 0);
  assert.ok(Math.abs(stepPose(stride / 2, body, pose).lift - body * M.lift) < 1e-9, 'highest in the middle of a stride');
  assert.ok(stepPose(stride, body, pose).lift < 1e-9, 'foot down after one stride');
  // Walking shows steps, standing shows none: `walk` grows only with the distance on screen.
  const s = createState(1, 'normal', 'graupass');
  applyAction(s, { type: 'startNight' });
  for (let i = 0; i < 400 && !s.enemies.length; i++) step(s, DT);
  const id = s.enemies[0].id;
  const walkOf = () => shownEnemies(s, 1, 1 / 60).find(v => v.id === id).walk;
  const w0 = walkOf();
  rememberPositions(s); step(s, DT);
  const w1 = walkOf();
  assert.ok(Math.abs(w1 - w0 - CONFIG.enemies[s.enemies[0].type].speed * DT) < 0.05);
  assert.equal(walkOf(), w1, 'no sim step, no step on screen');
});

test('troops are shown between their sim steps too', () => {
  const s = createState(1, 'normal', 'graupass');
  s.troops = [{ id: 77, x: 10, y: 20 }];
  rememberPositions(s);
  s.troops[0].x = 16;
  const out = { x: 0, y: 0 };
  assert.deepEqual(troopBetween(s.troops[0], 0.5, out), { x: 13, y: 20 });
  assert.deepEqual(troopBetween({ id: 78, x: 5, y: 5 }, 0.5, out), { x: 5, y: 5 }, 'unknown troop: its own place');
});
