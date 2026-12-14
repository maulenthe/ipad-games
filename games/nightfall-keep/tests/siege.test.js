// Long maps: the second act (siege) after the hand-made nights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { isVanguard, planNight, siegeInfo, waveDef } from '../src/sim/waves.js';
import { raidHit } from '../src/sim/night-report.js';
import { buildingNight, lastNight, lessonFor, lessonSpots } from '../src/sim/campaign.js';
import { deserialize } from '../src/sim/save-format.js';
import { greedyBot, place, playGame, runNight, villageBot } from './helpers.js';
import { dropLoot, lootCap, lootLeft, plunderSummary, plunderTarget, plunderTargets, takeLoot } from '../src/sim/plunder.js';
import { pointOnPath } from '../src/sim/map.js';

const total = (def) => def.groups.reduce((sum, g) => sum + g.count, 0);

test('the maps are long: the first map has at least 10 nights, the later maps 14 to 20', () => {
  const nights = CONFIG.campaignOrder.map(id => lastNight(createState(1, 'normal', id)));
  assert.ok(nights[0] >= 10 && nights[1] >= 10, nights.join(','));
  for (const n of nights.slice(2)) assert.ok(n >= 14 && n <= 20, nights.join(','));
  assert.equal(nights.at(-1), 20);
});

test('every map with its own nights has a second act that reaches its last night', () => {
  for (const id of CONFIG.campaignOrder) {
    const map = CONFIG.campaigns[id];
    if (!map.waves) continue;
    assert.ok(map.siege, id);
    for (let n = 1; n <= map.nights; n++) assert.ok(waveDef(n, id).groups.length > 0, `${id} ${n}`);
  }
});

test('the siege grows: the same base night comes back with more enemies', () => {
  const { waves, siege } = CONFIG.campaigns.cliff;
  const first = waves.length + 1, again = first + siege.cycle;
  assert.deepEqual(waveDef(first, 'cliff').groups[0].type, waveDef(again, 'cliff').groups[0].type);
  assert.ok(total(waveDef(again, 'cliff')) > total(waveDef(first, 'cliff')));
});

test('new enemy types join the siege from their night, and the bosses come on their night', () => {
  const { siege, nights } = CONFIG.campaigns.frost;
  const ram = siege.joins.find(j => j.type === 'ram');
  const types = (n) => waveDef(n, 'frost').groups.map(g => g.type);
  assert.ok(!types(ram.night - 1).includes('ram'));
  assert.ok(types(ram.night).includes('ram'));
  for (let n = 1; n < nights; n++) assert.equal(waveDef(n, 'frost').boss, undefined, `night ${n}`);
  assert.equal(waveDef(nights, 'frost').boss, 'king');
  // The planned night sends the boss and the new type for real.
  const state = createState(3, 'normal', 'frost');
  state.night = nights;
  const plan = planNight(state, nights);
  assert.ok(plan.queue.some(e => e.type === 'king'));
  assert.ok(plan.queue.some(e => e.type === 'ram'));
});

test('the finale attacks over all four roads in the siege', () => {
  const state = createState(7, 'normal', 'summit');
  const n = CONFIG.campaigns.summit.waves.length + 1;
  assert.equal(planNight(state, n).attacks.length, 4);
});

test('the HUD names the siege: growth in percent and the next boss night, nothing before the siege', () => {
  const { waves, siege, nights } = CONFIG.campaigns.frost;
  assert.equal(siegeInfo('frost', waves.length), null);
  assert.deepEqual(siegeInfo('frost', waves.length + 2), { grow: Math.round(200 * siege.ramp), hp: Math.round(200 * (siege.hp ?? 0)), boss: nights });
  assert.equal(siegeInfo('short', 5), null);
});

test('a new road of the second act: quiet before its night, attacked on its night, announced by its own card', () => {
  const state = createState(3, 'normal', 'frost');
  const road = state.paths.find(p => p.opens > 1);
  assert.equal(road.name, 'Eispfad');
  for (let n = 1; n < road.opens; n++) assert.ok(planNight(state, n).attacks.every(a => a.pathId !== road.id), `night ${n}`);
  assert.ok(planNight(state, road.opens).attacks.some(a => a.pathId === road.id));
  state.night = road.opens;
  const card = lessonFor(state);
  assert.equal(card.pathId, road.id);
  assert.match(card.title, /Das Eis trägt: Eispfad/);
  assert.match(card.text, /über das Eis, ohne Brücke/);
  // The card is not a Kronland lesson: the palisade stays open from night 1 on this map.
  assert.equal(buildingNight(state, 'palisade'), 1);
  state.night = road.opens - 1;
  assert.equal(lessonFor(state), null);
});

