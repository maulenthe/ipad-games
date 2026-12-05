// Kapitel III, map 15 "Polarnacht" (finale, 05.12., no new rule): two fronts (map 5, map 10) on both banks of a frozen
// fjord (map 12), the HQ in the north with coal, a Vorposten (map 9) in the south with the ore. Iron needs both banks:
// over the ice until wave 8, then only over the bridge in the east.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap } from '../src/sim/map.js';
import { thawAhead, iceLinks, noteThaw } from '../src/sim/thaw.js';
import { mapFields } from '../src/sim/fields.js';
import { EN } from '../src/lang/en.js';
import { checkWaveEnd } from '../src/sim/waves.js';
import { netGaps, gapAlert, gapText, gapFor } from '../src/netgap.js';
import { abandonOffer } from '../src/sim/actions.js';
import { playBot } from './helpers.js';
import { PASSIVE_P, ICE_P, ALONE_P, BRIDGE_P } from './bots-polar.js';

const ID = 'polarnacht';
const camp = () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 9999;
  return s;
};
const build = (s, building, col, row) => {
  const r = applyAction(s, { type: 'build', building, col, row });
  assert.ok(r.ok, `${building} @${col},${row}: ${r.reason}`);
  return buildingAt(s, col, row);
};

test('Polarnacht is map 15, the finale of chapter III: winter, two fronts, a Vorposten, the ice breaks after wave 8', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order.length, 15);
  assert.equal(order[14], ID);
  assert.equal(order[13], 'nordlager');
  const def = CONFIG.maps[ID];
  assert.equal(def.biome, 'winter');
  const map = getMap(ID);
  assert.equal(map.routes.length, 2, 'two fronts');
  assert.equal(map.thaw, 8);
  const s = camp();
  assert.equal(thawAhead(s), 8);
  const hqs = s.buildings.filter((b) => b.type === 'hq');
  assert.equal(hqs.length, 2, 'HQ and Vorposten');
  assert.ok(hqs.find((b) => !b.outpost).row < 11 && hqs.find((b) => b.outpost).row > 12, 'one camp on each bank');
  for (const type of ['gaswell', 'flakworks', 'flak']) assert.equal(learnBlock(s, type)?.id, 'flak', type);
  assert.deepEqual(def.campaign.learn.map((c) => c.id), ['fjord', 'flak']);
  assert.equal(def.campaign.challenge.kind, 'maxGateLeak');
  const en = EN.config.maps[ID];
  assert.equal(en.name, 'Polar Night');
  assert.equal(en.campaign.learn.length, def.campaign.learn.length, 'every card in English');
  for (const key of Object.keys(def.where)) assert.ok(en.where[key], `where.${key} in English`);
  assert.equal(en.piers.length, def.piers.length);
});

test('ore only on the south bank, coal on both; the inner lanes run along the fjord', () => {
  const map = getMap(ID);
  const rows = (kind) => mapFields(map).filter((f) => f.kind === kind).map((f) => Math.floor([...f.tiles][0] / map.cols));
  assert.ok(rows('ore').length && rows('ore').every((r) => r > 12), 'ore south of the fjord');
  assert.ok(rows('coal').some((r) => r < 11) && rows('coal').some((r) => r > 12), 'coal on both banks');
  for (let c = 0; c < map.cols; c++) {
    if (c === 27 || c === 28) continue;
    assert.ok(map.wetAt(c, 11) && map.wetAt(c, 12), `fjord at column ${c}`);
  }
  assert.ok(!map.wetAt(27, 11) && !map.wetAt(28, 12), 'the bridge');
});

test('over the ice two depots reach the ore; the thaw breaks that link, the bridge way stays', () => {
  const s = camp();
  build(s, 'depot', 21, 10);
  const iceDepot = build(s, 'depot', 21, 13);
  const mine = build(s, 'mine', 24, 13);
  const [hq] = s.buildings.filter((b) => b.type === 'hq' && !b.outpost);
  assert.ok(getNetwork(s).online(mine), 'over the ice the mine is in the network');
  assert.equal(iceLinks(s).length, 1, 'one link over the ice');
  // The bridge way: two depots along the north shore and one on the south end of the bridge.
  for (const [c, r] of [[24, 10], [27, 10], [27, 13]]) build(s, 'depot', c, r);
  assert.equal(iceLinks(s).length, 1, 'the bridge link does not break');
  s.wave = 7;
  assert.equal(noteThaw(s), false, 'the ice holds until wave 8 is over');
  s.wave = 8;
  assert.equal(noteThaw(s), true);
  const net = getNetwork(s);
  assert.ok(net.online(mine), 'over the bridge the mine stays with the HQ');
  assert.ok(net.route(hq.id, buildingAt(s, 27, 13).id), 'the bridge carries');
  assert.ok(!net.route(hq.id, iceDepot.id), 'the ice depot lost its way to the HQ');
});

