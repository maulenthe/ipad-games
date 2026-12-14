// Kapitel III, map 12 "Eisgang" (winter rule, 04.12.): the river is frozen – the network reaches over the ice. After
// wave 7 the ice breaks (sim/thaw.js): from then on only the bridges lead over the water (river rule of map 4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt, isUnlocked } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap, riverOn } from '../src/sim/map.js';
import { checkWaveEnd } from '../src/sim/waves.js';
import { thawAhead, iceLinks, noteThaw, crackStage } from '../src/sim/thaw.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { migrate } from '../src/sim/migrate.js';
import { SAVE_VERSION } from '../src/sim/state.js';
import { drawIceLinks } from '../src/thawview.js';
import { netGaps, gapAlert, gapText, gapFor, thawChoice, gapCostsStar } from '../src/netgap.js';
import { strandedIds } from '../src/sim/thaw.js';
import { abandonOffer, refundFor } from '../src/sim/actions.js';
import { playBot } from './helpers.js';
import { PASSIVE_E, ICE_E, BRIDGE_E, CORNER_E } from './bots-eis.js';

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
// Three depots from the HQ over the ice to the ore on the west bank (the bot's way), one mine.
const overIce = (s) => { build(s, 'depot', 8, 8); build(s, 'depot', 8, 11); build(s, 'depot', 8, 14); return build(s, 'mine', 6, 16); };
// The long way: seven depots along the north edge and over the bridge to the ore on the east bank.
const NORTH_WAY = [[13, 5], [15, 3], [17, 1], [20, 1], [23, 1], [26, 1], [27, 1]];
const NORTH_MINE = [27, 3];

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
  // The long way over the bridge: seven depots and a mine on the ore beside it.
  for (const [c, r] of NORTH_WAY) build(s, 'depot', c, r);
  const north = build(s, 'mine', ...NORTH_MINE);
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
  // The ghost depots lead west to the bridge at the end of the west arm (not to the shore across from the mine);
  // each building counts once.
  const gaps = netGaps(s);
  const last = gaps[gaps.length - 1].spot;
  assert.ok(gaps.length >= 2 && last.col <= 2 && last.row <= 11, `ghosts: ${gaps.map((g) => `${g.spot.col},${g.spot.row}`).join(' ')}`);
  assert.equal(gapAlert(gaps).n, 2, 'the depot beyond the ice and its mine');
  assert.ok(riverOn(getMap(ID), s));
  assert.equal(riverOn(getMap(ID), createState(1, ID, 'normal', 'campaign')), false, 'a new match: ice');
  assert.equal(riverOn(getMap('frostsee'), s), false, 'Frostsee has no thaw');
  assert.equal(riverOn(getMap('rostfluss')), true, 'Rostfluss keeps its river rule');
});

// Own face 08.12.: with the way over the north bridge built, the network already stands on the far landmass (east bank).
// The ghosts must not start there (16 depots round the loop) but lead to the west bridge, the nearer way.
test('after the thaw the ghosts lead to the nearer bridge, even when the net already stands on the far landmass', () => {
  const s = camp();
  overIce(s);
  for (const [c, r] of NORTH_WAY) build(s, 'depot', c, r);
  s.wave = 7; s.phase = 'wave'; s.spawnQueue = []; s.enemies = [];
  checkWaveEnd(s);
  const spots = netGaps(s).map((g) => g.spot);
  assert.ok(spots.length >= 2 && spots.every((p) => p.col <= 8 && p.row >= 8), `ghosts: ${spots.map((p) => `${p.col},${p.row}`).join(' ')}`);
});

// QA 2026-12-05 (Eisgang W8, three stacked labels, the line stayed to the end): one label per chain, the cut-off
// bank is named as such, and „Ufer aufgeben“ demolishes it with refund – then the line ends.
const thawedAfterIce = () => {
  const s = camp();
  const mine = overIce(s);
  s.wave = 7;
  s.phase = 'wave';
  s.spawnQueue = [];
  s.enemies = [];
  checkWaveEnd(s);
  return { s, mine };
};

