// Kapitel III, map 13 "Gletscher" (05.12., no new rule): the building blocks of chapters II and III meet. A glacier
// (slope, map 6) lies between the HQ and the ore; saboteurs (map 9) cut links beside the road; chain F and the flak
// (map 11) for the air waves. Own face (SL 1.1 Punkt 7, 08.12.): the road runs round the glacier like an Ω.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { getNetwork } from '../src/sim/network.js';
import { getMap } from '../src/sim/map.js';
import { advanceOnSlopes } from '../src/sim/slope.js';
import { sabotageTarget, segDist } from '../src/sim/sabotage.js';
import { migrate } from '../src/sim/migrate.js';
import { SAVE_VERSION } from '../src/sim/state.js';
import { marginCrevasses, ogivesOf, drawWinterStatic } from '../src/winterview.js';
import { EN } from '../src/lang/en.js';
import { THEME } from '../src/theme.js';
import { playBot } from './helpers.js';
import { PASSIVE_G, ICE_G, STAY_G, VALLEY_G, CORNER_G } from './bots-glacier.js';
import { initReserves, stageReserve } from '../src/sim/reserves.js';
import { recipeTime } from '../src/sim/tech.js';
import { learnStages } from '../src/sim/learn.js';
import { mapFields } from '../src/sim/fields.js';

const ICE = [[20, 15], [20, 12], [22, 10], [24, 8], [25, 6]]; // over the glacier to the pocket
const STRIP = [[20, 15], [23, 15], [25, 13], [26, 11], [26, 8]]; // along the flat strip beside the east road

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

test('Gletscher is map 13: chapter III, winter, a glacier; chain F is there and waits for its card', () => {
  const order = CONFIG.campaign.order;
  assert.equal(order[12], ID);
  assert.equal(order[11], 'eisgang');
  const def = CONFIG.maps[ID];
  assert.equal(def.biome, 'winter');
  assert.deepEqual(getMap(ID).slopes, [[15, 0, 11, 13]]);
  const s = camp();
  for (const type of ['gaswell', 'flakworks', 'flak']) assert.equal(learnBlock(s, type)?.id, 'flak', type);
  const cards = def.campaign.learn;
  assert.deepEqual(cards.map((c) => c.id), ['glacier', 'flak', 'saboteur', 'ore']);
  assert.equal(cards[0].slopeFlash, true, 'the glacier lights up when its card opens');
  assert.ok(def.campaign.waves.some((w) => w.add?.some(([type]) => type === 'saboteur')), 'saboteurs come');
  assert.ok(def.campaign.waves.some((w) => w.add?.some(([type]) => type === 'airship')), 'air ships come');
  const en = EN.config.maps[ID];
  assert.equal(en.name, 'Glacier');
  assert.equal(en.campaign.learn.length, cards.length, 'every card in English');
  for (const key of Object.keys(def.where)) assert.ok(en.where[key], `where.${key} in English`);
});

test('own face: the road runs round the glacier like an Ω; the HQ stands below the snout, the ore in the east pocket', () => {
  const map = getMap(ID);
  const def = CONFIG.maps[ID];
  const T = map.terrainAt.bind(map);
  const [g0, , gw, gh] = map.slopes[0];
  // Up the east flank, over the ice at the top, down the west flank: one flat strip between the ice and each road.
  for (let r = 3; r <= 21; r++) assert.equal(T(13, r), 1, `west road at row ${r}`);
  for (let r = 9; r <= 21; r++) assert.equal(T(27, r), 1, `east road at row ${r}`);
  for (let c = g0; c < g0 + gw; c++) assert.equal(T(c, 3), 1, `the road crosses the ice at column ${c}`);
  for (let r = 4; r <= 20; r++) assert.deepEqual([T(g0 - 1, r), T(g0 + gw, r)].includes(1), false, `strips at row ${r}`);
  // The HQ stands in the forefield below the snout, between the two roads; the meltwater lake lies between them.
  assert.ok(def.hq.row > gh && def.hq.col > 13 && def.hq.col + 1 < 27, 'HQ in the forefield');
  assert.ok(map.wetAt(20, gh) && !map.wetAt(20, gh - 1), 'the lake below the snout');
  // The first ore lies in the pocket between the ice and the east road – there the road passes four times. The second
  // (Die Tasche wird leer, 14.12.) on the north edge beyond the top road.
  assert.deepEqual(def.resources.ore, [[26, 5, 2, 2], [19, 0, 3, 3]]);
  const sees = (c, r, range) => def.path.slice(1).filter((p, i) => {
    const [a, b] = [def.path[i], p].map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 }));
    return segDist(c + 0.5, r + 0.5, a, b) <= range;
  }).length;
  const reach = CONFIG.buildings.crossbow.tower.range;
  assert.equal(sees(27, 6, reach), 4, 'a crossbow in the pocket sees four pieces of road');
  assert.equal(sees(14, 19, reach), 2, 'at the west corner only two');
});