test('QA 14.12.: the Eispfad card names the spots to keep free – the ice crossing on the brook and the road entrance', async () => {
  const { distToPolyline } = await import('../src/sim/terrain.js');
  const state = createState(3, 'normal', 'frost');
  const road = state.paths.find(p => p.opens > 1);
  state.night = road.opens;
  const spots = lessonSpots(state, lessonFor(state));
  const { river } = CONFIG.campaigns.frost.terrain;
  assert.ok(spots.length >= 2);
  assert.ok(distToPolyline(river.pts, spots[0].x, spots[0].y) < 4, 'first spot lies on the ice');
  const entrance = spots.at(-1);
  assert.ok(road.pts.some((q, i) => i && distToPolyline([[road.pts[i - 1].x, road.pts[i - 1].y], [q.x, q.y]], entrance.x, entrance.y) < 1), 'last spot lies on the road');
  // A Kronland lesson (no road) keeps the camera where it is.
  const kron = createState(3, 'normal', 'short');
  kron.night = 2;
  const lesson = lessonFor(kron);
  assert.deepEqual(lessonSpots(kron, lesson), []);
});

test('save v24 -> v25: the roads learn their first night, and the new road comes in', () => {
  const state = createState(3, 'normal', 'frost');
  const old = { ...state, saveVersion: 24, paths: state.paths.slice(0, 3).map(({ opens, ...p }) => p) };
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.paths.length, 4);
  assert.deepEqual(loaded.paths.map(p => p.opens), [1, 1, 1, CONFIG.campaigns.frost.terrain.roads[3].opens]);
});

/** Every road that is open from the start has been attacked before (as after a few nights). */
const known = (state) => { state.firstAttack = state.paths.map(p => (p.opens === 1 ? 1 : null)); return state; };
const size = (wave, id) => Object.values(wave.attacks.find(a => a.pathId === id)?.counts ?? {}).reduce((s, c) => s + c, 0);

test('NK-097: the first attack over any road after night 1 is a vanguard without a boss; the second attack is full', () => {
  // Frostmark seed 11: night 3 is the first attack over Schneefeld (two ogre groups used to end the game here).
  const state = createState(11, 'normal', 'frost');
  let wave, full;
  for (let n = 2; n <= 3; n++) wave = planNight(state, n);
  const fresh = state.paths.find(p => p.opens === 1 && state.firstAttack[p.id] === 3);
  assert.ok(fresh, `a road first attacked in night 3: ${state.firstAttack}`);
  assert.ok(isVanguard(state, fresh.id, 3) && !isVanguard(state, fresh.id, 4));
  const again = known(createState(11, 'normal', 'frost'));
  for (let n = 2; n <= 3; n++) full = planNight(again, n);
  assert.ok(size(wave, fresh.id) > 0 && size(wave, fresh.id) < size(full, fresh.id), `${size(wave, fresh.id)} vs ${size(full, fresh.id)}`);
  // Night 1 is never a vanguard, and a boss never comes with one.
  assert.ok(!isVanguard(createState(11, 'normal', 'frost'), 0, 1));
  const boss = createState(5, 'normal', 'frost');
  const bossNight = Number(Object.keys(CONFIG.campaigns.frost.siege.bosses)[0]);
  const plan = planNight(boss, bossNight);
  const bossAt = plan.queue.find(q => CONFIG.enemies[q.type].boss).pathId;
  assert.ok(!isVanguard(boss, bossAt, bossNight) || plan.attacks.every(a => isVanguard(boss, a.pathId, bossNight)));
});