test('after the thaw: one map label for the whole chain of ghost depots, the line names the far bank', () => {
  const { s, mine } = thawedAfterIce();
  const gaps = netGaps(s);
  assert.ok(gaps.length >= 2);
  const labels = gaps.map((g) => gapText(g).label).filter(Boolean);
  assert.equal(labels.length, 1, `labels: ${labels.join(' | ')}`);
  assert.ok(gaps.every((g) => g.ashore), 'the thaw cut them off');
  const a = gapAlert(gaps);
  assert.equal(a.ashore, true);
  assert.equal(a.text, '2 Gebäude am anderen Ufer');
  assert.ok(gapText(gapFor(s, mine)).step.includes('Ufer'));
  assert.deepEqual([...strandedIds(s)].sort(), [...gaps[0].ids].sort());
  // A building far from the net on a map without thaw keeps the old texts (no bank).
  assert.equal(strandedIds(camp()).size, 0, 'before the thaw nothing is stranded');
});

test('„Ufer aufgeben“ demolishes every stranded building with refund; the gap line ends', () => {
  const { s } = thawedAfterIce();
  const lost = s.buildings.filter((b) => strandedIds(s).has(b.id));
  const offer = abandonOffer(s);
  assert.equal(offer.n, 2);
  assert.equal(offer.refund, lost.reduce((sum, b) => sum + refundFor(b, s), 0));
  const gold = s.gold;
  const r = applyAction(s, { type: 'abandon' });
  assert.ok(r.ok, r.reason);
  assert.equal(r.refund, offer.refund);
  assert.equal(s.gold, gold + offer.refund);
  assert.equal(s.buildings.filter((b) => lost.includes(b)).length, 0);
  assert.equal(gapAlert(netGaps(s)), null, 'the line ends');
  assert.equal(applyAction(s, { type: 'abandon' }).ok, false, 'nothing left to give up');
  assert.equal(applyAction(camp(), { type: 'abandon' }).ok, false, 'before the thaw: nothing');
});

// Eisgang-Entscheidungskarte (QA idea 05.12.): both ways with numbers – the way back over the bridge, or the refund.
test('thaw card: the way back counts every depot to the bridge and over it; giving up names refund and goods', () => {
  assert.equal(thawChoice(camp()), null, 'before the thaw: no card');
  const { s, mine } = thawedAfterIce();
  const c = thawChoice(s);
  const offer = abandonOffer(s);
  assert.equal(c.n, offer.n);
  assert.equal(c.refund, offer.refund);
  assert.deepEqual(c.lost.map((x) => x.type), ['mine', 'depot'], 'makers first, depots last');
  assert.deepEqual(c.goods, [{ good: 'ore', left: 0 }], 'the only ore');
  assert.equal(c.bridge, true);
  assert.equal(c.found, true);
  assert.ok(c.depots > CONFIG.netGap.maxGaps, `${c.depots} depots: more than the map shows at once`);
  assert.equal(c.cost, c.depots * CONFIG.buildings.depot.cost);
  // Build the ghosts step by step (as a player with „Depot setzen ›“): the chain crosses the bridge and ends at the mine.
  for (let k = 0; k < c.depots; k++) {
    const g = gapFor(s, mine);
    assert.ok(g?.spot, `step ${k + 1}: a ghost depot`);
    build(s, 'depot', g.spot.col, g.spot.row);
  }
  assert.equal(getNetwork(s).online(mine), true, 'the counted way brings the mine back');
  // The way lands west of the old ice depot: only that depot stays behind, it supplies nothing (no maker cut off).
  assert.ok(!thawChoice(s) || thawChoice(s).idle, 'no maker cut off any more');
});

test('thaw card: a free kit depot costs nothing; an idle bank offers only giving up', () => {
  const { s } = thawedAfterIce();
  s.kits = { depot: 2 };
  const c = thawChoice(s);
  assert.equal(c.cost, (c.depots - 2) * CONFIG.buildings.depot.cost);
  const t2 = camp();
  build(t2, 'depot', 8, 8);
  build(t2, 'depot', 8, 11);
  build(t2, 'depot', 8, 14);
  t2.wave = 7; t2.phase = 'wave'; t2.spawnQueue = []; t2.enemies = [];
  checkWaveEnd(t2);
  const idle = thawChoice(t2);
  assert.equal(idle.idle, true, 'only a depot on the far bank');
  assert.equal(idle.depots, 0);
  assert.deepEqual(idle.goods, []);
});

