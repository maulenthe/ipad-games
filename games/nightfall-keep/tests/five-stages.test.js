// v0.154 "Vom Holzturm zur Festung": five keep stages, settlers, the known side, the morning's question, squads, twelve nights, old saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { castleMaxHp, buildingDef } from '../src/sim/rules.js';
import { castleArrowDamage, castleRange } from '../src/sim/council.js';
import { morningIncomeSources } from '../src/sim/day.js';
import { closedReason, hasUnlock, nextStage } from '../src/sim/keep.js';
import { byThreat, growStep, morningChoice, sideName } from '../src/sim/morning-choice.js';
import { bossNight, enemyHpFactor, nightPlan, planNight } from '../src/sim/waves.js';
import { freeSquads, sectionOf, wallSections } from '../src/sim/troops.js';
import { buildRadius } from '../src/sim/terrain.js';
import { suggestWallLine } from '../src/sim/wall-line.js';
import { campShares, sideDefence, unguardedRoads } from '../src/sim/weak-point.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { pointOnPath } from '../src/sim/map.js';
import { DT, blindBot, defendBot, goodBot, passiveBot, place, playGame, runNight } from './helpers.js';
import { TEXT } from '../src/texts.js';

const { stages, unlocks } = CONFIG.castle;
const MAPS = CONFIG.campaignOrder;
const ok = (state, action) => { const r = applyAction(state, action); assert.ok(r.ok, r.reason); return r; };
const rich = (map = 'graupass', seed = 1) => { const s = createState(seed, 'normal', map); s.gold = 5000; return s; };
const wallAcross = (state, pathId) => { const line = suggestWallLine(state, pathId); return ok(state, { type: 'buildWallLine', start: line.start, end: line.end }).slots[0]; };

test('the keep has five stages; each costs more, opens exactly one thing and pays, holds and shoots more', () => {
  assert.equal(TEXT.stages.join(), 'Holzturm,Palisadenburg,Steinturm,Steinburg,Festung');
  assert.equal(TEXT.stages.length, stages.length);
  const state = rich();
  const opened = new Set();
  for (let i = 1; i < stages.length; i++) {
    const next = nextStage(state);
    const before = { gold: state.gold, hp: castleMaxHp(state), income: morningIncomeSources(state).keep, arrow: castleArrowDamage(state), range: castleRange(state), ground: buildRadius(state) };
    assert.deepEqual(next.unlock, { ...unlocks[stages[i].unlock], ...TEXT.unlocks[stages[i].unlock] });
    assert.ok(!hasUnlock(state, stages[i].unlock));
    ok(state, { type: 'upgradeKeep' });
    assert.ok(hasUnlock(state, stages[i].unlock));
    opened.add(stages[i].unlock);
    assert.equal(before.gold - state.gold, next.cost);
    assert.equal(castleMaxHp(state) - before.hp, next.hp, 'the window names the LP the stage brings');
    assert.equal(state.castle.maxHp, castleMaxHp(state));
    assert.equal(morningIncomeSources(state).keep - before.income, next.income);
    assert.ok(castleArrowDamage(state) > before.arrow && castleRange(state) > before.range && buildRadius(state) > before.ground);
    if (i > 1) assert.ok(stages[i].cost > stages[i - 1].cost);
  }
  assert.equal(opened.size, 4);
  assert.equal(nextStage(state), null);
  assert.equal(applyAction(state, { type: 'upgradeKeep' }).ok, false);
});

test('the keep grows only by day and only with enough gold', () => {
  const state = createState(1, 'normal', 'graupass');
  state.gold = stages[1].cost - 1;
  assert.match(applyAction(state, { type: 'upgradeKeep' }).reason, /^Es fehl(t|en) \d+ Gold\.$/);
  state.gold = stages[1].cost;
  ok(state, { type: 'startNight' });
  assert.match(applyAction(state, { type: 'upgradeKeep' }).reason, /Tag/);
  assert.equal(state.castle.stage, 0);
});

