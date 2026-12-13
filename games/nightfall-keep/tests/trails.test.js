// QA 12.12.: enemies press the grass down where they walk; the trail shows for two mornings, then grows back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { migrate } from '../src/sim/migrate.js';
import { treadGrass, fadeTrails, trailStrength } from '../src/sim/trails.js';
import { runNight, place } from './helpers.js';

const C = CONFIG.trails.cell;
const keyAt = (x, y) => Math.floor(x / C) + ',' + Math.floor(y / C);

test('a walking enemy marks its cell once; a second walker deepens it; fliers leave no trail', () => {
  const state = createState(1, 'normal', 'graupass');
  const walker = (id, type = 'raider') => ({ id, type, x: 105, y: 7, ux: 1, uy: 0 });
  state.enemies = [walker(1)];
  treadGrass(state);
  treadGrass(state); // still in the same cell: no second step
  assert.deepEqual(state.trails[keyAt(105, 7)], [1, state.night, 0]);
  state.enemies = [walker(2), walker(3, 'bat')];
  treadGrass(state);
  assert.equal(state.trails[keyAt(105, 7)][0], 2);
  assert.equal(Object.keys(state.trails).length, 1, 'the bat flies over the grass');
});

test('enemies that walk around a short wall leave a trail through the grass beside it', () => {
  const state = createState(1, 'normal', 'graupass');
  state.gold = 9999;
  assert.ok(applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -60 }, end: { x: 200, y: 60 } }).ok);
  place(state, 'archer', { x: 120, y: 60 });
  place(state, 'archer', { x: 120, y: -60 });
  runNight(state);
  assert.equal(state.phase, 'day');
  const { detour } = state.paths[0].walls[0];
  assert.ok(detour.extra > 0);
  const corner = detour.pts.reduce((a, p) => (Math.abs(p.y) > Math.abs(a.y) ? p : a));
  const mark = state.trails[keyAt(corner.x, corner.y)];
  assert.ok(mark, 'the corner of the way around is trodden');
  assert.ok(trailStrength(mark, state.night) > 0, 'the trail shows this morning');
});

test('a trail fades: full on the first morning, half on the second, gone on the third', () => {
  const mark = [CONFIG.trails.full, 3, 0];
  assert.equal(trailStrength(mark, 3), 0, 'not while the night still runs');
  assert.equal(trailStrength(mark, 4), 1);
  assert.equal(trailStrength(mark, 5), 0.5);
  assert.equal(trailStrength(mark, 6), 0);
  const state = { night: 4, trails: { a: [2, 2, 0], b: [2, 3, 0], c: [2, 4, 0] } };
  fadeTrails(state);
  assert.deepEqual(Object.keys(state.trails), ['b', 'c'], 'marks older than two nights grow back');
});

test('save v27 loads with a fresh meadow', () => {
  const state = createState(1, 'normal', 'graupass');
  const { trails, ...old } = state;
  const loaded = migrate({ ...JSON.parse(JSON.stringify(old)), saveVersion: 27 });
  assert.deepEqual(loaded.trails, {});
});