// QA 06.12. (card 7/10): each side names the defence – the towers the bank feeds and the other fields of the lost ore.
test('thaw card: mortars fed only by the far ore starve without the bank; the north ore counts once the net reaches it', () => {
  const s = camp();
  overIce(s);
  for (const [b, c, r] of [['colliery', 8, 9], ['smelter', 14, 8], ['foundry', 14, 9], ['mortar', 13, 10], ['mortar', 12, 10],
    ['sawmill', 11, 6], ['boltshop', 13, 7], ['crossbow', 12, 11]]) build(s, b, c, r);
  s.wave = 7; s.phase = 'wave'; s.spawnQueue = []; s.enemies = [];
  checkWaveEnd(s);
  const c = thawChoice(s);
  assert.deepEqual(c.starve, [{ type: 'mortar', n: 2 }], 'ore → iron → grenades: both mortars; the crossbow keeps its bolts');
  assert.deepEqual(c.fields, [{ good: 'ore', inNet: 0, out: 1 }], 'the ore at the bridge, outside the network');
  for (const [col, row] of NORTH_WAY) build(s, 'depot', col, row);
  const after = thawChoice(s);
  assert.deepEqual(after.fields, [{ good: 'ore', inNet: 1, out: 0 }], 'the net reaches the north ore: a mine fits now');
  build(s, 'mine', ...NORTH_MINE);
  const fed = thawChoice(s);
  assert.deepEqual(fed.starve, [], 'a second ore source: no tower starves');
  assert.deepEqual(fed.goods, [{ good: 'ore', left: 1 }]);
  assert.deepEqual(fed.fields, [], 'the ore is not lost, no field to name');
});

test('loading a v42 Eisgang match starts it again in the knee; other maps keep their match', () => {
  const old = createState(7, ID, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 13, row: 13 }); // stood where the west arm is now
  old.wave = 9;
  old.saveVersion = 42;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'nordlager', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 42;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});

