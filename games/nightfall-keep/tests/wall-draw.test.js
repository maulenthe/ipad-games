// Drawing walls with the finger (Gesellschafter 20.12.): snapping, price, corners, all-or-nothing build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction, planWallPath } from '../src/sim/actions.js';
import { planWallLine, shortReason, wallCost } from '../src/sim/wall-line.js';
import { edgePoint, snapWallPoint } from '../src/sim/wall-snap.js';
import { pointOnPath } from '../src/sim/map.js';
import { beginDraft, draftPoints, holdDraft, moveDraft } from '../src/wall-draft.js';
import { attachInput } from '../src/engine/input.js';
import { TEXT } from '../src/texts.js';

const W = CONFIG.placement.wallLine;
function village() {
  const state = createState(1, 'normal', 'graupass');
  state.gold = 1000;
  return state;
}
const near = (a, b, eps = 0.01) => Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps;

test('the end of a drawn wall snaps to wall ends, gate posts and building edges; wall ends win', () => {
  const state = village();
  assert.ok(applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } }).ok);
  const end = snapWallPoint(state, { x: 212, y: -135 });
  assert.equal(end.snap, 'end');
  assert.ok(near(end, { x: 200, y: -120 }));
  assert.equal(snapWallPoint(state, { x: 200 + W.snap + 5, y: -120 }).snap, null, 'out of reach: the finger keeps its point');
  // A single palisade on the west road: its two posts.
  const single = applyAction(state, { type: 'place', building: 'palisade', x: -200, y: 0 });
  assert.ok(single.ok);
  const post = snapWallPoint(state, { x: -195, y: CONFIG.walls.postHalf + 8 });
  assert.equal(post.snap, 'gate');
  assert.ok(near(post, { x: -200, y: CONFIG.walls.postHalf }));
  // A tower: the wall ends at its edge on the side it comes from, just outside the blocked ring.
  const tower = applyAction(state, { type: 'place', building: 'archer', x: -130, y: -200 });
  assert.ok(tower.ok, tower.reason);
  const from = { x: -260, y: -120 };
  const edge = snapWallPoint(state, { x: -135, y: -195 }, from);
  assert.equal(edge.snap, 'building');
  assert.equal(edge.label, TEXT.buildings.archer.name);
  assert.ok(Math.abs(Math.hypot(edge.x + 130, edge.y + 200) - CONFIG.walls.buildingBlock - W.edgeGap) < 0.01);
  assert.ok(near(edge, edgePoint({ x: -130, y: -200 }, from)));
  assert.equal(planWallLine(state, from, edge).reason, undefined, 'a wall to the tower edge can stand');
});

test('straight angles: 0°, 45° and 90° from the last piece hold the wall within a few degrees', () => {
  const state = village();
  const from = { x: 0, y: -300 };
  // 4° off the vertical: straightened, length along the ray.
  const a = snapWallPoint(state, { x: 7, y: -200 }, from, null);
  assert.equal(a.snap, 'angle');
  assert.ok(Math.abs(a.x) < 1e-6 && Math.abs(a.y + 200) < 1);
  // 20° off: free.
  assert.equal(snapWallPoint(state, { x: 36, y: -200 }, from, null).snap, null);
  // Angles count from the last piece: a piece at 30°, the next one at 30° + 90°.
  const ref = Math.PI / 6;
  const b = snapWallPoint(state, { x: 100 * Math.cos(ref + Math.PI / 2 + 0.05), y: -300 + 100 * Math.sin(ref + Math.PI / 2 + 0.05) }, from, ref);
  assert.equal(b.snap, 'angle');
  assert.equal(b.label, '90°');
  assert.ok(Math.abs(Math.atan2(b.y + 300, b.x) - (ref + Math.PI / 2)) < 1e-6);
  // Very short pieces stay free (the finger has just left the corner).
  assert.equal(snapWallPoint(state, { x: 1, y: -300 + W.angleFrom - 5 }, from, null).snap, null);
});

test('a drawn wall costs by its length; the draft shows the same price the build takes', () => {
  const state = village();
  const cam = { x: 0, y: 0, zoom: 1, viewW: 1180, viewH: 820 };
  const s = (x, y) => [x + 590, y + 410];
  const draft = beginDraft(state, cam, ...s(-260, -120));
  moveDraft(state, cam, draft, ...s(-262, 60));
  assert.equal(draft.end.snap, 'angle');
  assert.equal(draft.reason, null);
  assert.equal(draft.cost, wallCost(state, 180));
  // A rest sets a corner; the next piece counts its angle from the first.
  assert.equal(holdDraft(state, draft, 1), true);
  assert.equal(holdDraft(state, draft, 1), false, 'no second corner on the same spot');
  moveDraft(state, cam, draft, ...s(-150, 168));
  assert.equal(draft.end.label, '45°');
  const points = draftPoints(draft);
  assert.equal(points.length, 3);
  const plan = planWallPath(state, points);
  assert.equal(plan.reason, undefined);
  assert.equal(plan.cost, draft.cost);
  assert.equal(plan.cost, plan.lines.reduce((sum, line) => sum + line.cost, 0));
  const gold = state.gold;
  const built = applyAction(state, { type: 'buildWallPath', points });
  assert.equal(built.ok, true);
  assert.equal(gold - state.gold, plan.cost);
  // The second piece starts exactly where the first ends: no gap at the corner.
  const lines = [...new Set(built.slots.map(id => state.slots[id].wallLine))];
  assert.ok(near(state.slots[built.slots[0]].wallLine.end, points[1]));
  assert.ok(lines.length >= 1);
});

