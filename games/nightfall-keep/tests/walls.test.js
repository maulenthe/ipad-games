// NK-102: every road through a wall gets a gate that shows the wall's stage and its damage (render-only layout).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { wallGates, wallTorches, wallGuards, wallAlarms, wallPosterns } from '../src/render-walls.js';
import { villageLanes } from '../src/landscape.js';
import { planRing } from '../src/sim/ring-plan.js';
import { place } from './helpers.js';
import { THEME } from '../src/theme.js';
import { openAll } from './helpers.js';

const village = () => { const s = openAll(createState(1, 'normal', 'graupass')); s.gold = 9999; return s; };

test('a wall across a road has one gate where the road passes; its stage follows the wall', () => {
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  const line = road.wallLine;
  const gates = () => wallGates(state, line);
  assert.equal(gates().length, 1);
  assert.deepEqual([gates()[0].x, gates()[0].y], [road.x, road.y], 'the gate stands on the road');
  assert.equal(gates()[0].stage, 'wood');
  assert.equal(gates()[0].damage, null);
  assert.ok(applyAction(state, { type: 'upgrade', slot: road.id, path: 'stone' }).ok);
  assert.equal(gates()[0].stage, 'stone');
  assert.ok(applyAction(state, { type: 'upgrade', slot: road.id, path: 'stone' }).ok);
  assert.equal(gates()[0].stage, 'fort');
});

test('the gate shows damage: smoke when hurt, broken open below a third', () => {
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  road.building.hp = road.building.maxHp * 0.5;
  assert.equal(wallGates(state, road.wallLine)[0].damage, 'smoke');
  road.building.hp = road.building.maxHp * 0.2;
  assert.equal(wallGates(state, road.wallLine)[0].damage, 'fire');
});

test('a ring wall (no road) has no gate', () => {
  const state = village();
  applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const { slots: [ring] } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 90, y: -210 } });
  assert.equal(state.slots[ring].pathId, null);
  assert.deepEqual(wallGates(state, state.slots[ring].wallLine), []);
});

// NK-116: torches along the wall, on the village side, none on the gate; a hurt wall goes dark near its gate.
test('torches stand along the wall on the village side, more for stone, none on the gate', () => {
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  const line = road.wallLine; const gates = wallGates(state, line);
  const wood = wallTorches(line, 'wood', gates);
  assert.ok(wood.length >= 2, 'a wall carries torches');
  assert.ok(wood.every(p => p.x < 200), 'the torches stand on the side of the keep');
  assert.ok(wood.every(p => Math.hypot(p.x - gates[0].x, p.y - gates[0].y) >= THEME.wall.torch.gateClear), 'no torch in the gate');
  assert.ok(wood.every(p => p.lit === 1), 'an unhurt wall burns all its torches');
  const long = { start: { x: 200, y: -170 }, end: { x: 200, y: 170 } };
  assert.ok(wallTorches(long, 'fort').length > wallTorches(long, 'wood').length, 'a stronger wall has more torches');
});

test('a hurt gate dims the torches near it; a broken gate puts them out', () => {
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -170 }, end: { x: 200, y: 170 } });
  const road = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  const torches = () => wallTorches(road.wallLine, 'wood', wallGates(state, road.wallLine));
  const near = (p) => Math.hypot(p.x - road.x, p.y - road.y) < THEME.wall.torch.reach + THEME.wall.torch.inset;
  road.building.hp = road.building.maxHp * 0.2;
  assert.ok(torches().filter(near).every(p => p.lit === 0), 'broken: dark around the gate');
  assert.ok(torches().some(p => !near(p) && p.lit === 1), 'far along the wall the torches still burn');
  road.building.hp = road.building.maxHp * 0.5;
  const lits = torches().filter(near).map(p => p.lit);
  assert.ok(lits.some(l => l === 0) || lits.every(l => l < 1), 'hurt: the torches by the gate burn low');
});

test('a ring wall without a gate burns all its torches', () => {
  const state = village();
  applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const { slots: [ring] } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 90, y: -210 } });
  const torches = wallTorches(state.slots[ring].wallLine, 'wood', []);
  assert.ok(torches.length >= 2 && torches.every(p => p.lit === 1));
});

test('NK-120: a hit gate carries its hit timer and shakes instead of turning white', async () => {
  const { hitShake } = await import('../src/drawing.js');
  const { CONFIG } = await import('../src/config.js');
  const state = village();
  applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => s.wallLine && s.pathId != null);
  road.building.hit = CONFIG.fx.hitFlash / 2;
  assert.equal(wallGates(state, road.wallLine)[0].hit, CONFIG.fx.hitFlash / 2);
  const D = CONFIG.fx.hitFlash;
  assert.ok(Math.abs(hitShake(D, D)) < 1e-9, 'a fresh hit starts at rest');
  assert.equal(hitShake(0, D), 0, 'the shake ends at rest');
  let most = 0;
  for (let k = 1; k < 20; k++) most = Math.max(most, Math.abs(hitShake(D * k / 20, D)));
  assert.ok(most > 0.5 && most <= THEME.hit.shake, `visible but small: ${most}`);
});