test('bots: passive loses; the bridge wins (20–30 min); ice only and each bank alone lose after the thaw', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  assert.equal(playBot(PASSIVE_P, opts).phase, 'lost');
  const bridge = playBot(BRIDGE_P, opts);
  assert.equal(bridge.phase, 'won', `bridge: wave ${bridge.wave}`);
  assert.ok(bridge.lives >= 10, `${bridge.lives} lives`);
  assert.ok(bridge.time >= 20 * 60 && bridge.time <= 30 * 60, `${(bridge.time / 60).toFixed(1)} min`);
  assert.ok(bridge.thawed && bridge.stats.thawLinks >= 1, 'the thaw took a link');
  const ice = playBot(ICE_P, opts);
  assert.equal(ice.phase, 'lost', `ice only: W${ice.wave}`);
  assert.ok(ice.wave > CONFIG.maps[ID].thaw, 'the ice plan holds until the thaw');
  const alone = playBot(ALONE_P, opts);
  assert.ok(alone.phase === 'lost' || bridge.lives - alone.lives >= 6, `alone: ${alone.phase} W${alone.wave} ${alone.lives} ♥`);
  const easy = playBot(BRIDGE_P, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Brücke ${bridge.lives} ♥ ${(bridge.time / 60).toFixed(1)} Min. · nur Eis W${ice.wave} · Ufer allein ${alone.phase} W${alone.wave} · Leicht ${easy.lives} ♥`);
});

// QA 2026-12-05 (Polarnacht W8, „Depot setzen ›“ without end): after the thaw the ghost steps stay on the bank of
// the cut-off buildings (the Vorposten counts), and a depot that supplies nothing gets no ghost and no map line.
const thawedPolar = (orders) => {
  const s = camp();
  for (const [t, c, r] of orders) build(s, t, c, r);
  s.wave = 8;
  s.phase = 'wave';
  s.spawnQueue = [];
  s.enemies = [];
  checkWaveEnd(s);
  assert.equal(s.thawed, true);
  return s;
};
const ICE_WAY = [['crossbow', 18, 8], ['sawmill', 16, 7], ['boltshop', 17, 8], ['depot', 16, 6], ['depot', 21, 10],
  ['depot', 21, 13], ['mine', 24, 13]];

test('after the thaw: „Depot setzen ›“ brings the far bank back in at most 4 steps, every step closer', () => {
  const s = thawedPolar(ICE_WAY);
  assert.equal(gapAlert(netGaps(s)).text, '2 Gebäude am anderen Ufer');
  let k = 0;
  for (; k < 4; k++) {
    const g = netGaps(s).find((x) => x.kind !== 'cut' && x.spot);
    if (!g) break;
    assert.ok(g.spot.row > 12, `step ${k} on the south bank: ${g.spot.col},${g.spot.row}`);
    assert.match(gapText(g).step, /an diesem Ufer|Brücke/);
    build(s, 'depot', g.spot.col, g.spot.row);
  }
  assert.equal(gapAlert(netGaps(s)), null, `no gap left after ${k} steps`);
  for (const b of s.buildings) assert.ok(b.type === 'hq' || getNetwork(s).online(b), `${b.type} online`);
});

test('after the thaw: an ice depot that supplies nothing shows only „Ufer aufgeben“ and no map line', () => {
  // The QA way: three depots over the bridge bring the mine back; the old ice depot (21,13) stays alone.
  const s = thawedPolar([...ICE_WAY, ['depot', 24, 10], ['depot', 27, 10], ['depot', 27, 13]]);
  const ice = buildingAt(s, 21, 13);
  assert.equal(getNetwork(s).online(buildingAt(s, 24, 13)), true, 'the mine has its way again');
  assert.equal(getNetwork(s).online(ice), false);
  const gaps = netGaps(s);
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].idle, true);
  assert.equal(gaps[0].spot, null, 'no ghost depot');
  assert.equal(gapAlert(gaps), null, 'no warning line');
  const txt = gapText(gapFor(s, ice));
  assert.equal(txt.act, null);
  assert.match(txt.step, /versorgt nichts/);
  assert.equal(abandonOffer(s).n, 1, 'the panel offers to give up the bank');
});