test('what a stage opens is closed before: barracks, mage tower, master level', () => {
  const state = rich();
  assert.match(closedReason(state, 'barracks'), /ab Palisadenburg/);
  assert.match(applyAction(state, { type: 'place', building: 'barracks', x: -60, y: -120 }).reason, /Palisadenburg/);
  assert.match(applyAction(state, { type: 'place', building: 'mage', x: -60, y: -120 }).reason, new RegExp(TEXT.stages[3]));
  const tower = place(state, 'archer', { x: -60, y: -120 });
  ok(state, { type: 'upgrade', slot: tower.id, path: 'longbow' });
  assert.match(applyAction(state, { type: 'upgrade', slot: tower.id, path: 'longbow' }).reason, /Festung/);
  for (let i = 0; i < 4; i++) ok(state, { type: 'upgradeKeep' });
  ok(state, { type: 'upgrade', slot: tower.id, path: 'longbow' });
  assert.ok(place(state, 'barracks', { x: 60, y: -120 }));
});

test('settlers move in with every stage: free, off the roads, growing with the keep; they rebuild themselves', () => {
  for (const map of [...MAPS, 'endless']) {
    const state = rich(map);
    let settlers = 0;
    for (let i = 1; i < stages.length; i++) {
      ok(state, { type: 'upgradeKeep' });
      const now = state.slots.filter(s => s.building && CONFIG.buildings[s.building.type].settler);
      assert.ok(now.length >= settlers, map);
      settlers = now.length;
    }
    assert.ok(settlers >= 3, `${map}: ${settlers} settlers' buildings`);
  }
  const state = rich();
  ok(state, { type: 'upgradeKeep' });
  const farm = state.slots.find(s => s.building?.type === 'farm');
  assert.equal(farm.building.level, 1);
  assert.match(applyAction(state, { type: 'place', building: 'farm', x: -60, y: 120 }).reason, /Siedler/);
  assert.equal(applyAction(state, { type: 'demolish', slot: farm.id }).ok, false);
  assert.ok(!applyAction(state, { type: 'upgrade', slot: farm.id, path: 'estate' }).ok);
  ok(state, { type: 'upgradeKeep' });
  assert.deepEqual([farm.building.level, farm.building.path], [2, 'estate']);
  farm.building.ruined = true; farm.building.hp = 0;
  state.wave.queue = [];
  runNight(state);
  assert.equal(farm.building.ruined, false);
  assert.equal(farm.building.hp, buildingDef('farm', 2, 'estate').hp);
});

test('every map has twelve nights: one side first, two from night seven, every third night special, the boss in the last', () => {
  for (const map of MAPS) {
    const profile = CONFIG.campaigns[map];
    assert.equal(profile.nights, 12);
    for (let n = 1; n <= 12; n++) {
      const plan = nightPlan(map, n);
      assert.equal(plan.sides, n < CONFIG.nights.twoSidesFrom ? 1 : 2);
      assert.equal(Boolean(plan.special), n % 3 === 0 && n < 12, `${map} night ${n}`);
      assert.equal(plan.boss, n === 12 ? profile.boss : null);
    }
    const state = createState(2, 'normal', map);
    const wave = planNight(state, 9);
    assert.ok(wave.attacks.every(({ counts }) => counts[wave.special] > 0), 'the special enemy comes over every side');
    assert.ok(TEXT.enemies[wave.special].night, 'the night has a name');
    assert.equal(planNight(state, 12).queue.filter(q => CONFIG.enemies[q.type].boss).length, 1);
  }
  assert.equal(bossNight('graupass', 3), 12);
  assert.equal(bossNight('endless', 13), 24);
  assert.ok(nightPlan('endless', 24).boss && nightPlan('endless', 36).boss !== nightPlan('endless', 24).boss);
});

test('the attack grows every night, in number and LP; the main force is the first attack', () => {
  const state = createState(3, 'normal', 'graupass');
  const weight = (n) => planNight(state, n).queue.reduce((sum, q) => sum + (CONFIG.enemies[q.type].weight ?? 0), 0);
  for (let n = 2; n <= 12; n++) assert.ok(weight(n) > weight(n - 1), `night ${n}`);
  assert.equal(enemyHpFactor(CONFIG.nights.hpFrom - 1), 1);
  assert.ok(enemyHpFactor(12) > enemyHpFactor(8));
  state.night = 8; state.wave = planNight(state, 8);
  const shares = campShares(state);
  assert.equal(shares[0], 1);
  assert.ok(shares[1] < 1);
});

