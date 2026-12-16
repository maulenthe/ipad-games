// NK 3.0 point 4 "Die Mauer macht die Festung": a closed ring of walls, buildings and rough ground arms its gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { buildRadius } from '../src/sim/terrain.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { fortress, guardBow, sheltered, wayOut } from '../src/sim/fortress.js';
import { closesRing, leadLine, planRing, ringChoices } from '../src/sim/ring-plan.js';
import { goalRows } from '../src/hud-goals.js';
import { compassOf } from '../src/sim/map.js';
import { DT, fortressBot, openAll, playGame, runNight, siegeBot, villageBot } from './helpers.js';

const MAPS = Object.keys(CONFIG.campaigns);
const village = (map = 'graupass') => { const s = openAll(createState(1, 'normal', map)); s.gold = 9999; return s; };
const buildAll = (state, lines) => lines.forEach(l => assert.ok(applyAction(state, { type: 'buildWallLine', start: l.start, end: l.end }).ok));

test('no wall: no fortress; walls on the roads alone leave the ring open and name the gap', () => {
  const state = village();
  assert.deepEqual(fortress(state), { closed: false, gap: null, walls: [] });
  const plan = planRing(state);
  buildAll(state, plan.lines.filter(l => l.pathId != null));
  const open = fortress(state);
  assert.equal(open.closed, false);
  assert.ok(open.gap, 'the gap has a place');
  assert.equal(open.walls.length, state.paths.length, 'every road wall is a gate of the ring');
});

test('the plan closes the ring on every map; each piece is an allowed wall', () => {
  for (const map of MAPS) {
    const state = village(map);
    const plan = planRing(state);
    assert.ok(plan.closed, map);
    assert.equal(plan.cost, plan.lines.reduce((sum, l) => sum + l.cost, 0));
    const gold = state.gold;
    buildAll(state, plan.lines);
    assert.equal(state.gold, gold - plan.cost, map + ': the plan costs what it says');
    assert.ok(fortress(state).closed, map);
    assert.deepEqual(planRing(state), { closed: true, lines: [], cost: 0, gap: null });
  }
});

test('the last wall of the plan says that it closes the ring', () => {
  const state = village();
  const { lines } = planRing(state);
  buildAll(state, lines.slice(0, -1));
  const last = lines.at(-1);
  assert.equal(closesRing(state, last), state.paths.length, 'all road walls shoot');
  assert.equal(closesRing(state, lines[0]), 0, 'a wall that is already there closes nothing');
});

test('guards shoot from the gates only while the ring is closed; the wall stage sets the damage', () => {
  const [base, stone, fort] = CONFIG.walls.fortress.damage;
  const state = village();
  buildAll(state, planRing(state).lines);
  const gate = state.slots[fortress(state).walls[0]];
  assert.equal(guardBow(gate).damage, base);
  assert.ok(applyAction(state, { type: 'upgrade', slot: gate.id, path: 'stone' }).ok);
  assert.equal(guardBow(state.slots[gate.id]).damage, stone);
  assert.ok(applyAction(state, { type: 'upgrade', slot: gate.id, path: 'stone' }).ok);
  assert.equal(guardBow(state.slots[gate.id]).damage, fort);
  assert.equal(guardBow({ id: 99, kind: 'build', x: 0, y: 0, building: { type: 'house', level: 1 } }), null, 'a house has no guards');

  runNight(state);
  assert.ok(state.report.guardShots > 0, 'the closed ring shot');
  const open = village();
  buildAll(open, planRing(open).lines.filter(l => l.pathId != null));
  runNight(open);
  assert.equal(open.report.guardShots, 0, 'an open ring does not shoot');
});

test('a gate that falls in the night opens the ring', () => {
  const state = village();
  buildAll(state, planRing(state).lines);
  for (const id of fortress(state).walls) state.slots[id].building.hp = 1;
  applyAction(state, { type: 'startNight' });
  assert.equal(state.nightReport.fortress, true);
  for (let i = 0; i < 600 / DT && state.phase === 'night'; i++) step(state, DT);
  assert.ok(fortress(state).walls.length < state.paths.length, 'a gate fell');
  assert.equal(state.nightReport.fortress, false);
});

test('the goal box shows the fortress once a wall stands: where it is open, then closed with its gates', () => {
  const state = village();
  const row = () => goalRows(state).find(r => r.kind === 'fortress');
  assert.equal(row(), undefined, 'no wall, no row');
  const { lines } = planRing(state);
  buildAll(state, lines.slice(0, 1));
  assert.ok(row().open);
  assert.match(row().values[0], /^offen/);
  buildAll(state, lines.slice(1));
  assert.equal(row().open, undefined);
  assert.deepEqual(row().values, ['geschlossen', `🏹\u00a0${state.paths.length}\u00a0Tore`]);
  assert.equal(goalRows(state, true).find(r => r.kind === 'fortress'), undefined, 'not during the first-night guide');
});