test('a wall longer than one piece gets a corner on the way and keeps following the finger', () => {
  const state = village();
  const cam = { x: 0, y: 0, zoom: 1, viewW: 1180, viewH: 820 };
  const draft = beginDraft(state, cam, 590 - 200, 410 + 150);
  moveDraft(state, cam, draft, 590 - 200 + W.maxLength + 60, 410 + 150);
  assert.equal(draft.pts.length, 2);
  assert.equal(draft.reason, null);
  assert.ok(Math.abs(draft.length - (W.maxLength + 60)) < 1);
  assert.equal(planWallPath(state, draftPoints(draft)).reason, undefined);
});

test('a piece that cannot stand is red with a reason of three words, and nothing of the wall is built', () => {
  const state = village();
  const cam = { x: 0, y: 0, zoom: 1, viewW: 1180, viewH: 820 };
  const draft = beginDraft(state, cam, 590 - 80, 410 - 200);
  moveDraft(state, cam, draft, 590 + 80, 410 + 200); // straight through the keep
  assert.equal(draft.reason, TEXT.no.walls.keep[1]);
  assert.equal(holdDraft(state, draft, 1), false, 'no corner on a red piece');
  assert.equal(draftPoints(draft), null, 'a red wall is not built');
  assert.equal(draft.why, TEXT.no.walls.keep[0]);
  for (const [long, short] of Object.values(TEXT.no.walls).filter(Array.isArray)) { assert.ok(short.split(' ').length <= 3, short); assert.equal(shortReason(long), short); }
  assert.equal(shortReason(TEXT.no.farGrows), TEXT.no.walls.far[1]);
  // Gegenprobe 20.12.: a tower close to a road leaves no room for the gate – the reason names the building, not "another wall".
  const tight = village();
  const road = tight.paths[0];
  const at = pointOnPath(road, road.length - 200);
  assert.ok(applyAction(tight, { type: 'place', building: 'archer', x: at.x - at.uy * 50, y: at.y + at.ux * 50 }).ok);
  const across = planWallLine(tight, { x: at.x - at.uy * 120, y: at.y + at.ux * 120 }, { x: at.x + at.uy * 120, y: at.y - at.ux * 120 }, true);
  assert.equal(across.reason, TEXT.no.walls.gateRoom[0]);
  assert.equal(shortReason(across.reason), TEXT.no.walls.gateRoom[1]);
  // All or nothing: a good first piece with a bad second one builds nothing and costs nothing.
  const before = JSON.stringify(state);
  const result = applyAction(state, { type: 'buildWallPath', points: [{ x: -260, y: -120 }, { x: -260, y: 20 }, { x: 40, y: 20 }] });
  assert.equal(result.ok, false);
  assert.equal(JSON.stringify(state), before);
  state.gold = 12;
  assert.match(planWallPath(state, [{ x: -260, y: -120 }, { x: -260, y: 20 }, { x: -150, y: 130 }]).reason, /Gold/);
});

test('a finger that rests during a claimed drag reports one hold; a long press ends the press', async () => {
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const calls = [];
  attachInput(canvas, {
    onDragStart: () => true, onDragMove: () => {}, onDragEnd: () => calls.push('end'),
    onDragHold: (x, y) => calls.push(['hold', x, y]),
    onPress: () => calls.push('press'), onPressEnd: () => calls.push('pressEnd'), onLongPress: () => calls.push('long'),
  });
  const pointer = (type, x, y) => {
    const event = new Event(type);
    Object.assign(event, { pointerId: 1, clientX: x, clientY: y });
    canvas.dispatchEvent(event);
  };
  const wait = (ms) => new Promise(done => setTimeout(done, ms));
  pointer('pointerdown', 20, 20);
  pointer('pointermove', 60, 60);
  pointer('pointermove', 100, 100);
  await wait(200);
  pointer('pointermove', 103, 101); // a tremble does not start the rest again
  await wait(200);
  assert.deepEqual(calls, ['press', 'pressEnd', ['hold', 103, 101]]);
  await wait(400);
  assert.equal(calls.length, 3, 'one hold per rest');
  pointer('pointerup', 103, 101);
  assert.deepEqual(calls.slice(3), ['end']);
  calls.length = 0;
  pointer('pointerdown', 20, 20);
  await wait(700);
  assert.deepEqual(calls, ['press', 'pressEnd', 'long']);
  pointer('pointerup', 20, 20);
});
