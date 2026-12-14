import { test } from 'node:test';
import assert from 'node:assert/strict';
import { queueView } from '../src/queueview.js';
import { boardingCues } from '../src/sim/boarding-cues.js';

const plane = (mode, load = [{ dest: 'PAR', n: 15 }]) => ({ id: 1, mode, route: 1, from: 'BER', load });

test('destination blocks represent up to ten travellers and remain bounded and fair', () => {
  const view = queueView({ waiting: 56, full: false, destinations: [['PAR', 34], ['LON', 22]] }, 100);
  assert.deepEqual(view.symbols, ['PAR', 'LON', 'PAR', 'LON', 'PAR', 'LON']);
  assert.equal(view.overflow, true);
  assert.equal(view.fill, 0.56);
  assert.equal(view.full, false);
  assert.deepEqual(queueView({ waiting: 11, full: false, destinations: [['PAR', 11]] }, 100).symbols, ['PAR', 'PAR']);
  assert.deepEqual(queueView({ waiting: 0, full: false, destinations: [['BER', 0]] }, 0),
    { symbols: [], overflow: false, fill: 0, full: false });
  assert.equal(queueView({ waiting: 180, full: true, destinations: [['PAR', 180]] }, 100).fill, 1);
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