// Own face (SL 1.1 Punkt 7, 08.12.): a river knee – the HQ stands inside it, the road follows the far bank (east bank
// down, south bank west) and comes back as a loop through the south; one bridge at each end of the river.
test('own face: the river knee splits the map, the road runs along the far bank, the ore lies only beyond the river', () => {
  const map = getMap(ID);
  const def = CONFIG.maps[ID];
  const T = map.terrainAt.bind(map);
  // The knee: the north arm reaches the top edge, the west arm the west edge, both are water (or a bridge at the end).
  assert.ok(map.wetAt(24, 6) && map.wetAt(25, 13) && map.wetAt(12, 12) && map.wetAt(2, 13), 'north arm and west arm');
  assert.deepEqual([T(24, 0), T(0, 12)], [8, 8], 'one bridge at each end');
  // The road runs on the far bank right beside the ice: east of the north arm, south of the west arm.
  for (let r = 2; r <= 14; r++) assert.equal(T(26, r), 1, `east-bank road at row ${r}`);
  for (let c = 10; c <= 26; c++) assert.equal(T(c, 14), 1, `south-bank road at column ${c}`);
  // The HQ stands inside the knee; every ore field lies beyond the river.
  assert.ok(def.hq.col + 1 < 24 && def.hq.row + 1 < 12, 'HQ inside the knee');
  const ore = def.resources.ore;
  assert.ok(ore.every(([c, r]) => c > 25 || r > 13), 'ore only beyond the river');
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

test('bots: passive loses; the bridge way wins (30–46 min), the ice alone loses after the thaw', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true, grow: true }; // QA 14.12.: W22–W26 need the saved gold in towers
  assert.equal(playBot(PASSIVE_E, { ...opts, grow: false }).phase, 'lost');
  const bridge = playBot(BRIDGE_E, opts);
  assert.equal(bridge.phase, 'won', `bridge: wave ${bridge.wave}`);
  assert.ok(bridge.lives >= 10, `${bridge.lives} lives`);
  assert.ok(bridge.time >= 30 * 60 && bridge.time <= 46 * 60, `${(bridge.time / 60).toFixed(1)} min`);
  assert.ok(bridge.thawed && bridge.stats.thawLinks >= 1, 'the thaw took a link');
  assert.ok(bridge.buildings.filter((b) => b.type === 'depot').length <= CONFIG.maps[ID].campaign.challenge.n, 'third star');
  const ice = playBot(ICE_E, opts);
  assert.ok(ice.phase === 'lost' || bridge.lives - ice.lives >= 6, `ice only: ${ice.phase} W${ice.wave} ${ice.lives} ♥`);
  const easy = playBot(BRIDGE_E, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Brücke ${bridge.lives} ♥ ${(bridge.time / 60).toFixed(1)} Min. · nur Eis ${ice.phase} W${ice.wave} · Leicht ${easy.lives} ♥`);
});

// Balance 06.12.: after the thaw the bridge way of the card must hold (W10 was a cliff); waiting or giving up still lose.
test('bots: after the thaw the bridge way of the card holds the old plan; giving up and doing nothing lose', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  // A player who takes the bridge way: at every wave end, depots at the ghost spots until the far bank is back.
  const way = (s) => {
    if (!s.thawed) return;
    for (let k = 0; k < 2 * CONFIG.netGap.chainMax; k++) {
      const lost = strandedIds(s);
      const m = s.buildings.find((b) => lost.has(b.id) && b.type !== 'depot');
      const g = m && gapFor(s, m);
      if (!g?.spot || s.gold < CONFIG.buildings.depot.cost) return;
      if (!applyAction(s, { type: 'build', building: 'depot', col: g.spot.col, row: g.spot.row }).ok) return;
    }
  };
  const give = (s) => { if (s.thawed && strandedIds(s).size) applyAction(s, { type: 'abandon' }); };
  const bridgeWay = playBot(ICE_E, { ...opts, onWave: way });
  // Own face 08.12.: the way back over the west bridge costs 5 depots; the bot pays it only from the gold left at the
  // wave ends, so the iron comes back late – it holds longer than giving up, the plan before the thaw holds far better.
  assert.ok(bridgeWay.phase === 'won' || bridgeWay.wave >= 14, `bridge way: W${bridgeWay.wave}`);
  const gaveUp = playBot(ICE_E, { ...opts, onWave: give });
  assert.equal(gaveUp.phase, 'lost', `give up: W${gaveUp.wave} ${gaveUp.lives} ♥`);
  assert.equal(playBot(ICE_E, opts).phase, 'lost', 'ice only, nothing done');
  const plan = playBot(BRIDGE_E, { ...opts, grow: true }); // QA 14.12.: the late waves need the saved gold in towers
  assert.ok(bridgeWay.wave - gaveUp.wave >= 1, `bridge way W${bridgeWay.wave} vs give up W${gaveUp.wave}`);
  assert.equal(plan.phase, 'won');
  assert.ok(bridgeWay.phase === 'lost' || plan.lives - bridgeWay.lives >= 6, `plan before the thaw ${plan.lives} ♥ vs bridge way ${bridgeWay.lives} ♥`);
  t.diagnostic(`Brücken-Weg ${bridgeWay.lives} ♥ · Aufgeben W${gaveUp.wave} · Plan ${plan.lives} ♥`);
});

test('Luftweg: flyers follow the river round the knee; the flak belongs on the bank, not far from the river', (t) => {
  const map = getMap(ID);
  const pts = CONFIG.maps[ID].airway;
  assert.ok(map.air, 'the map has an air route');
  assert.deepEqual(pts[0], CONFIG.maps[ID].path[0], 'it starts at the east gate');
  assert.deepEqual(pts.at(-1), CONFIG.maps[ID].path.at(-1), 'it ends at the south gate');
  // Down the north arm and along the west arm: every point before the cut over the loop lies over the water.
  for (const [c, r] of pts.slice(1, 4)) assert.ok(map.wetAt(c, r), `over the river at (${c},${r})`);
  assert.ok(map.air.len < map.routes[0].len * 0.8, `short cut: ${map.air.len.toFixed(0)} vs ${map.routes[0].len.toFixed(0)} tiles`);
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  const bank = playBot(BRIDGE_E, { ...opts, grow: true }); // QA 14.12.: the late waves need the saved gold in towers
  assert.equal(bank.phase, 'won');
  assert.ok((bank.stats.killsBy.flak ?? 0) >= 5, `flak kills ${bank.stats.killsBy.flak}`);
  const noAir = new Set(['gaswell', 'flakworks', 'flak']);
  const gone = new Set(BRIDGE_E.filter((o) => o[0] === 'flak').map((o) => `${o[1]},${o[2]}`));
  const bare = playBot(BRIDGE_E.filter((o) => !noAir.has(o[0]) && !(o[0] === 'upgrade' && gone.has(`${o[1]},${o[2]}`))), opts);
  assert.ok(bare.phase === 'lost' || bank.lives - bare.lives >= 6, `with flak ${bank.lives} ♥, without ${bare.phase} ${bare.lives} ♥`);
  // The flak west of the HQ and by the coal does not see the air over the river.
  const corner = playBot(CORNER_E, opts);
  assert.ok(corner.phase === 'lost' || bank.lives - corner.lives >= 6, `lanes: ${corner.phase} W${corner.wave} ${corner.lives} ♥`);
  t.diagnostic(`Luftweg: Flak am Ufer ${bank.lives} ♥ (${bank.stats.killsBy.flak} Abschüsse) · ohne Flak ${bare.phase} ${bare.lives} ♥ · Flak weit vom Fluss ${corner.phase} W${corner.wave}`);
});

// QA 2026-12-08 (BRIDGE_E W7–W25): with 14 of 14 depots the ghosts of the way back led into a lost third star, and no
// text said so. Now panel, map label, map line and card name the price; with room left nothing changes.
test('a way back over the depot limit names the third star; with room it stays silent', () => {
  const { s, mine } = thawedAfterIce();
  assert.equal(gapCostsStar(s), false, 'four depots of 14: the way fits');
  assert.doesNotMatch(gapAlert(netGaps(s)).act, /★/);
  const depots = () => s.buildings.filter((b) => b.type === 'depot').length;
  const map = getMap(ID);
  // Fill the limit east of the HQ (inside the knee, away from the way west).
  for (let r = 4; r < 12 && depots() < 14; r += 2) {
    for (let c = 14; c < 23 && depots() < 14; c += 2) if (c < map.cols) applyAction(s, { type: 'build', building: 'depot', col: c, row: r });
  }
  assert.equal(s.buildings.filter((b) => b.type === 'depot').length, 14, 'the limit is full');
  assert.equal(s.challenge?.broken ?? false, false);
  assert.equal(gapCostsStar(s), true);
  const g = gapFor(s, mine);
  assert.match(gapText(g, true).step, /dritten Stern/);
  assert.match(gapText(g, true).label, /kostet ★/);
  assert.match(gapAlert(netGaps(s), true).act, /Brücken-Weg kostet ★/);
  s.challenge = { broken: true, wave: 3 };
  assert.equal(gapCostsStar(s), false, 'a missed star has no price any more');
});

// QA-Spaß 08.12. (7/10): „Das Eis sieht vor und nach W7 fast gleich aus“ – the ice cracks in the two build phases before.
test('the ice cracks before the thaw: whole until wave 4, fine after 5, broad after 6, then open water', () => {
  const s = camp();
  const stage = (w) => { s.wave = w; return crackStage(s); };
  assert.deepEqual([0, 4, 5, 6, 7].map(stage), [0, 0, 1, 2, 2]);
  s.thawed = true;
  assert.equal(crackStage(s), 0, 'after the thaw: open water, no cracks');
  assert.equal(crackStage(createState(1, 'frostsee', 'normal', 'campaign')), 0, 'other winter maps never crack');
  assert.equal(CONFIG.thaw.warn, THEME.winterArt.ice.stages.length, 'one look per warning phase');
});

test('thaw card model (thawcard.js): both ways with the numbers of this match; the way back starts at the cut-off maker', async () => {
  const { thawCard } = await import('../src/thawcard.js');
  assert.equal(thawCard(camp()), null, 'before the thaw: no card');
  const { s, mine } = thawedAfterIce();
  const { card, first } = thawCard(s);
  const c = thawChoice(s);
  assert.equal(card.title, 'Das Eis ist gebrochen');
  assert.equal(card.way.name, 'Brücken-Weg');
  assert.equal(card.give.lost, c.lost);
  assert.match(card.give.plus, new RegExp(`^${c.refund} Gold zurück`));
  assert.ok(card.give.defense.length > 0 && card.give.goods.some((g) => g.bad), 'giving up names the lost ore in red');
  assert.equal(first, mine.id);
});