test('two ways to the ore: over the ice (slow, safe) and along the strip (saboteurs)', () => {
  const slopes = getMap(ID).slopes;
  const F = CONFIG.logistics.slopeFactor;
  // Over the ice: the link from (20,12) to (22,10) runs on the glacier – carriers lose 40 % of their speed there.
  assert.ok(advanceOnSlopes([20.5, 12.5, 22.5, 10.5], 0, 2, slopes, F) < 2, 'slow on the glacier');
  const ice = camp();
  for (const [c, r] of ICE) build(ice, 'depot', c, r);
  const mineIce = build(ice, 'mine', 26, 5);
  assert.ok(getNetwork(ice).online(mineIce));
  assert.equal(firstCut(ice), null, 'no link over the ice is in reach of a saboteur');
  // The strip: flat and fast, but the links run right beside the east road.
  const strip = camp();
  for (const [c, r] of STRIP) build(strip, 'depot', c, r);
  const mineStrip = build(strip, 'mine', 26, 5);
  assert.ok(getNetwork(strip).online(mineStrip));
  const hit = firstCut(strip);
  assert.ok(hit, 'a saboteur finds a strip link');
  assert.ok(hit.link.a.col === 26 || hit.link.b.col === 26, `the link on the strip: ${hit.link.key}`);
  // The third star wants one way: both together are more depots than allowed (with the two corners).
  const both = new Set([...ICE, ...STRIP].map(String)).size;
  assert.ok(ICE.length + 4 <= CONFIG.maps[ID].campaign.challenge.n && both + 4 > CONFIG.maps[ID].campaign.challenge.n);
});

test('view: the glacier is an ice tongue with stable flow arcs and marginal crevasses (ART B6.4)', () => {
  const map = getMap(ID);
  assert.deepEqual(marginCrevasses(map, map.slopes[0]), marginCrevasses(map, map.slopes[0]), 'stable');
  // Count the flow arcs drawn: quadraticCurveTo calls with and without the glacier (2 strokes: shade and light).
  const count = (m) => {
    let n = 0;
    const ctx = new Proxy({}, {
      get(t, k) { return k in t ? t[k] : (...a) => { if (k === 'quadraticCurveTo') n++; }; },
      set(t, k, v) { t[k] = v; return true; },
    });
    drawWinterStatic(ctx, m, 32, THEME.biomes.winter.ground);
    return n;
  };
  assert.equal(count(map) - count({ ...map, slopes: [] }), 2 * ogivesOf(map, map.slopes[0]).length);
  const frost = getMap('frostsee');
  assert.equal(count(frost), count({ ...frost, slopes: [] }), 'no glacier on Frostsee');
});

