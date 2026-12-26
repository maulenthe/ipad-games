// v0.155 "Eine Burg aus einem Guss": the keep's ground stays free, walls fall into one piece, everything is of one kind, taps find the right wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION, step } from '../src/sim/state.js';
import { applyAction, planWallPath } from '../src/sim/actions.js';
import { inCourt, inspectSite, rowSpots } from '../src/sim/placement.js';
import { crossing, wallLines, wallNodes, wetAt } from '../src/sim/wall-shape.js';
import { planWallLine } from '../src/sim/wall-line.js';
import { distToSegment } from '../src/sim/detour.js';
import { terrainOf } from '../src/sim/terrain.js';
import { sectionAt } from '../src/sim/troops.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { signSpot, villageEdge } from '../src/attack-view.js';
import { wallGates, wallLook } from '../src/render-walls.js';
import { DT, goodBot, openAll, place, playGame, runNight } from './helpers.js';
import { TEXT } from '../src/texts.js';

const S = CONFIG.placement.wallShape;
const MAPS = [...CONFIG.campaignOrder, 'endless'];
const village = (map = 'graupass') => { const s = openAll(createState(1, 'normal', map)); s.gold = 1e5; return s; };
const wall = (state, ...points) => applyAction(state, { type: 'buildWallPath', points: points.map(([x, y]) => ({ x, y })) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('the keep\'s ground is free from the first day: no start village, settler, bot or tap builds where the Festung will stand', () => {
  for (const map of MAPS) {
    const state = createState(1, 'normal', map);
    state.gold = 1e5;
    while (applyAction(state, { type: 'upgradeKeep' }).ok);
    playGame(state, goodBot, 3);
    for (const s of state.slots) if (s.building && s.kind !== 'wall') assert.ok(!inCourt(s.x, s.y), `${map}: ${s.building.type} at ${s.x},${s.y}`);
  }
  assert.equal(inspectSite(village(), 'house', 60, 90).reason, TEXT.no.court);
});

test('wall ends close to each other become one corner; an end near a tower makes the tower the corner', () => {
  const state = village();
  assert.ok(wall(state, [200, -120], [200, 120]).ok);
  assert.ok(wall(state, [226, 160], [60, 250]).ok); // 48 px off the end
  const [a, b] = wallLines(state.slots);
  assert.deepEqual(b.start, a.end);
  assert.equal(wallNodes(state.slots).find(n => dist(n, a.end) < 1).lines, 2);
  const tower = place(state, 'archer', { x: -190, y: -200 });
  assert.ok(wall(state, [-160, -230], [30, -250]).ok);
  assert.deepEqual(wallLines(state.slots)[2].start, { x: tower.x, y: tower.y });
});

test('a tower snaps onto a wall corner or into the wall; a house keeps its distance and stands beside it', () => {
  const state = village();
  assert.ok(wall(state, [200, -120], [200, 120]).ok);
  assert.deepEqual(inspectSite(state, 'archer', 172, -100).site, { x: 200, y: -120, kind: 'build' });
  assert.equal(inspectSite(state, 'archer', 176, 64).site.x, 200);
  const { site } = inspectSite(state, 'house', 190, 90);
  assert.ok(Math.abs(site.x - 200) >= S.houseGap - 1);
  assert.ok(applyAction(state, { type: 'place', building: 'archer', x: 200, y: 120 }).ok);
  assert.equal(inspectSite(state, 'archer', 170, 190).reason, TEXT.no.towerSpacing);
});

test('a new wall moves a house aside with its squad instead of running through it', () => {
  const state = village();
  const barracks = place(state, 'barracks', { x: -180, y: 170 });
  const troop = state.troops[0]; const off = { x: troop.x - barracks.x, y: troop.y - barracks.y };
  assert.ok(wall(state, [-250, 130], [-90, 230]).ok);
  const [l] = wallLines(state.slots);
  assert.ok(distToSegment(l.start.x, l.start.y, l.end.x, l.end.y, barracks.x, barracks.y) >= S.houseGap - 0.6);
  assert.ok(Math.abs(troop.x - barracks.x - off.x) < 1e-6 && Math.abs(troop.y - barracks.y - off.y) < 1e-6);
});

test('no crossing, no doubling, no leftovers', () => {
  const state = village();
  assert.ok(wall(state, [-245, -120], [-245, 120]).ok);
  assert.equal(planWallLine(state, { x: -262, y: 110 }, { x: -262, y: -100 }).reason, TEXT.no.walls.double[0]);
  assert.ok(wall(state, [-290, 60], [-120, 190]).ok); // crosses near its start: the stub outside is dropped
  const lines = wallLines(state.slots);
  assert.equal(lines.length, 2);
  assert.ok(Math.abs(lines[1].start.x + 245) < 1e-6, 'it begins on the first wall');
  assert.equal(planWallLine(state, { x: 60, y: -240 }, { x: 110, y: -240 }).reason, TEXT.no.walls.short[0], 'a loose bit protects nothing');
});

test('a gate stands on dry ground in the middle of its road; the wall ends at the bank', () => {
  const state = village('ford');
  const t = terrainOf(state);
  assert.ok(wall(state, [165, -120], [168, 120]).ok, 'drawn right along the river, over the bridge');
  const [gate] = state.slots.filter(s => s.kind === 'wall' && s.pathId === 1);
  assert.ok(!wetAt(t, gate.x, gate.y, S.gateBank - 1));
  assert.ok(wall(state, [30, 250], [330, 190]).ok, 'over the river');
  for (const l of wallLines(state.slots)) for (let k = 0; k <= 20; k++) assert.ok(!wetAt(t, l.start.x + (l.end.x - l.start.x) * k / 20, l.start.y + (l.end.y - l.start.y) * k / 20, S.bank - 5));
  assert.equal(wallLines(state.slots).length, 3, 'a wall on each bank');
});

test('a hasty player (200 random walls per map): walls never cross, never swim, and every road through a wall has exactly one gate', () => {
  for (const map of ['short', 'graupass', 'ford', 'moor', 'summit']) {
    const state = village(map);
    const t = terrainOf(state);
    let r = 7;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 200; i++) {
      const a = rnd() * 6.28, d = 160 + rnd() * 180, b = a + (rnd() - 0.5) * 1.6, e = 160 + rnd() * 180;
      if (i % 9 === 0) applyAction(state, { type: 'place', building: i % 2 ? 'archer' : 'house', x: Math.cos(a) * d, y: Math.sin(a) * d });
      else wall(state, [Math.cos(a) * d, Math.sin(a) * d], [Math.cos(b) * e, Math.sin(b) * e]);
    }
    const lines = wallLines(state.slots);
    assert.ok(lines.length > 5, map);
    for (const l of lines) {
      for (let k = 0; k <= 30; k++) assert.ok(!wetAt(t, l.start.x + (l.end.x - l.start.x) * k / 30, l.start.y + (l.end.y - l.start.y) * k / 30, 0), map + ': a wall in the water');
      for (const m of lines) {
        if (m === l) continue;
        const p = crossing(l.start, l.end, m.start, m.end);
        const free = p && [l.start, l.end, m.start, m.end].every(q => dist(q, p) > S.same + 1);
        assert.ok(!free, `${map}: walls cross at ${p?.x},${p?.y}`);
      }
      const crossed = state.paths.filter(({ pts }) => pts.some((q, i) => i && crossing(l.start, l.end, pts[i - 1], q)));
      assert.deepEqual(l.parts.map(id => state.slots[id].pathId).filter(id => id != null).sort(), crossed.map(p => p.id).sort(), map + ': one gate per road');
    }
    for (const s of state.slots) if (s.building && s.kind !== 'wall') assert.ok(!inCourt(s.x, s.y));
  }
});

test('the preview costs what the wall costs, also when it falls into place', () => {
  const state = village('ford');
  const points = [{ x: 30, y: 250 }, { x: 330, y: 190 }];
  const plan = planWallPath(state, points);
  const gold = state.gold;
  assert.equal(applyAction(state, { type: 'buildWallPath', points }).cost, plan.cost);
  assert.equal(gold - state.gold, plan.cost);
});

test('houses form lanes: beside a road they stand in line, one step apart', () => {
  const state = village();
  const { roadside, step: next } = CONFIG.placement.rows;
  const a = applyAction(state, { type: 'place', building: 'house', x: -190, y: -72 });
  const b = applyAction(state, { type: 'place', building: 'house', x: -262, y: -50 });
  const [h, k] = [a, b].map(({ slot }) => state.slots[slot]);
  assert.deepEqual([h.y, k.y], [-roadside, -roadside]);
  assert.equal(h.x - k.x, next);
  assert.ok(rowSpots(state, 0, -600).length === 0, 'far from roads and houses nothing pulls');
});

test('one family: walls, gates and corners show the keep\'s stage, never two kinds side by side', () => {
  const state = createState(1, 'normal', 'graupass');
  state.gold = 1e5;
  assert.ok(wall(state, [200, -120], [200, 120]).ok);
  for (let stage = 0; stage < 5; stage++) {
    if (stage) assert.ok(applyAction(state, { type: 'upgradeKeep' }).ok);
    if (stage === 2) assert.ok(wall(state, [200, 120], [60, 240]).ok, 'a new wall is of the same kind');
    for (const s of state.slots) if (s.building?.type === 'palisade') assert.equal(wallLook(s.building), stage);
    assert.equal(wallGates(state, wallLines(state.slots)[0])[0].look, stage);
  }
});

test('a tap finds the section: the nearest wall, a threatened one first, a ring wall counts for its gate', () => {
  const state = village();
  assert.ok(wall(state, [200, -120], [200, 120]).ok);
  assert.ok(wall(state, [-245, -120], [-245, 120]).ok);
  assert.ok(wall(state, [200, 120], [60, 240]).ok);
  const [east, west] = [0, 1].map(id => state.paths[id].walls[0].slot);
  assert.equal(sectionAt(state, 210, -100, 40), east);
  assert.equal(sectionAt(state, -240, 90, 40), west);
  assert.equal(sectionAt(state, 130, 180, 40), east, 'the ring wall belongs to the gate it joins');
  assert.equal(sectionAt(state, 0, 0, 40), null);
});

test('the red sign and cone stay outside the village and cover no building', () => {
  for (const map of MAPS) {
    const state = createState(2, 'normal', map);
    playGame(state, goodBot, 4);
    if (state.phase !== 'day') continue;
    for (const { pathId } of state.wave.attacks) {
      const path = state.paths[pathId];
      const edge = villageEdge(state, path);
      for (const w of path.walls) assert.ok(edge < w.d - 20, map);
      const [w, h] = [200, 44];
      const q = signSpot(state, path, w, h, p => p);
      for (const s of state.slots) if (s.building) assert.ok(Math.abs(s.x - q.x) >= w / 2 || Math.abs(s.y - q.y) >= h / 2, `${map}: the sign covers ${s.building.type}`);
    }
  }
});

test('an Endgegner strikes every soldier around his target; an ordinary enemy only one', () => {
  for (const [type, hurt] of [['king', 3], ['ogre', 1]]) {
    const state = village();
    const home = place(state, 'barracks', { x: 60, y: 165 });
    state.wave.queue = [];
    applyAction(state, { type: 'startNight' });
    const e = { id: 9999, type, pathId: 0, d: 300, off: 0, x: 480, y: 0, ux: -1, uy: 0, hp: 1e6, maxHp: 1e6, cd: 0, target: null, hit: 0 };
    state.enemies.push(e);
    state.troops.forEach((t, i) => { t.x = t.postX = 470; t.y = t.postY = i * 8; });
    step(state, DT);
    assert.equal(state.troops.filter(t => t.hp < t.maxHp).length, hurt, type);
    assert.ok(home);
  }
});

test('save v29 -> v30: paid wall upgrades come back, houses leave the keep\'s ground, old walls fall into one piece', () => {
  const state = createState(4, 'normal', 'ford');
  state.castle.stage = 3;
  const old = JSON.parse(serialize(state));
  const id = old.slots.length;
  const b = (type, extra = {}) => ({ type, level: 1, path: null, hp: 50, maxHp: 50, cd: 0, hit: 0, ruined: false, since: 2, ...extra });
  old.slots.push({ id, x: 60, y: 90, kind: 'build', building: b('house') });
  old.slots.push({ id: id + 1, x: 166, y: 16, ux: -1, uy: 0.1, pathId: 1, d: 1040, kind: 'wall', building: b('palisade', { level: 3, path: 'stone' }),
    wallLine: { start: { x: 166, y: -90 }, end: { x: 166, y: 110 }, parts: [id + 1] } });
  old.slots.push({ id: id + 2, x: 200, y: 190, ux: 1, uy: 0, pathId: null, d: null, kind: 'wall', building: b('palisade'),
    wallLine: { start: { x: 250, y: 150 }, end: { x: 300, y: 240 }, parts: [id + 2] } });
  Object.assign(old, { saveVersion: 29, night: 7, phase: 'night', enemies: [{ type: 'raider' }], gold: 10 });
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.deepEqual([loaded.phase, loaded.night, loaded.enemies.length], ['day', 7, 0]);
  assert.equal(loaded.gold, 10 + 23);
  assert.ok(!inCourt(loaded.slots[id].x, loaded.slots[id].y));
  const lines = wallLines(loaded.slots);
  assert.ok(lines.length >= 2);
  const t = terrainOf(loaded);
  for (const s of loaded.slots) if (s.building?.type === 'palisade') { assert.deepEqual([s.building.level, s.building.path], [4, null]); if (s.pathId != null) assert.ok(!wetAt(t, s.x, s.y)); }
  runNight(loaded);
  assert.deepEqual(deserialize(serialize(loaded)), loaded);
});