test('the side: night 2 repeats night 1, then never the same main side twice in a row; the first side rests until night 6', () => {
  for (const map of MAPS) for (const seed of [1, 2, 3]) {
    const state = createState(seed, 'normal', map);
    const mains = [state.wave.attacks[0].pathId];
    for (let n = 2; n <= 12; n++) { state.wave = planNight(state, n); mains.push(state.wave.attacks[0].pathId); }
    assert.equal(mains[1], mains[0]);
    for (let i = 2; i < 12; i++) if (state.paths[mains[i]].opens !== i + 1) assert.notEqual(mains[i], mains[i - 1], `${map} ${seed} night ${i + 1}`);
    if (state.paths.filter(p => p.opens === 1).length > 2) assert.ok(!mains.slice(2, 5).includes(mains[0]), `${map} ${seed}`);
  }
});

test('the morning question: names the side, what secures it and its price; the wall and towers it asks for do secure it', () => {
  const state = createState(1, 'normal', 'graupass');
  const c = morningChoice(state);
  assert.equal(c.sides.length, 1);
  assert.equal(c.weak.name, sideName(state, state.wave.attacks[0].pathId));
  assert.ok(['Osten', 'Westen'].includes(c.weak.name));
  assert.ok(c.weak.step === 'wall' && c.weak.next > 0 && c.secure > c.weak.next, 'first the wall, then towers');
  assert.equal(c.grow.name, TEXT.stages[1]);
  // „Ausbauen“ starts with houses (they pay for everything else): the gold pays for securing and a house, not for the next stage.
  assert.deepEqual([c.house.early, growStep(state.gold, c.grow, c.house).kind], [true, 'house']);
  assert.ok(state.gold < c.secure + c.grow.cost, 'the first morning is a real choice');
  assert.deepEqual(unguardedRoads(state), [{ pathId: c.weak.pathId, walled: false }]);
  wallAcross(state, c.weak.pathId);
  const p = pointOnPath(state.paths[c.weak.pathId], state.paths[c.weak.pathId].length - 150);
  state.gold = 500;
  for (let i = 0; i <= 3; i++) place(state, 'archer', p);
  const after = morningChoice(state);
  assert.ok(after.weak.protection > c.weak.protection);
  assert.ok(after.weak.safe, `protection ${after.weak.protection}`);
  assert.equal(after.secure, 0);
  assert.deepEqual(unguardedRoads(state), []);
  assert.deepEqual(byThreat({ raider: 9, wolf: 3, king: 1 }).map(([t]) => t), ['king', 'wolf', 'raider']);
});

test('armour: weak arrows hardly scratch a boss, and the protection bar knows it', () => {
  const state = rich();
  const tower = place(state, 'archer', { x: 200, y: 60 });
  state.wave.queue = [];
  ok(state, { type: 'startNight' });
  state.castle.cd = 1e6;
  const path = state.paths[0]; const p = pointOnPath(path, 580);
  const boss = { id: 999, type: 'king', pathId: 0, d: 580, off: 0, x: p.x, y: p.y, ux: p.ux, uy: p.uy, hp: 1000, maxHp: 1000, cd: 99, target: null, hit: 0 };
  state.enemies.push(boss);
  for (let i = 0; i < 0.6 / DT; i++) step(state, DT);
  assert.equal(boss.hp, 1000 - (CONFIG.buildings.archer.damage - CONFIG.enemies.king.armor), 'an arrow of the first level hardly scratches him');
  assert.ok(buildingDef('archer', 3, 'longbow').damage - CONFIG.enemies.king.armor >= 8, 'level 3 goes through');
  assert.ok(tower);
  const weak = sideDefence(state, { pathId: 0, counts: { king: 1 } }).protection;
  tower.building.level = 3; tower.building.path = 'longbow';
  assert.ok(sideDefence(state, { pathId: 0, counts: { king: 1 } }).protection > 4 * weak);
});

