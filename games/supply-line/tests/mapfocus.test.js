// Code-Atlas Scheibe 41 (17.12.): where a „Zeigen ›“ leads lives in src/mapfocus.js. The rules stay as they were in main.js:
// the warning line picks the tower, „Depot setzen ›“ pins the ghost depot of a gap, and after that depot the next one of
// the same way back (POLISH 4, QA 06.12. Eisgang W7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding, checkPlacement } from '../src/sim/buildings.js';
import { applyAction } from '../src/sim/actions.js';
import { centerOf } from '../src/sim/network.js';
import { netGaps } from '../src/netgap.js';
import { createMapFocus } from '../src/mapfocus.js';
import { CONFIG } from '../src/config.js';

const T = CONFIG.world.tile;

/** Kohlental: HQ, and far east a depot with a crossbow whose two depots between were demolished (a way back of several depots). */
function host() {
  const s = createState(1);
  s.gold = 9999;
  const add = (type, col, row) => {
    assert.ok(checkPlacement(s, type, col, row).ok, `${type} ${col},${row}`);
    const b = makeBuilding(s, type, col, row);
    s.buildings.push(b);
    s.netRev += 1;
    return b;
  };
  const way = [add('depot', 12, 6), add('depot', 15, 6)];
  const far = add('depot', 18, 6);
  const bow = add('crossbow', 19, 7);
  s.buildings = s.buildings.filter((b) => !way.includes(b)); // the way back: both depots gone
  s.netRev += 1;
  const m = { tool: null, ghost: null, selectedId: null, glides: [], pins: [], dry: 0 };
  const focus = createMapFocus({
    state: () => s, tool: () => m.tool, cam: { zoom: 1 }, ui: () => ({}),
    pick: (o) => Object.assign(m, o),
    pinGhost: (col, row) => { m.ghost = { col, row, pinned: true }; m.pins.push([col, row]); },
    glideTo: (to) => m.glides.push(to), glideToEntry: () => {}, jammerSpot: () => null,
    showDryTowers: () => { m.dry += 1; }, buildChainPlan: () => {}, openThaw: () => {}, wavePole: () => {},
  });
  return { s, m, focus, far, bow };
}

test('the warning line picks its tower: no tool, no ghost, the camera on the tower', () => {
  const { m, focus, bow } = host();
  m.tool = 'depot';
  m.ghost = { pinned: true };
  focus.onAlert(bow.id);
  assert.equal(m.tool, null);
  assert.equal(m.ghost, null);
  assert.equal(m.selectedId, bow.id);
  const c = centerOf(bow);
  assert.deepEqual(m.glides.at(-1), { x: c.x * T, y: c.y * T, zoom: 1 });
});

test('„Depot setzen ›“ pins the gap\'s depot; after it the next depot of the same way back is pinned', () => {
  const { s, m, focus } = host();
  const first = netGaps(s)[0].spot;
  focus.onAlert('gap:');
  assert.equal(m.tool, 'depot');
  assert.deepEqual(m.pins, [[first.col, first.row]]);
  assert.equal(focus.gapAt('depot', first.col, first.row), true);
  assert.equal(focus.gapAt('crossbow', first.col, first.row), false, 'only the depot answers the way back');
  assert.ok(applyAction(s, { type: 'build', building: 'depot', col: first.col, row: first.row }).ok);
  focus.afterBuild(true);
  const next = netGaps(s)[0]?.spot;
  assert.ok(next, 'one depot does not close this way back');
  assert.deepEqual(m.pins.at(-1), [next.col, next.row], 'the next depot stands pinned');
  // Any other build ends the way back.
  focus.afterBuild(false);
  assert.equal(focus.gapAt('depot', next.col, next.row), false);
});

test('the cause button of a building without a route leads to its gap; the supply button without a tile shows the dry towers', () => {
  const { m, focus, bow } = host();
  focus.fixCause(bow.id);
  assert.equal(m.tool, 'depot');
  assert.equal(m.pins.length, 1);
  focus.onSupply(null);
  assert.equal(m.dry, 1);
});
