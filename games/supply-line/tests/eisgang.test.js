// Kapitel III, map 12 "Eisgang" (winter rule, 04.12.): the river is frozen – the network reaches over the ice. After
// wave 7 the ice breaks (sim/thaw.js): from then on only the bridges lead over the water (river rule of map 4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt, isUnlocked } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap, riverOn } from '../src/sim/map.js';
import { checkWaveEnd } from '../src/sim/waves.js';
import { thawAhead, iceLinks, noteThaw } from '../src/sim/thaw.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { drawIceLinks } from '../src/thawview.js';
import { netGaps, gapAlert } from '../src/netgap.js';
import { playBot } from './helpers.js';
import { PASSIVE_E, ICE_E, BRIDGE_E } from './bots-eis.js';

const ID = 'eisgang';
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
// Two depots over the ice to the ore on the far bank (the bot's way), one mine.
const overIce = (s) => { build(s, 'depot', 17, 15); build(s, 'depot', 20, 15); return build(s, 'mine', 21, 13); };

test('Eisgang is map 12: chapter III, winter, the ice breaks after wave 7; chain F waits for its card', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order[11], ID);
  assert.equal(order[10], 'frostsee');
  const def = CONFIG.maps[ID];
  assert.equal(def.biome, 'winter');
  assert.equal(getMap(ID).thaw, 7);
  const s = camp();
  assert.equal(thawAhead(s), 7);
  for (const type of ['gaswell', 'flakworks', 'flak']) {
    assert.ok(isUnlocked(s, type), type);
    assert.equal(learnBlock(s, type)?.id, 'flak');
  }
  assert.deepEqual(def.campaign.learn.find((c) => c.id === 'ice').when, { built: 'depot' });
  assert.ok(CONFIG.maps[ID].where.chainB.includes('Erz'));
});

test('before the thaw the network reaches over the ice; the thaw breaks that link, the bridges stay', () => {
  const s = camp();
  const mine = overIce(s);
  assert.ok(getNetwork(s).online(mine), 'over the ice the mine is in the network');
  const ice = iceLinks(s);
  assert.equal(ice.length, 1, 'one link over the ice');
  // The long way over the north bridge: six depots and a mine on the ore beside it.
  for (const [c, r] of [[14, 13], [14, 10], [14, 7], [15, 5], [16, 3], [19, 3]]) build(s, 'depot', c, r);
  const north = build(s, 'mine', 20, 4);
  assert.equal(iceLinks(s).length, 1, 'the bridge link does not break');
  s.wave = 6;
  assert.equal(noteThaw(s), false, 'the ice holds until wave 7 is over');
  s.wave = 7;
  const rev = s.netRev;
  assert.equal(noteThaw(s), true);
  assert.equal(s.thawed, true);
  assert.equal(s.netRev, rev + 1);
  assert.equal(s.stats.thawLinks, 1);
  assert.equal(noteThaw(s), false, 'only once');
  assert.equal(thawAhead(s), null);
  assert.deepEqual(iceLinks(s), []);
  const net = getNetwork(s);
  assert.equal(net.online(mine), false, 'the mine by the ice lost its way');
  assert.equal(net.online(north), true, 'over the bridge the north mine stays in the network');
});

test('after the thaw a mine beyond the ice is cut off without a bridge way', () => {
  const s = camp();
  const mine = overIce(s);
  s.wave = 7;
  s.phase = 'wave';
  s.spawnQueue = [];
  s.enemies = [];
  checkWaveEnd(s); // the wave ends: the ice breaks
  assert.equal(s.phase, 'build');
  assert.equal(s.thawed, true);
  assert.equal(getNetwork(s).online(mine), false, 'no way over the water');
  // The ghost depots lead to the south bridge (not to the shore across from the mine); each building counts once.
  const gaps = netGaps(s);
  const last = gaps[gaps.length - 1].spot;
  assert.ok(gaps.length >= 2 && last.row >= 20, `ghosts: ${gaps.map((g) => `${g.spot.col},${g.spot.row}`).join(' ')}`);
  assert.equal(gapAlert(gaps).n, 2, 'the depot beyond the ice and its mine');
  assert.ok(riverOn(getMap(ID), s));
  assert.equal(riverOn(getMap(ID), createState(1, ID, 'normal', 'campaign')), false, 'a new match: ice');
  assert.equal(riverOn(getMap('frostsee'), s), false, 'Frostsee has no thaw');
  assert.equal(riverOn(getMap('rostfluss')), true, 'Rostfluss keeps its river rule');
});

test('the flag survives a save; an old save without it means the ice still holds', () => {
  const s = camp();
  overIce(s);
  s.thawed = true;
  const back = deserialize(serialize(s));
  assert.equal(back.thawed, true);
  delete back.thawed;
  assert.equal(thawAhead(back), 7);
});

test('view: the link over the ice gets a dashed line and a crack mark; nothing after the thaw', () => {
  const s = camp();
  overIce(s);
  const calls = [];
  const ctx = new Proxy({}, {
    get(t, k) { return k in t ? t[k] : (...a) => calls.push(k); },
    set(t, k, v) { t[k] = v; return true; },
  });
  drawIceLinks(ctx, s, 32, 1, 0);
  assert.ok(calls.includes('setLineDash') && calls.filter((k) => k === 'arc').length === 1, 'one mark');
  calls.length = 0;
  s.thawed = true;
  drawIceLinks(ctx, s, 32, 1, 0);
  assert.equal(calls.length, 0);
});

test('bots: passive loses; the bridge way wins (20–30 min), the ice alone loses after the thaw', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  assert.equal(playBot(PASSIVE_E, opts).phase, 'lost');
  const bridge = playBot(BRIDGE_E, opts);
  assert.equal(bridge.phase, 'won', `bridge: wave ${bridge.wave}`);
  assert.ok(bridge.lives >= 10, `${bridge.lives} lives`);
  assert.ok(bridge.time >= 20 * 60 && bridge.time <= 30 * 60, `${(bridge.time / 60).toFixed(1)} min`);
  assert.ok(bridge.thawed && bridge.stats.thawLinks >= 1, 'the thaw took a link');
  assert.ok(bridge.buildings.filter((b) => b.type === 'depot').length <= CONFIG.maps[ID].campaign.challenge.n, 'third star');
  const ice = playBot(ICE_E, opts);
  assert.ok(ice.phase === 'lost' || bridge.lives - ice.lives >= 6, `ice only: ${ice.phase} W${ice.wave} ${ice.lives} ♥`);
  const easy = playBot(BRIDGE_E, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Brücke ${bridge.lives} ♥ ${(bridge.time / 60).toFixed(1)} Min. · nur Eis ${ice.phase} W${ice.wave} · Leicht ${easy.lives} ♥`);
});