test('NK-121: guards walk their own stretch of the wall; more on stone; enemies at a gate call them to its sides', () => {
  const G = THEME.wall.guard;
  const line = { start: { x: 0, y: -300 }, end: { x: 0, y: 300 } };
  const wood = wallGuards(line, 'wood');
  assert.equal(wood.length, Math.round(600 / G.span.wood));
  assert.ok(wallGuards(line, 'fort').length > wood.length, 'a stronger wall has more guards');
  // Over time each guard stays on its own stretch and moves.
  const seg = 600 / wood.length;
  const seen = wood.map(() => new Set());
  for (let s = 0; s < 120; s += 0.5) {
    wallGuards(line, 'wood', [], s).forEach((g, i) => {
      assert.ok(g.d >= i * seg + G.margin - 1e-6 && g.d <= (i + 1) * seg - G.margin + 1e-6, `guard ${i} at ${g.d}`);
      assert.equal(g.alarm, false);
      seen[i].add(Math.round(g.d));
    });
  }
  assert.ok(seen.every(s => s.size > 10), 'they patrol');
  // A gate under attack near one end: the guards within reach stand beside it, on both sides.
  const gate = { x: 0, y: -200, attackers: 3 };
  const called = wallGuards(line, 'wood', [gate], 5).filter(g => g.alarm);
  assert.ok(called.length >= 2);
  assert.ok(called.every(g => Math.abs(g.d - 100) <= G.flank * called.length), 'at the gate');
  assert.ok(called.some(g => g.d < 100) && called.some(g => g.d > 100), 'on both sides');
  assert.equal(wallGuards(line, 'wood', [{ ...gate, attackers: 0 }], 5).filter(g => g.alarm).length, 0);
});

test('NK-121: a gate knows how many enemies strike it at night', () => {
  const state = village();
  applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => s.wallLine && s.pathId != null);
  state.enemies.push({ target: { kind: 'slot', id: road.id } }, { target: { kind: 'slot', id: road.id } });
  assert.equal(wallGates(state, road.wallLine)[0].attackers, 0, 'by day nobody attacks');
  state.phase = 'night';
  assert.equal(wallGates(state, road.wallLine)[0].attackers, 2);
});

test('NK-124: an attack on a building beside the wall calls the guards there; they shine their lanterns at it', () => {
  const G = THEME.wall.guard;
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 190, y: -100 }, end: { x: 190, y: 100 } });
  const line = state.slots[slots[0]].wallLine;
  assert.ok(wallGuards(line, 'wood').length >= 2, 'a short wall has two guards');
  const house = applyAction(state, { type: 'place', building: 'house', x: 225, y: 60 });
  assert.ok(house.ok, house.reason);
  const far = applyAction(state, { type: 'place', building: 'house', x: -200, y: -60 });
  assert.ok(far.ok, far.reason);
  const strike = id => ({ x: 0, y: 0, target: { kind: 'slot', id } });
  state.enemies = [strike(house.slot), strike(house.slot), strike(far.slot), strike(slots[0])];
  assert.deepEqual(wallAlarms(state, line), [], 'only at night');
  state.phase = 'night';
  const alarms = wallAlarms(state, line);
  assert.equal(alarms.length, 1, 'the house beside the wall, not the far one, not the wall itself');
  assert.equal(alarms[0].attackers, 2);
  const called = wallGuards(line, 'wood', [], 5, alarms).filter(g => g.alarm);
  assert.ok(called.length >= 1);
  const h = state.slots[house.slot];
  assert.ok(called.every(g => g.look.x === h.x && g.look.y === h.y), 'they look at the house');
  assert.ok(called.every(g => Math.abs(g.d - (100 + h.y)) <= G.flank * called.length), 'they stand where the wall is nearest');
  state.slots[house.slot].building.ruined = true;
  assert.deepEqual(wallAlarms(state, line), [], 'a ruin calls nobody');
});

// NK-162: where a village lane passes through a wall, the wall has a small door (postern), never at a road gate or a wall end.
const lane = (ax, ay, bx, by) => ({ ax, ay, bx, by, cx: (ax + bx) / 2, cy: (ay + by) / 2 });
test('a lane through a wall gets one door at the crossing; a lane beside it, at a gate or at the end gets none', () => {
  const line = { start: { x: -100, y: 0 }, end: { x: 100, y: 0 } };
  assert.deepEqual(wallPosterns(line, [lane(0, -50, 0, 50)]), [{ x: 0, y: 0 }]);
  assert.deepEqual(wallPosterns(line, [lane(0, -50, 0, -10)]), [], 'lane stops before the wall');
  assert.deepEqual(wallPosterns(line, [lane(0, -50, 0, 50)], [{ x: 10, y: 0 }]), [], 'the road gate is the way through');
  assert.deepEqual(wallPosterns(line, [lane(95, -50, 95, 50)]), [], 'too close to the wall end');
  assert.equal(wallPosterns(line, [lane(0, -50, 0, 50), lane(10, -50, 10, 50)]).length, 1, 'two lanes close together share a door');
  assert.equal(wallPosterns(line, [lane(-60, -50, -60, 50), lane(60, -50, 60, 50)]).length, 2);
});

test('a ring round the keep gets a door where the lane of a house outside crosses it, never at a road gate', () => {
  const state = village();
  for (const [x, y] of [[-260, -240], [260, -260], [60, -330]]) place(state, 'house', { x, y });
  const before = villageLanes(state);
  for (const l of planRing(state).lines) assert.ok(applyAction(state, { type: 'buildWallLine', start: l.start, end: l.end }).ok);
  const lanes = villageLanes(state);
  assert.equal(lanes.length, before.length);
  const lines = state.slots.filter(s => s.wallLine && s.wallLine.parts[0] === s.id).map(s => s.wallLine);
  const doors = lines.flatMap(line => wallPosterns(line, lanes, wallGates(state, line)));
  assert.ok(doors.length >= 1, 'a lane to a house outside passes through the ring');
  for (const d of doors) assert.ok(Number.isFinite(d.x) && Number.isFinite(d.y));
  // Every door sits on its wall, never within the gate clearance of a road gate.
  for (const line of lines) {
    for (const d of wallPosterns(line, lanes, wallGates(state, line))) {
      for (const g of wallGates(state, line)) assert.ok(Math.hypot(g.x - d.x, g.y - d.y) >= THEME.wall.postern.gateClear);
    }
  }
});