test('bots: passive loses; both ways win (30–46 min), saboteurs cut only the strip, the ice keeps more lives', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  assert.equal(playBot(PASSIVE_G, opts).phase, 'lost');
  const n = CONFIG.maps[ID].campaign.challenge.n;
  const depots = (s) => s.buildings.filter((b) => b.type === 'depot').length;
  const ice = playBot(ICE_G, opts);
  assert.equal(ice.phase, 'won', `ice: wave ${ice.wave}`);
  assert.ok(ice.lives >= 10, `${ice.lives} lives`);
  assert.ok(ice.time >= 30 * 60 && ice.time <= 46 * 60, `${(ice.time / 60).toFixed(1)} min`);
  assert.ok(!ice.stats.cuts, 'nothing cut over the ice');
  assert.ok(depots(ice) <= n, 'third star over the ice');
  const pocket = ice.buildings.filter((b) => b.type === 'mortar' && b.row < 9).reduce((n, b) => n + (b.kills ?? 0), 0);
  const strip = playBot(VALLEY_G, opts);
  assert.equal(strip.phase, 'won', `strip: wave ${strip.wave}`);
  assert.ok(strip.stats.cuts >= 2, `${strip.stats.cuts ?? 0} cuts on the strip`);
  assert.ok(strip.lives < ice.lives, `strip ${strip.lives} ♥, ice ${ice.lives} ♥`);
  const easy = playBot(ICE_G, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Eis ${ice.lives} ♥ ${(ice.time / 60).toFixed(1)} Min. (Tasche ${pocket} Treffer) · Rand ${strip.lives} ♥, ${strip.stats.cuts} Schnitte · Leicht ${easy.lives} ♥`);
});

test('Die Tasche wird leer: only ore runs dry; the pocket is empty around W16, the vein on the north edge lasts', (t) => {
  const r = initReserves(ID);
  const fields = mapFields(getMap(ID));
  const pocket = fields.findIndex((f) => f.kind === 'ore' && f.tiles.has(5 * 40 + 26));
  const north = fields.findIndex((f) => f.kind === 'ore' && f.tiles.has(0 * 40 + 19));
  assert.ok(pocket >= 0 && north >= 0, 'two ore fields');
  assert.ok(r[north] > 2 * r[pocket], `the vein holds more: ${r[north]} vs ${r[pocket]}`);
  fields.forEach((f, i) => { if (f.kind !== 'ore') assert.equal(r[i], null, `${f.kind} never runs dry`); });
  // Over the ice the vein is two depots away from the pocket way; the mines there are in the network.
  const s = camp();
  for (const [c, rr] of [...ICE, [22, 7], [22, 4]]) build(s, 'depot', c, rr);
  const vein = build(s, 'mine', 20, 2);
  assert.ok(getNetwork(s).online(vein), 'a mine at the north vein is online');
  // Bots: the main bot moves its mines north and wins; the same bot without the vein runs dry and loses.
  const opts = { mapId: ID, rules: 'campaign', spend: true };
  let dry = 0;
  const ice = playBot(ICE_G, { ...opts, onWave: (st) => { if (!dry && st.reserves[pocket] === 0) dry = st.wave; } });
  assert.ok(dry >= 14 && dry <= 19, `the pocket is empty in wave ${dry}`);
  assert.equal(ice.phase, 'won');
  assert.ok(ice.buildings.some((b) => b.type === 'mine' && b.row < 3 && b.status !== 'depleted'), 'mines at the vein');
  const stay = playBot(STAY_G, opts);
  assert.equal(stay.phase, 'lost', `without the vein: ${stay.lives} ♥`);
  assert.ok(stay.wave > dry, `it falls after the pocket is empty (W${stay.wave})`);
  t.diagnostic(`Tasche leer W${dry} · mit der Ader ${ice.lives} ♥ · ohne L${stay.wave}`);
});

test('QA-Spaß 14.12.: the ore card counts from your own mines – the forecast meets the empty pocket (±2 waves)', (t) => {
  const pocket = mapFields(getMap(ID)).findIndex((f) => f.kind === 'ore' && f.tiles.has(5 * 40 + 26));
  let line = null;
  let dry = 0;
  playBot(STAY_G, { mapId: ID, rules: 'campaign', spend: true, onWave: (st) => {
    const stage = learnStages(st).find((x) => x.id === 'ore');
    if (st.wave === 10) line = stageReserve(st, stage, recipeTime);
    if (!dry && st.reserves[pocket] === 0) dry = st.wave;
  } });
  const w = Number(/Welle (\d+)/.exec(line ?? '')?.[1]);
  assert.ok(dry > 10 && Math.abs(w - dry) <= 2, `card: „${line}“, empty in wave ${dry}`);
  const other = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(stageReserve(other, { live: 'reserve' }, recipeTime), null, 'no finite field, no line');
  const en = EN.maps?.[ID] ?? null;
  assert.ok(!JSON.stringify(en ?? {}).includes('wave 16'), 'no fixed wave in English either');
  t.diagnostic(line);
});

test('Luftweg: flyers fly straight over the forefield below the snout; the flak belongs there, not by the roads', (t) => {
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
  // The flak by the west road (far from row 21) does not see the air.
  const corner = playBot(CORNER_G, opts);
  assert.ok(corner.phase === 'lost' || ice.lives - corner.lives >= 6, `corner: ${corner.phase} W${corner.wave} ${corner.lives} ♥`);
  t.diagnostic(`Luftweg: Flak im Vorfeld ${ice.lives} ♥ (${ice.stats.killsBy.flak} Abschüsse) · ohne Flak ${bare.phase} ${bare.lives} ♥ · Flak an der Weststraße ${corner.phase} W${corner.wave}`);
});

test('loading a v43 Gletscher match starts it again round the glacier; other maps keep their match', () => {
  const old = createState(7, ID, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 13, row: 10 }); // stood where the west road is now
  old.wave = 9;
  old.saveVersion = 43;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'nordlager', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 43;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});

test('QA 15.12. (SOFORT): a depot on each pole in turn joins the network, and the poles reach the pocket and the vein', async () => {
  const { checkPlacement } = await import('../src/sim/buildings.js');
  const map = getMap(ID);
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 5000;
  const left = [...map.trail];
  // every pole is a depot tile in reach of the network built so far (on the ice in any order along the forks)
  while (left.length) {
    const i = left.findIndex(([c, r]) => checkPlacement(s, 'depot', c, r).ok);
    assert.ok(i >= 0, `no pole in reach: ${JSON.stringify(left)}`);
    const [c, r] = left.splice(i, 1)[0];
    assert.ok(applyAction(s, { type: 'build', building: 'depot', col: c, row: r }).ok, `depot ${c},${r}`);
  }
  const net = getNetwork(s);
  assert.ok(net.covered(26, 6), 'the pocket (26,6) lies in the network');
  assert.ok(net.covered(21, 2) && net.covered(20, 2), 'the vein (20–21, 2) lies in the network');
  // the old first pole (21,12) was 3.2 tiles from the lake depot: the message names the gap
  const t2 = createState(1, ID, 'normal', 'campaign');
  t2.gold = 5000;
  applyAction(t2, { type: 'build', building: 'depot', col: 20, row: 15 });
  assert.equal(checkPlacement(t2, 'depot', 21, 12).reason, 'Außerhalb des Netzes: 3,2 Felder bis zum nächsten Depot, es reicht 3.');
  assert.match(checkPlacement(t2, 'crossbow', 21, 12).reason, /Baue zuerst ein Depot/, 'other buildings keep the old words');
  assert.match(checkPlacement(t2, 'depot', 21, 5).reason, /Baue zuerst ein Depot/, 'far away: the old words');
  assert.ok(EN.text['Außerhalb des Netzes: {d} Felder bis zum nächsten Depot, es reicht {r}.']);
});

test('QA 15.12. (SOFORT): the Kettenplan for the mortar puts its depots on the poles', async () => {
  const { chainPlan } = await import('../src/sim/chainplan.js');
  const s = createState(1, ID, 'normal', 'campaign');
  for (const c of CONFIG.maps[ID].campaign.learn ?? []) s.learned[c.id] = true;
  s.gold = 5000;
  const poles = new Set(getMap(ID).trail.map(([c, r]) => `${c},${r}`));
  const plan = chainPlan(s, 'mortar');
  const depots = plan.steps.filter((x) => x.type === 'depot');
  assert.ok(depots.length >= 3 && depots.every((x) => poles.has(`${x.col},${x.row}`)), JSON.stringify(depots));
  assert.ok(plan.steps.some((x) => x.type === 'mine'), 'the plan reaches the ore');
});

test('QA-Spaß 15.12. („Die Stange ist ein Knopf“): a tap on a free pole chooses the mortar, whose plan runs over the poles', async () => {
  const { poleTap } = await import('../src/sim/chainplan.js');
  const s = createState(1, ID, 'normal', 'campaign');
  const [first, , , , , last] = getMap(ID).trail;
  assert.deepEqual(poleTap(s, ...first), { tower: 'mortar' }, 'at the start the way to the ore is missing');
  assert.deepEqual(poleTap(s, ...last), { tower: 'mortar' }, 'every pole answers, the top one too');
  assert.equal(poleTap(s, 5, 5), null, 'no pole: the tap selects as before');
  s.gold = 5000;
  applyAction(s, { type: 'build', building: 'depot', col: first[0], row: first[1] });
  assert.equal(poleTap(s, ...first), null, 'a depot on the pole: the tap opens the depot');
  assert.ok(EN.text['Deine Kette steht. Wird das Erz leer, tippe wieder auf eine Stange.']);
});

test('QA-Spaß 15.12.: with the chain to the pocket built, a pole says the chain stands', async () => {
  const { chainPlan, poleTap } = await import('../src/sim/chainplan.js');
  const s = createState(1, ID, 'normal', 'campaign');
  for (const c of CONFIG.maps[ID].campaign.learn ?? []) s.learned[c.id] = true;
  s.gold = 5000;
  for (const st of chainPlan(s, 'mortar').steps) assert.ok(applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row }).ok, JSON.stringify(st));
  assert.deepEqual(poleTap(s, 22, 4), { stands: true });
});

test('QA 15.12. (SOFORT): the pocket is empty (STAY_G W17) – a free pole chooses the mortar and its plan to the north vein', async () => {
  const { chainPlan, poleTap } = await import('../src/sim/chainplan.js');
  let s = null;
  playBot(STAY_G, { mapId: ID, rules: 'campaign', spend: true, untilWave: 18, onWave: (st) => { if (st.wave === 17) s = JSON.parse(JSON.stringify(st)); } });
  assert.ok(s, 'the bot reaches wave 17');
  const plan = chainPlan(s, 'mortar');
  assert.ok(plan?.steps.some((x) => x.type === 'mine' && x.row < 4), `a plan to the vein: ${JSON.stringify(plan?.steps)}`);
  assert.deepEqual(poleTap(s, 22, 4), { tower: 'mortar' }, 'not „Deine Kette steht“');
  assert.deepEqual(poleTap(s, 22, 7), { tower: 'mortar' });
  // QA-SOFORT 15.12. (v0.355.2): the mortars stand empty – the toast names them, not the gold for a new mortar
  const { servedText, servedTowers } = await import('../src/sim/chainplan.js');
  const n = servedTowers(s, 'mortar');
  assert.ok(n >= 2, `mortars stand: ${n}`);
  assert.equal(servedText(s, 'mortar'), `Kette gebaut: ${n} Mörser bekommen wieder Granaten.`);
  assert.equal(servedText(createState(1, ID, 'normal', 'campaign'), 'mortar'), null, 'no mortar stands – the old toast stays');
  for (const k of ['Kette gebaut: 1 {tower} bekommt wieder {good}.', 'Kette gebaut: {n} {towers} bekommen wieder {good}.', 'Danach {rest} Gold · versorgt {n} {towers}']) assert.ok(EN.text[k], k);
});

test('QA-Spaß 15.12. (Gletscher W3, 6 Gold left): a chain without its tower is not idle – it fills the HQ store', async () => {
  const { chainPlan } = await import('../src/sim/chainplan.js');
  const { step } = await import('../src/sim/state.js');
  const s = createState(1, ID, 'normal', 'campaign');
  for (const c of CONFIG.maps[ID].campaign.learn ?? []) s.learned[c.id] = true;
  const plan = chainPlan(s, 'mortar');
  s.gold = plan.cost + 6; // the QA run: the chain bought, 6 gold left – no mortar yet
  for (const st of plan.steps) assert.ok(applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row }).ok);
  assert.equal(s.buildings.some((b) => b.type === 'mortar'), false);
  for (let i = 0; i < 2400; i++) step(s, 1 / 20);
  const hq = s.buildings.find((b) => b.type === 'hq');
  assert.ok(hq.store.grenades > 20, `shells wait in the HQ for the mortar: ${hq.store.grenades}`);
  assert.ok(EN.text['Kette gebaut. Für {tower} fehlen noch {n} Gold – bis dahin füllt die Kette das Lager im HQ.']);
});
