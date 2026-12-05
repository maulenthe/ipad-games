// Kapitel III, map 13 "Gletscher" (05.12., no new rule): the building blocks of chapters II and III meet. A glacier
// (slope, map 6) lies between the HQ and the ore. Three ways: over the ice (slow), a cableway (costly, fast) or the
// flat valley beside the path, where saboteurs (map 9) cut the links. Chain F and the flak (map 11) for the air waves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt, isUnlocked } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap } from '../src/sim/map.js';
import { advanceOnSlopes } from '../src/sim/slope.js';
import { sabotageTarget } from '../src/sim/sabotage.js';
import { crevasseOf, drawWinterStatic } from '../src/winterview.js';
import { EN } from '../src/lang/en.js';
import { THEME } from '../src/theme.js';
import { playBot } from './helpers.js';
import { PASSIVE_G, ICE_G, CABLE_G, VALLEY_G, CORNER_G } from './bots-glacier.js';

const ID = 'gletscher';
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
const firstCut = (s) => sabotageTarget(s, { type: 'saboteur', pos: 0, route: 0 });

test('Gletscher is map 13: chapter III, winter, a glacier; cableway and chain F are there, chain F waits for its card', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order[12], ID);
  assert.equal(order[11], 'eisgang');
  const def = CONFIG.maps[ID];
  assert.equal(def.biome, 'winter');
  assert.deepEqual(getMap(ID).slopes, [[18, 0, 4, 18]]);
  const s = camp();
  assert.ok(isUnlocked(s, 'cableway'), 'the cableway of map 6');
  for (const type of ['gaswell', 'flakworks', 'flak']) assert.equal(learnBlock(s, type)?.id, 'flak', type);
  const cards = def.campaign.learn;
  assert.deepEqual(cards.map((c) => c.id), ['glacier', 'flak', 'saboteur']);
  assert.equal(cards[0].slopeFlash, true, 'the glacier lights up when its card opens');
  assert.ok(def.campaign.waves.some((w) => w.add?.some(([type]) => type === 'saboteur')), 'saboteurs come');
  assert.ok(def.campaign.waves.some((w) => w.add?.some(([type]) => type === 'airship')), 'air ships come');
  const en = EN.config.maps[ID];
  assert.equal(en.name, 'Glacier');
  assert.equal(en.campaign.learn.length, cards.length, 'every card in English');
  for (const key of Object.keys(def.where)) assert.ok(en.where[key], `where.${key} in English`);
});

test('three ways to the ore: over the ice (slow), a cableway (fast) and the valley (saboteurs)', () => {
  const slopes = getMap(ID).slopes;
  const F = CONFIG.logistics.slopeFactor;
  // Over the ice: the link from (17,15) to (20,15) runs on the glacier – carriers lose 40 % of their speed there.
  assert.ok(advanceOnSlopes([17.5, 15.5, 20.5, 15.5], 0, 3, slopes, F) < 3, 'slow on the glacier');
  const ice = camp();
  for (const [c, r] of [[14, 15], [17, 15], [20, 15]]) build(ice, 'depot', c, r);
  const mineice = build(ice, 'mine', 22, 15);
  assert.ok(getNetwork(ice).online(mineice));
  assert.equal(firstCut(ice), null, 'no link over the ice is in reach of a saboteur');
  // The cableway: one building beside the HQ reaches the ore.
  const cable = camp();
  build(cable, 'depot', 12, 16);
  build(cable, 'cableway', 15, 16);
  const minecable = build(cable, 'mine', 22, 16);
  assert.ok(getNetwork(cable).online(minecable), 'the cableway reaches the ore');
  assert.equal(firstCut(cable), null, 'the cableway is out of reach');
  // The valley: flat and fast, but the links run beside the path.
  const valley = camp();
  for (const [c, r] of [[12, 16], [14, 18], [17, 18], [20, 18], [23, 18]]) build(valley, 'depot', c, r);
  const minevalley = build(valley, 'mine', 22, 16);
  assert.ok(getNetwork(valley).online(minevalley));
  const hit = firstCut(valley);
  assert.ok(hit, 'a saboteur finds a valley link');
  assert.ok(hit.link.a.row === 18 || hit.link.b.row === 18, `the link in the valley: ${hit.link.key}`);
});

