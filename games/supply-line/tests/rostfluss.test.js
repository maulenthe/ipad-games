// SL-032 map 4 "Rostfluss": the new idea is the river – carriers cross water only on bridges.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap, supplyClear, TERRAIN } from '../src/sim/map.js';
import { challengeOf, challengeText } from '../src/sim/challenge.js';
import { depotGain } from '../src/netplan.js';
import { DT, playBot } from './helpers.js';
import { PASSIVE_R, WEST_R, BRIDGE_R } from './bots-rost.js';

const K4 = 'rostfluss';
const camp = () => {
  const s = createState(1, K4, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const depots = (s) => s.buildings.filter((b) => b.type === 'depot').length;

test('Rostfluss is map 4 of the campaign: river rule, bridges, challenge "at most 4 depots"', () => {
  assert.equal(CONFIG.campaign.order[3], K4);
  const m = getMap(K4);
  assert.equal(m.bridgesOnly, true);
  assert.equal(getMap('messingkueste').bridgesOnly, false, 'the sea of map 2 keeps the old rule');
  assert.ok(m.terrain.includes(TERRAIN.bridge));
  const s = camp();
  for (const t of ['chainB', 'chainC', 'chainD']) assert.ok(s.tech[t], `${t} brought along`);
  assert.equal(challengeText(challengeOf(s)), 'Höchstens 4 Depots');
  // Ore and coal lie east of the river, the HQ west of it.
  const res = CONFIG.maps[K4].resources;
  assert.ok(m.hq.col + 2 <= 19);
  for (const k of ['ore', 'coal']) assert.ok(res[k].every(([c]) => c >= 23), `${k} on the far bank`);
});

test('river rule: the network ends at the bank, a depot at the bridge reaches the far bank', () => {
  const s = camp();
  assert.equal(supplyClear(getMap(K4), 18.5, 11.5, 21.5, 11.5), false, 'over water');
  assert.equal(supplyClear(getMap(K4), 20.5, 13.5, 23.5, 13.5), true, 'over the bridge');
  assert.equal(supplyClear(getMap('messingkueste'), 30, 11, 39, 11), true, 'no rule on other maps');
  assert.ok(build(s, 'depot', 17, 13).ok);
  assert.ok(build(s, 'depot', 18, 11).ok);
  // (21, 11) lies 3 tiles east of the depot at (18, 11) – inside the radius, but over the water.
  assert.equal(getNetwork(s).covered(21, 11), false);
  assert.match(checkPlacement(s, 'crossbow', 21, 11).reason, /Außerhalb des Netzes/);
  assert.match(checkPlacement(s, 'crossbow', 21, 13).reason, /Brücke/);
  assert.match(checkPlacement(s, 'crossbow', 19, 11).reason, /Wasser/);
  // The preview of a depot at the bridge shows the far bank as new tiles.
  const gain = depotGain(s, 'depot', 20, 13);
  assert.ok(gain.connected && gain.tiles.some(([c]) => c >= 23), 'far bank in the preview');
  assert.ok(build(s, 'depot', 20, 13).ok);
  assert.equal(getNetwork(s).covered(23, 13), true, 'over the bridge');
  assert.ok(build(s, 'depot', 23, 13).ok, 'a depot on the far bank links over the bridge');
  assert.ok(getNetwork(s).online(s.buildings.at(-1)));
  assert.ok(build(s, 'mine', 25, 12).ok);
});

test('Rostfluss: the river card opens with the first depot', () => {
  const s = camp();
  const st = CONFIG.maps[K4].campaign.learn[0];
  assert.equal(st.id, 'river');
  assert.ok(st.title && st.text && st.tip && CONFIG.buildings[st.icon]);
  step(s, DT);
  assert.ok(!s.learned.river);
  build(s, 'depot', 17, 13);
  step(s, DT);
  assert.ok(s.learned.river);
});

test('Rostfluss balance: passive and the west bank alone lose, the bridge wins in 20–30 minutes', () => {
  const passive = playBot(PASSIVE_R, { mapId: K4, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4, `passive fell at wave ${passive.wave}`);
  const west = playBot(WEST_R, { mapId: K4, rules: 'campaign', spend: true });
  assert.equal(west.phase, 'lost', 'without crossing the river the armoured waves break through');
  const bridge = playBot(BRIDGE_R, { mapId: K4, rules: 'campaign', spend: true });
  assert.equal(bridge.phase, 'won');
  const min = bridge.time / 60;
  assert.ok(min >= 20 && min <= 30, `${min.toFixed(1)} min`);
  assert.equal(bridge.challenge.broken, true, 'the main bot (5 depots) breaks the challenge');
  assert.ok(bridge.buildings.some((b) => b.type === 'mortar' && b.col >= 23), 'mortars on the far bank');
  const easy = playBot(BRIDGE_R, { mapId: K4, rules: 'campaign', spend: true, difficulty: 'easy' });
  assert.equal(easy.phase, 'won', 'Leicht holds too');
});

test('Rostfluss tips: only the chain B tip (ore and coal over the bridge)', async () => {
  const { tipCandidates } = await import('../src/hints.js');
  const s = createState(1, K4, 'normal', 'campaign');
  const ids = tipCandidates(s).map((t) => t.id).join();
  assert.match(ids, /chainB/);
  assert.doesNotMatch(ids, /chain[CD]/);
});

test('river rule: a pier of the enemy path is no bridge for carriers', () => {
  const m = getMap(K4);
  assert.equal(m.terrainAt(19, 9), TERRAIN.path);
  assert.equal(m.wetAt(19, 9), true);
  assert.equal(supplyClear(m, 17.5, 9.5, 22.5, 9.5), false, 'along the pier on row 9');
  assert.equal(m.wetAt(21, 13), false, 'the bridge is dry');
});

// Balance 2026-12-01: a real trade-off – without the south depot (23,16) and its 3 towers the bridge holds 4 depots and still wins.
const drop = (list, keys) => list.filter((o) => !keys.some((k) => o[0] === k[0] && o[1] === k[1] && o[2] === k[2]));
const LEAN_R = drop(BRIDGE_R, [['depot', 23, 16], ['mortar', 25, 17], ['crossbow', 24, 17], ['mortar', 26, 16]]);

test('Rostfluss: the challenge star is reachable with 4 depots and costs lives', () => {
  const lean = playBot(LEAN_R, { mapId: K4, rules: 'campaign', spend: true });
  assert.equal(lean.phase, 'won');
  assert.equal(lean.challenge.broken, false);
  assert.equal(depots(lean), 4);
  const wide = playBot(BRIDGE_R, { mapId: K4, rules: 'campaign', spend: true });
  assert.ok(wide.lives > lean.lives, `the challenge costs lives: ${wide.lives} > ${lean.lives}`);
});