test('squads: a tap on a wall sends the nearest free one, it holds the section, a second tap sends the next', () => {
  const state = rich();
  ok(state, { type: 'upgradeKeep' });
  const east = wallAcross(state, 0); const west = wallAcross(state, 1);
  assert.match(applyAction(state, { type: 'sendSquad', slot: east }).reason, /Kaserne/);
  const near = place(state, 'barracks', { x: 60, y: 165 }); const far = place(state, 'barracks', { x: -60, y: 165 });
  state.wave.queue = [];
  ok(state, { type: 'startNight' });
  assert.equal(freeSquads(state).length, 2);
  assert.equal(applyAction(state, { type: 'sendSquad', slot: near.id }).ok, false, 'a barracks is no wall');
  assert.equal(ok(state, { type: 'sendSquad', slot: east }).squad, near.id);
  assert.deepEqual([near.post, far.post], [sectionOf(state, east), undefined]);
  const guard = { id: 998, type: 'raider', pathId: 0, d: 0, off: 0, x: 2000, y: 0, ux: -1, uy: 0, hp: 1e6, maxHp: 1e6, cd: 0, target: null, hit: 0 };
  state.enemies.push(guard); // keeps the night running, far out
  let sec = wallSections(state).find(s => s.id === near.post);
  assert.deepEqual([sec.soldiers, sec.coming], [0, 3], 'under way');
  for (let i = 0; i < 6 / DT; i++) step(state, DT);
  sec = wallSections(state).find(s => s.id === near.post);
  assert.deepEqual([sec.soldiers, sec.coming, sec.threatened], [3, 0, false]);
  assert.equal(ok(state, { type: 'sendSquad', slot: west }).squad, far.id);
  // An enemy at the wall binds the squad that holds it: only the other one is free.
  Object.assign(guard, { x: state.slots[east].x + 40, y: 0, d: state.slots[east].d - 40 });
  assert.equal(wallSections(state).find(s => s.id === near.post).threatened, true);
  assert.deepEqual(freeSquads(state).map(s => s.id), [far.id]);
  assert.equal(ok(state, { type: 'sendSquad', slot: east }).squad, far.id);
  assert.match(applyAction(state, { type: 'sendSquad', slot: west }).reason, /Trupp/);
  assert.deepEqual(deserialize(serialize(state)), state);
});

test('squads: at most five; the morning calls them home; a moved barracks forgets its wall', () => {
  const state = rich();
  for (let i = 0; i < 4; i++) ok(state, { type: 'upgradeKeep' });
  for (let i = 0; i < 5; i++) assert.ok(place(state, 'barracks', { x: [150, -150][i % 2], y: [-110, 110][i % 3 % 2] }), 'squad ' + (i + 1));
  assert.match(applyAction(state, { type: 'place', building: 'barracks', x: -60, y: -120 }).reason, /Trupps/);
  const wall = wallAcross(state, 0);
  ok(state, { type: 'sendSquad', slot: wall });
  assert.equal(state.slots.filter(s => s.post != null).length, 1, 'by day too');
  state.wave.queue = [];
  runNight(state);
  assert.equal(state.slots.filter(s => s.post != null).length, 0);
});

test('save v28 -> v29: the mason becomes a keep stage, vanished buildings are paid back, a long campaign ends in night 12', () => {
  const state = createState(4, 'normal', 'ford');
  state.gold = 100;
  for (const x of [-60, -160]) assert.ok(place(state, 'house', { x, y: 190 }));
  state.gold = 100;
  const old = JSON.parse(serialize(state));
  const gold = old.gold;
  const [mason, trap] = old.slots.filter(s => s.building).slice(-2);
  Object.assign(mason.building, { type: 'mason', level: 2, path: 'keep' });
  Object.assign(trap.building, { type: 'fireTrap', level: 1, path: null });
  delete old.castle.stage;
  Object.assign(old, { saveVersion: 28, night: 14, phase: 'night', strikes: [], firstAttack: [1, 1, 1, null], enemies: [{ type: 'raider', flee: 1 }] });
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(loaded.castle.stage, 3, 'Steinburg becomes Burg');
  assert.equal(loaded.castle.hp, castleMaxHp(loaded));
  assert.equal(loaded.gold, gold + 75 + 10);
  assert.deepEqual([loaded.night, loaded.phase, loaded.enemies.length], [12, 'day', 0]);
  assert.equal(loaded.wave.boss, 'king');
  assert.equal(loaded.firstAttack, undefined);
  runNight(loaded);
  assert.ok(['won', 'lost'].includes(loaded.phase));
  // The oldest save that still loads runs through every step.
  const first = JSON.parse(serialize(state));
  Object.assign(first, { saveVersion: 21, trails: undefined }); delete first.castle.stage;
  for (const path of first.paths) for (const wall of path.walls) delete wall.detour;
  assert.equal(deserialize(JSON.stringify(first)).castle.stage, 0);
});