test('save v25 -> v26: roads open before tonight count as known, a road that opens tonight keeps its vanguard', () => {
  const state = createState(3, 'normal', 'frost');
  const road = state.paths.find(p => p.opens > 1);
  const { firstAttack, ...rest } = state;
  const loaded = deserialize(JSON.stringify({ ...rest, saveVersion: 25, night: road.opens }));
  assert.deepEqual(loaded.firstAttack, state.paths.map(p => (p === road ? road.opens : 1)));
  assert.ok(isVanguard(loaded, road.id) && !isVanguard(loaded, 0));
  const early = deserialize(JSON.stringify({ ...rest, saveVersion: 25, night: 2 }));
  assert.equal(early.firstAttack[road.id], null);
});

test('NK-095: a new road sends only a vanguard on its first night and no boss, the full force from the next night', () => {
  for (const map of ['ford', 'moor', 'frost', 'heath', 'deepwood']) {
    const state = known(createState(1, 'normal', map));
    const road = state.paths.find(p => p.opens > 1);
    const first = planNight(state, road.opens);
    const old = first.attacks.find(a => a.pathId !== road.id).pathId;
    assert.ok(size(first, road.id) <= Math.ceil(size(first, old) * CONFIG.nights.newRoadShare) + 2, `${map}: vanguard ${size(first, road.id)} vs ${size(first, old)}`);
    assert.ok(size(first, road.id) < size(first, old), map);
    const bossNight = Number(Object.keys(CONFIG.campaigns[map].siege.bosses ?? {})[0]);
    if (bossNight) {
      const s2 = known(createState(1, 'normal', map));
      s2.paths.find(p => p.id === road.id).opens = bossNight; // a boss night that is also the first night of the road
      const boss = waveDef(bossNight, map).boss;
      assert.ok(planNight(s2, bossNight).queue.some(q => q.type === boss && q.pathId !== road.id), `${map}: boss comes over an old road`);
    }
    const next = planNight(state, road.opens + 1);
    if (next.attacks.some(a => a.pathId === road.id)) assert.ok(size(next, road.id) >= size(first, road.id), map);
    state.night = road.opens;
    assert.match(lessonFor(state).text, /Vorhut/);
  }
});

test('QA 09.12.: the morning after the vanguard names its road, what it did, and how many come tomorrow', () => {
  const state = createState(1, 'normal', 'ford');
  const road = state.paths.find(p => p.opens > 1);
  playGame(state, villageBot, road.opens - 2);
  assert.equal(state.phase, 'day');
  assert.equal(state.report.vanguard, null, 'an ordinary night has no vanguard line');
  villageBot.day(state);
  runNight(state);
  // The vanguard night: nothing built on the new road.
  const sent = Object.values(state.wave.attacks.find(a => a.pathId === road.id).counts).reduce((a, b) => a + b, 0);
  runNight(state);
  const v = state.report.vanguard;
  assert.equal(v.name, road.name);
  assert.equal(v.enemies, sent);
  assert.ok(v.keep >= 0 && v.buildings >= 0);
  const next = state.wave.attacks.find(a => a.pathId === road.id);
  assert.equal(v.tomorrow, next ? Object.values(next.counts).reduce((a, b) => a + b, 0) : 0);
  assert.ok(!next || v.tomorrow > v.enemies, 'tomorrow comes the full force');
});

test('QA 09.12.: the vanguard comes after the main force and never takes the keep below half; then it flees', () => {
  const state = createState(11, 'normal', 'frost');
  for (let n = 2; n <= 3; n++) state.wave = planNight(state, n);
  const fresh = state.wave.attacks.find(a => isVanguard(state, a.pathId, 3)).pathId;
  const first = (id) => Math.min(...state.wave.queue.filter(q => q.pathId === id).map(q => q.t));
  const other = state.wave.attacks.find(a => a.pathId !== fresh).pathId;
  assert.equal(first(fresh) - first(other), CONFIG.nights.vanguardDelay);
  // The raid: hits up to half of the keep, the hit at the mark is cut and the vanguard flees.
  state.night = 3;
  const half = (1 - CONFIG.nights.vanguardRaid) * state.castle.maxHp;
  state.castle.hp = half + 5;
  assert.equal(raidHit(state, fresh, 14), 5);
  assert.deepEqual(state.nightReport.retreated, [fresh]);
  state.castle.hp = half;
  assert.equal(raidHit(state, fresh, 14), 0);
  assert.equal(raidHit(state, other, 14), 14, 'a road attacked before hits in full');
});

