import { test } from 'node:test';
import assert from 'node:assert/strict';
import { queueView } from '../src/queueview.js';
import { CONFIG } from '../src/config.js';
import { queueDots, waitingLines } from '../src/sim/queue-symbols.js';
import { addWaiting, queueStatus } from '../src/sim/demand.js';
import { createState } from '../src/sim/state.js';
import { act } from './helpers.js';
import { boardingCues } from '../src/sim/boarding-cues.js';

const plane = (mode, load = [{ dest: 'PAR', n: 15 }]) => ({ id: 1, mode, route: 1, from: 'BER', load });

test('one dot is ten travellers: full dots, one open dot for the rest, rows of five (Gesellschafter 20.12.)', () => {
  assert.deepEqual(queueDots(34, 10), { full: 3, part: true });
  assert.deepEqual(queueDots(30, 10), { full: 3, part: false });
  assert.deepEqual(queueDots(4, 10), { full: 0, part: true });
  assert.deepEqual(queueDots(0, 10), { full: 0, part: false });
  const lines = [{ next: 'PAR', colorIndex: 0, n: 74 }, { next: 'LON', colorIndex: 1, n: 22 }];
  const view = queueView(lines, { waiting: 96, full: false }, 200);
  assert.deepEqual(view.blocks, [
    { colorIndex: 0, full: 7, part: true, columns: 5, rows: 2 },
    { colorIndex: 1, full: 2, part: true, columns: 3, rows: 1 },
  ]);
  assert.deepEqual([view.columns, view.rows, view.fill, view.full], [8, 2, 0.48, false]);
  // Every block shows its travellers to the dot: full dots × 10 ≤ n < (dots) × 10.
  for (const [i, block] of view.blocks.entries()) {
    assert.ok(block.full * 10 <= lines[i].n && lines[i].n <= (block.full + (block.part ? 1 : 0)) * 10);
  }
  assert.deepEqual(queueView([], { waiting: 0, full: false }, 0), { blocks: [], columns: 0, rows: 0, fill: 0, full: false });
  assert.equal(queueView([{ next: 'PAR', colorIndex: 0, n: 180 }], { waiting: 180, full: true }, 100).fill, 1);
});

test('the map stays bounded: more routes than blocks share the last block, a block ends after its last row', () => {
  const U = CONFIG.ui;
  const many = Array.from({ length: U.queueDestinations + 2 }, (_, i) => ({ next: 'C' + i, colorIndex: i, n: 30 }));
  const view = queueView(many, { waiting: 240, full: false }, 300);
  assert.equal(view.blocks.length, U.queueDestinations);
  assert.deepEqual(view.blocks.at(-1), { colorIndex: -1, full: 9, part: false, columns: 5, rows: 2 }, 'three routes of 30 share the grey block');
  const huge = queueView([{ next: 'PAR', colorIndex: 0, n: 5_000 }], { waiting: 5_000, full: true }, 300);
  assert.equal(huge.blocks[0].rows, U.queueMaxRows);
  assert.equal(huge.blocks[0].full, U.queueMaxRows * U.queueDotsPerRow);
});

test('waiting travellers are grouped by the route they board next; without a route they are one warning group', () => {
  const state = createState(3);
  const first = act(state, { type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
  act(state, { type: 'openRoute', a: 'PAR', b: 'BER' });
  const airport = state.airports.LON;
  airport.waiting = [];
  addWaiting(airport, 'PAR', 'PAR', 25, 0);
  addWaiting(airport, 'BER', 'PAR', 12, 0); // changes planes in Paris
  addWaiting(airport, 'PAR', 'PAR', 5, 1);
  addWaiting(airport, 'MAD', 'MAD', 7, 1); // no route to Madrid
  const lines = waitingLines(state, 'LON');
  assert.deepEqual(lines, [
    { next: 'PAR', colorIndex: state.routes.find(route => route.id === first).colorIndex, n: 42,
      destinations: [{ dest: 'PAR', n: 30 }, { dest: 'BER', n: 12 }] },
    { next: null, colorIndex: null, n: 7, destinations: [{ dest: 'MAD', n: 7 }] },
  ]);
  assert.equal(lines.reduce((sum, line) => sum + line.n, 0), queueStatus(airport, 320).waiting, 'the list adds up to the number of waiting travellers');
  assert.deepEqual(waitingLines(state, 'XXX'), []);
});

test('boarding cues start only on a real departure with passengers', () => {
  const initial = boardingCues(null, [plane('air')]);
  assert.deepEqual(initial.cues, [], 'loading a game never replays a departure');
  const ground = boardingCues(initial.next, [plane('ground')]);
  assert.deepEqual(ground.cues, []);
  const departure = boardingCues(ground.next, [plane('air')]);
  assert.deepEqual(departure.cues, [{ planeId: 1, from: 'BER', dest: 'PAR' }]);
  assert.deepEqual(boardingCues(departure.next, [plane('air')]).cues, [], 'one cue per departure');
  assert.deepEqual(boardingCues(ground.next, [plane('air', [])]).cues, [], 'empty flights have no passenger cue');
});