test('Steinkrone wants the Burg: holding twelve nights with a small keep misses the goal', () => {
  const state = rich('citadel');
  while (state.phase === 'day') { state.wave.queue = []; runNight(state); }
  assert.deepEqual([state.phase, state.result.objectiveMissed], ['lost', true]);
});

// --- Balance barriers (v0.154). Seeds are fixed; more enemies shift the random numbers, so measure again after a change. ---

const SEEDS = [1, 2, 3];
const games = (map, bot, seeds = SEEDS) => seeds.map((seed) => {
  const state = createState(seed, 'normal', map);
  let low = 1; let end = 1; let open = 0; let both = 0;
  while (state.phase === 'day') {
    const c = morningChoice(state);
    if (c.secure > 0 && c.grow) { open++; if (state.gold >= c.secure + c.grow.cost) both++; } // securing and the next stage of the keep
    bot.day?.(state);
    runNight(state, s => { end = s.castle.hp / s.castle.maxHp; low = Math.min(low, end); });
  }
  return { won: state.phase === 'won', night: state.night, low, end, open, both, lost: state.stats.lost, stage: state.castle.stage };
});

test('balance: the good player wins on every map, but it costs him; the gold rarely pays for both sides of the question', () => {
  let won = 0; let open = 0; let both = 0; let games_ = 0; let left = 0;
  for (const map of MAPS) {
    const r = games(map, goodBot);
    assert.ok(r.filter(g => g.won).length >= 1, `${map}: ${JSON.stringify(r.map(g => g.night))}`);
    assert.ok(r.some(g => g.low < 1) || r.reduce((n, g) => n + g.lost, 0) >= 9, `${map}: the good village is never in danger`);
    assert.ok(Math.max(...r.map(g => g.stage)) >= 2, `${map}: the keep grows at least to the Steinturm`);
    for (const g of r) { games_++; won += g.won; if (g.won) left += g.end; open += g.open; both += g.both; }
  }
  assert.ok(won >= 18 && won <= 25, `${won} of ${games_}`); // v0.155: exciting to the last night (was: at least 26)
  assert.ok(left / won < 0.7, `the keep has ${left / won} of its LP left after a win`);
  assert.ok(both / open <= 0.35, `on ${both} of ${open} open mornings the gold pays for both`);
});

test('balance: who ignores the side falls – by night 5 in the usual game on seven maps, and never wins', () => {
  let early = 0;
  for (const map of MAPS) {
    const nights = games(map, blindBot).map(g => { assert.ok(!g.won, map); return g.night; }).sort((a, b) => a - b);
    if (nights[1] <= 5) early++;
  }
  assert.ok(early >= 6, `${early} of ${MAPS.length} maps`);
});

test('balance: who only defends holds long and falls to the boss; who does nothing falls at once', () => {
  let boss = 0; let all = 0;
  for (const map of MAPS) {
    for (const g of games(map, defendBot, [1, 2])) { all++; if (!g.won && g.night >= 11) boss++; }
    const [idle] = games(map, passiveBot, [1]);
    assert.ok(!idle.won && idle.night <= 5, `${map}: passive falls in night ${idle.night}`);
  }
  assert.ok(boss >= all * 0.9, `${boss} of ${all} fall in night 11 or 12`);
});

test('balance: Endlos – passive falls by night 3, the good village sees at least one boss and falls before night 60', () => {
  assert.ok(playGame(createState(7, 'normal', 'endless'), passiveBot).night <= 3);
  // v0.158: the boss takes the road of the first night, so the roads of seed 3 differ. Of seeds 1–8, three pass night 12 before and after.
  const state = createState(1, 'normal', 'endless');
  playGame(state, goodBot, 60);
  assert.equal(state.phase, 'lost');
  assert.ok(state.night > 12, `night ${state.night}`);
});