test('QA 10.12.: the vanguard plunders houses near its road; each raider takes one sack, the loot is missing in the morning', () => {
  const state = createState(11, 'normal', 'frost');
  playGame(state, villageBot, 2);
  const attack = state.wave.attacks.find(a => isVanguard(state, a.pathId));
  const known = state.wave.attacks.find(a => !isVanguard(state, a.pathId));
  assert.deepEqual(plunderTargets(state, known.pathId), [], 'a known road sends no plunderers');
  const path = state.paths[attack.pathId];
  const houses = [250, 330, 420].map(d => {
    const p = pointOnPath(path, path.length - d);
    return place(state, 'house', { x: p.x + 60, y: p.y });
  });
  const targets = plunderTargets(state, attack.pathId);
  for (const h of houses) assert.ok(targets.includes(h), 'the day shows every house the vanguard can reach');
  const before = state.gold;
  runNight(state);
  const { plunder, income, vanguard } = state.report;
  assert.ok(plunder.gold > 0 && plunder.buildings >= 2, JSON.stringify(plunder));
  assert.equal(state.gold, Math.max(0, before + income - plunder.gold));
  assert.ok(vanguard, 'the morning report has the vanguard line for the plunder');
});

test('QA 10.12.: a building holds its morning income (a farm a fixed amount); a raider takes at most one sack of it', () => {
  const state = createState(11, 'normal', 'frost');
  const house = state.slots.find(s => s.building?.type === 'house');
  assert.equal(lootCap(house), CONFIG.buildings.house.income);
  const farm = place(state, 'farm', { x: house.x + 80, y: house.y });
  assert.equal(lootCap(farm), CONFIG.nights.vanguardLoot.farmGold);
  const raider = { pathId: 0 };
  let taken = 0;
  while (lootLeft(state, house) > 0) {
    const gold = takeLoot(state, raider, house);
    assert.ok(gold > 0 && gold <= CONFIG.nights.vanguardLoot.gold);
    taken += gold;
  }
  assert.equal(taken, CONFIG.buildings.house.income, 'never more than the house holds');
  assert.equal(takeLoot(state, raider, house), 0);
  assert.equal(plunderTarget(state, house.x, house.y)?.id === house.id, false, 'an empty house is no target');
});

test('QA 10.12.: a raider who falls with his sack drops it – the gold flies back and is not missing in the morning', () => {
  const state = createState(11, 'normal', 'frost');
  const house = state.slots.find(s => s.building?.type === 'house');
  const raider = { pathId: 0 };
  raider.loot = takeLoot(state, raider, house);
  dropLoot(state, raider);
  assert.equal(raider.loot, 0);
  assert.deepEqual(plunderSummary(state), { gold: 0, taken: CONFIG.nights.vanguardLoot.gold, recovered: CONFIG.nights.vanguardLoot.gold, buildings: 1, type: 'house' });

  // A whole night: every raider who grabs a sack is hit at once (fire), as by a tower on his way out.
  const night = createState(11, 'normal', 'frost');
  playGame(night, villageBot, 2);
  const path = night.paths[night.wave.attacks.find(a => isVanguard(night, a.pathId)).pathId];
  for (const d of [250, 330, 420]) {
    const p = pointOnPath(path, path.length - d);
    place(night, 'house', { x: p.x + 60, y: p.y });
  }
  const before = night.gold;
  let flewBack = false;
  runNight(night, (s) => {
    for (const e of s.enemies) if (e.loot && !e.burnTime) { e.burn = 1e6; e.burnTime = 1; }
    flewBack ||= s.fx.some(f => f.kind === 'loot' && f.back);
  });
  const { plunder, income } = night.report;
  assert.ok(plunder.recovered > 0 && plunder.recovered === plunder.taken, JSON.stringify(plunder));
  assert.equal(plunder.gold, 0);
  assert.equal(night.gold, before + income);
  assert.ok(flewBack, 'a "+5" flies back to the house');
});

test('Balance 13.12.: every night ends – a raider a float hair from its stop point still strikes (houses only, 12 nights)', () => {
  for (const map of ['short', 'deepwood']) {
    for (const seed of [1, 2, 3]) {
      const state = createState(seed, 'normal', map);
      assert.doesNotThrow(() => playGame(state, greedyBot, 12), `${map} seed ${seed}`);
    }
  }
});
