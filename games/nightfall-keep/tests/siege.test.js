// Long maps: the second act (siege) after the hand-made nights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { planNight, siegeInfo, waveDef } from '../src/sim/waves.js';
import { buildingNight, lastNight, lessonFor } from '../src/sim/campaign.js';
import { deserialize } from '../src/sim/save-format.js';
import { playGame, runNight, villageBot } from './helpers.js';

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
  assert.deepEqual(siegeInfo('frost', waves.length + 2), { grow: Math.round(200 * siege.ramp), boss: nights });
  assert.equal(siegeInfo('short', 5), null);
});

test('a new road of the second act: quiet before its night, attacked on its night, announced by its own card', () => {
  const state = createState(3, 'normal', 'frost');
  const road = state.paths.find(p => p.opens > 1);
  assert.equal(road.name, 'Gletscherweg');
  for (let n = 1; n < road.opens; n++) assert.ok(planNight(state, n).attacks.every(a => a.pathId !== road.id), `night ${n}`);
  assert.ok(planNight(state, road.opens).attacks.some(a => a.pathId === road.id));
  state.night = road.opens;
  const card = lessonFor(state);
  assert.equal(card.pathId, road.id);
  assert.match(card.title, /Gletscherweg/);
  // The card is not a Kronland lesson: the palisade stays open from night 1 on this map.
  assert.equal(buildingNight(state, 'palisade'), 1);
  state.night = road.opens - 1;
  assert.equal(lessonFor(state), null);
});

test('save v24 -> v25: the roads learn their first night, and the new road comes in', () => {
  const state = createState(3, 'normal', 'frost');
  const old = { ...state, saveVersion: 24, paths: state.paths.slice(0, 3).map(({ opens, ...p }) => p) };
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.paths.length, 4);
  assert.deepEqual(loaded.paths.map(p => p.opens), [1, 1, 1, CONFIG.campaigns.frost.terrain.roads[3].opens]);
});

test('NK-095: a new road sends only a vanguard on its first night and no boss, the full force from the next night', () => {
  const size = (wave, id) => Object.values(wave.attacks.find(a => a.pathId === id)?.counts ?? {}).reduce((s, c) => s + c, 0);
  for (const map of ['ford', 'moor', 'frost', 'heath', 'deepwood']) {
    const state = createState(1, 'normal', map);
    const road = state.paths.find(p => p.opens > 1);
    const first = planNight(state, road.opens);
    const old = first.attacks.find(a => a.pathId !== road.id).pathId;
    assert.ok(size(first, road.id) <= Math.ceil(size(first, old) * CONFIG.nights.newRoadShare) + 2, `${map}: vanguard ${size(first, road.id)} vs ${size(first, old)}`);
    assert.ok(size(first, road.id) < size(first, old), map);
    const bossNight = Number(Object.keys(CONFIG.campaigns[map].siege.bosses ?? {})[0]);
    if (bossNight) {
      const s2 = createState(1, 'normal', map);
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
