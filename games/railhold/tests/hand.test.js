// The drawing hand without a browser: fingers as points in the world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, openTower } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { createHand } from '../src/hand.js';

function setup(lines = []) {
  const s = newGame(1); openTower(s, 3, 'bolt'); openTower(s, 1, 'bolt'); // t0 340,270 · t3 360,430 · t1 470,140
  for (const stops of lines) applyAction(s, { type: 'line', stops });
  const said = [], h = createHand({ get: () => s, fx: { pop() {}, snap() {}, release() {} }, changed() {}, hint: (t) => said.push(t) });
  const swipe = (...pts) => { h.down(...pts[0]); for (const p of pts.slice(1)) h.move(...p); h.up(); };
  return { s, h, swipe, said, stops: () => s.lines.map((l) => l.stops.join('-')) };
}

test('Vom Depot über einen Turm ziehen: Die Linie rastet ein, auch bei einem schnellen Wisch', () => {
  const g = setup(); g.swipe([90, 340], [345, 280]); assert.deepEqual(g.stops(), ['d0-t0']);
  const q = setup(); q.swipe([90, 340], [340, 270], [360, 430]); assert.deepEqual(q.stops(), ['d0-t0-t3']);
});
test('Vor dem Turm loslassen baut nichts', () => { const g = setup(); g.swipe([90, 340], [220, 320]); assert.deepEqual(g.stops(), []); assert.equal(g.s.phase, 'intro'); });
test('Vom einsamen Turm zum Depot ziehen geht auch', () => { const g = setup(); g.swipe([340, 270], [90, 340]); assert.deepEqual(g.stops(), ['d0-t0']); });
test('Vom einsamen Turm an ein Linienende ziehen verlängert die Linie', () => { const g = setup([['d0', 't0']]); g.swipe([360, 430], [340, 272]); assert.deepEqual(g.stops(), ['d0-t0-t3']); });
test('Ende weiterziehen verlängert, zurückziehen kürzt, bis zum Depot löst auf', () => {
  const g = setup([['d0', 't0']]);
  g.swipe([340, 270], [360, 430]); assert.deepEqual(g.stops(), ['d0-t0-t3']);
  g.swipe([360, 430], [340, 270]); assert.deepEqual(g.stops(), ['d0-t0']);
  g.swipe([340, 270], [90, 340]); assert.deepEqual(g.stops(), []); assert.equal(g.s.freeLines, 3);
});
test('In die Linie greifen und zu einem Turm biegen fügt ihn dort ein', () => {
  const g = setup([['d0', 't0']]); g.swipe([160, 340], [250, 420], [355, 428]); assert.deepEqual(g.stops(), ['d0-t3-t0']);
});
test('Greifen und loslassen ohne Turm ändert nichts; ein Tipp wählt die Linie', () => {
  const g = setup([['d0', 't0']]); g.swipe([160, 340], [160, 420]); assert.deepEqual(g.stops(), ['d0-t0']);
  g.swipe([160, 340]); assert.equal(g.h.selected, g.s.lines[0].id);
});
test('Ohne freie Linie sagt das Depot es', () => { const g = setup([['d0', 't0'], ['d0', 't3'], ['d0', 't1']]); g.swipe([88, 342], [88, 500]); assert.equal(g.said.length, 1); assert.equal(g.s.lines.length, 3); });
test('Belohnung ziehen oder antippen und dann auf die Linie tippen', () => {
  const g = setup([['d0', 't0']]); g.s.tray.train = 2;
  g.h.lift('train', 590, 620); g.h.move(180, 342); assert.match(g.h.label, /→/); g.h.up(); assert.equal(g.s.lines[0].trains.length, 2);
  g.h.lift('train', 590, 620); g.h.up(); assert.equal(g.h.armed, 'train');
  g.h.down(180, 342); g.h.up(); assert.equal(g.s.lines[0].trains.length, 3); assert.equal(g.h.armed, null);
});