test('view: the glacier gets an ice tint on every free slope tile and stable crevasses', () => {
  assert.deepEqual(crevasseOf(18, 4, 1), crevasseOf(18, 4, 1), 'stable');
  assert.equal(crevasseOf(18, 4, 0), null, 'share 0: none');
  // Count the tinted tiles: fillRect calls with and without the glacier (fences and the train draw the same).
  const count = (map) => {
    let n = 0;
    const ctx = new Proxy({}, {
      get(t, k) { return k in t ? t[k] : (...a) => { if (k === 'fillRect') n++; }; },
      set(t, k, v) { t[k] = v; return true; },
    });
    drawWinterStatic(ctx, map, 32, THEME.biomes.winter.ground);
    return n;
  };
  const map = getMap(ID);
  assert.equal(count(map) - count({ ...map, slopes: [] }), 4 * 18, 'the glacier has no path tile: 72 tinted tiles');
  const frost = getMap('frostsee');
  assert.equal(count(frost), count({ ...frost, slopes: [] }), 'no glacier on Frostsee');
});

test('bots: passive loses; every way wins (20–30 min), saboteurs cut only the valley; the third star wants one crossing', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  assert.equal(playBot(PASSIVE_G, opts).phase, 'lost');
  const n = CONFIG.maps[ID].campaign.challenge.n;
  const crossings = (s) => s.buildings.filter((b) => b.type === 'depot' || b.type === 'cableway').length;
  const ice = playBot(ICE_G, opts);
  assert.equal(ice.phase, 'won', `ice: wave ${ice.wave}`);
  assert.ok(ice.lives >= 10, `${ice.lives} lives`);
  assert.ok(ice.time >= 20 * 60 && ice.time <= 30 * 60, `${(ice.time / 60).toFixed(1)} min`);
  assert.ok(!ice.stats.cuts, 'nothing cut over the ice');
  assert.ok(crossings(ice) <= n, 'third star over the ice');
  const cable = playBot(CABLE_G, opts);
  assert.equal(cable.phase, 'won', `cableway: wave ${cable.wave}`);
  assert.ok(!cable.stats.cuts, 'nothing cut on the cableway');
  const valley = playBot(VALLEY_G, opts);
  assert.equal(valley.phase, 'won', `valley: wave ${valley.wave}`);
  assert.ok(valley.stats.cuts >= 5, `${valley.stats.cuts ?? 0} cuts in the valley`);
  assert.ok(crossings(valley) > n, 'the long valley way costs the third star');
  const easy = playBot(ICE_G, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Eis ${ice.lives} ♥ ${(ice.time / 60).toFixed(1)} Min. · Seilbahn ${cable.lives} ♥ · Tal ${valley.lives} ♥, ${valley.stats.cuts} Schnitte · Leicht ${easy.lives} ♥`);
});

test('Luftweg: flyers cut over the glacier and the tarn to row 11; the air defence belongs at the tarn', (t) => {
  const air = getMap(ID).air;
  assert.ok(air, 'the map has an air route');
  const pts = CONFIG.maps[ID].airway;
  assert.deepEqual(pts[0], CONFIG.maps[ID].path[0], 'it starts at the entrance');
  assert.deepEqual(pts.at(-1), CONFIG.maps[ID].path.at(-1), 'it ends at the exit');
  assert.ok(air.len < getMap(ID).routes[0].len * 0.7, `short cut: ${air.len.toFixed(0)} vs ${getMap(ID).routes[0].len.toFixed(0)} tiles`);
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  const ice = playBot(ICE_G, opts);
  const noAir = new Set(['gaswell', 'flakworks', 'flak']);
  const bare = playBot(ICE_G.filter((step) => !noAir.has(step[0])), opts);
  assert.ok(bare.phase === 'lost' || ice.lives - bare.lives >= 6, `with flak ${ice.lives} ♥, without ${bare.phase} ${bare.lives} ♥`);
  assert.ok((ice.stats.killsBy.flak ?? 0) >= 10, `flak kills ${ice.stats.killsBy.flak}`);
  // The old plan (towers in the corner of the lanes, flak at the HQ) does not see the air.
  const corner = playBot(CORNER_G, opts);
  assert.ok(corner.phase === 'lost' || ice.lives - corner.lives >= 6, `corner: ${corner.phase} W${corner.wave} ${corner.lives} ♥`);
  t.diagnostic(`Luftweg: Flak am See ${ice.lives} ♥ (${ice.stats.killsBy.flak} Abschüsse) · ohne Flak ${bare.phase} ${bare.lives} ♥ · alles in der Ecke ${corner.phase} W${corner.wave}`);
});