test('balance: the fortress village closes its ring on Graupass and holds every night', () => {
  const state = createState(3, 'normal', 'graupass');
  let closedFrom = 0, shots = 0;
  while (state.phase === 'day') {
    fortressBot.day(state);
    if (!closedFrom && fortress(state).closed) closedFrom = state.night;
    runNight(state);
    shots += state.report?.guardShots ?? 0;
  }
  assert.equal(state.phase, 'won');
  assert.ok(closedFrom && closedFrom <= 9, 'closed by night ' + closedFrom);
  assert.ok(shots > 50, 'the guards took part: ' + shots);
});

test('the way out of an open ring runs from the keep past the gap; a closed ring has none', () => {
  const state = village();
  const { lines } = planRing(state);
  buildAll(state, lines.slice(0, -1));
  const way = wayOut(state);
  assert.ok(Math.hypot(way[0].x, way[0].y) < CONFIG.map.castle.radius + 2 * CONFIG.walls.cell, 'starts at the keep');
  assert.ok(Math.hypot(way.at(-1).x, way.at(-1).y) > buildRadius(state), 'ends outside the village');
  buildAll(state, lines.slice(-1));
  assert.deepEqual(wayOut(state), []);
});

// NK-155: before, the plan gave up when its bend crossed a walled road or the way out ran along a wall
// (Furt, Moor, Frostmark, Heide, Nachtzinne). Now it tries the other wall end and else lays a straight wall
// across the narrowest spot of the way out.
test('the plan also closes the ring where houses, walled roads and rough ground crowd the gap', () => {
  for (const [map, seed] of [['ford', 3], ['moor', 2], ['heath', 1], ['cliff', 1], ['frost', 2]]) {
    const state = createState(seed, 'normal', map);
    while (state.phase === 'day' && state.night <= 8) {
      siegeBot.day(state);
      if (state.night >= 3) assert.ok(planRing(state).closed, `${map} ${seed}: a plan for night ${state.night}`);
      runNight(state);
    }
  }
});

// NK-157: two rings to choose – cheap and close round the keep, or wide round the farms.
// (NK-185: with ridge hills the bot's Tiefwald village fits the cheap ring – 'only' – so the Nachtzinne stands in.)
test('the fortress offers two rings: the cheaper one shelters fewer buildings; each closes the ring as it says', () => {
  for (const map of ['graupass', 'heath', 'summit']) {
    const state = createState(1, 'normal', map);
    playGame(state, villageBot, 4);
    assert.equal(state.phase, 'day', map);
    const choices = ringChoices(state);
    assert.deepEqual(choices.map(c => c.kind), ['near', 'far'], map + ': two rings to choose');
    const [near, far] = choices;
    assert.ok(near.cost < far.cost && near.inside < far.inside, `${map}: a real trade-off (${near.cost}/${near.inside} vs ${far.cost}/${far.inside})`);
    for (const ring of choices) {
      const sim = structuredClone(state);
      sim.gold = 9999;
      buildAll(sim, ring.lines);
      assert.ok(fortress(sim).closed, `${map} ${ring.kind}: closed`);
      assert.equal(sheltered(sim).inside, ring.inside, `${map} ${ring.kind}: shelters what it says`);
      assert.equal(fortress(sim).walls.length, ring.gates, `${map} ${ring.kind}: gates as said`);
    }
  }
});

test('an open ring shelters nobody yet; a closed one counts the buildings the flood from the keep reaches', () => {
  const state = createState(1, 'normal', 'graupass');
  playGame(state, villageBot, 2);
  state.gold = 9999;
  assert.equal(sheltered(state).inside, null);
  buildAll(state, planRing(state).lines);
  const { inside, total } = sheltered(state);
  assert.ok(total > 0 && inside > 0 && inside <= total);
});

test('a closed ring offers no choice', () => {
  const state = village();
  buildAll(state, planRing(state).lines);
  assert.deepEqual(ringChoices(state), []);
});

test('QA 15.12.: the first wall laid is the one at the gap the goal box names; the sign stands on it', () => {
  for (const map of MAPS) {
    const state = village(map);
    buildAll(state, planRing(state).lines.filter(l => l.pathId != null));
    const { gap } = fortress(state);
    const { lines } = planRing(state);
    assert.ok(gap && lines.length, map);
    const { line, at } = leadLine(lines, gap);
    const miss = l => leadLine([l], gap).at;
    const far = p => Math.hypot(p.x - gap.x, p.y - gap.y);
    assert.ok(lines.every(l => far(at) <= far(miss(l))), map + ': no wall is nearer the gap');
    assert.ok(far(at) <= CONFIG.walls.fortress.margin + 2 * CONFIG.walls.cell, `${map}: the sign stands at the gap (${Math.round(far(at))})`);
    assert.equal(compassOf(at.x, at.y), compassOf(gap.x, gap.y), map + ': same direction as the goal box');
    assert.ok(lines.includes(line));
  }
  const plan = [{ start: { x: 0, y: 0 }, end: { x: 10, y: 0 } }, { start: { x: 0, y: 50 }, end: { x: 10, y: 50 } }];
  assert.deepEqual(leadLine(plan, null), { line: plan[0], at: { x: 5, y: 0 } }, 'without a gap the plan order stays');
  assert.equal(leadLine([], null), null);
});
