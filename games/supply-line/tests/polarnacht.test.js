// Kapitel III, map 15 "Polarnacht" (finale, 05.12., no new rule; own face 08.12.): two fronts (map 5, map 10) on both
// banks of a frozen fjord (map 12) that runs from north to south. The HQ in the west with coal, a Vorposten (map 9) in the
// east, the ore on the east shore. Iron needs both banks: over the ice until wave 8, then only over the bridge in the
// middle. From wave 9 saboteurs (map 9) cut the crossing from the HQ to the shore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
import { checkWaveEnd, wavePreview } from '../src/sim/waves.js';
import { netGaps, gapAlert, gapText } from '../src/netgap.js';
import { migrate } from '../src/sim/migrate.js';
import { factoryView } from '../src/factoryview.js';
import { SAVE_VERSION } from '../src/sim/state.js';
import { playBot, masterTier } from './helpers.js';
import { frozenFor, pumpInTime } from '../src/sim/coldoil.js';
import { stepProduction } from '../src/sim/logistics.js';
import { statusMark } from '../src/marks.js';
import { toolNote } from '../src/infomodel.js';
import { broodAct } from '../src/sim/breach.js';
import { summarize } from '../src/sim/stats.js';
import { PASSIVE_P, ICE_P, BRIDGE_P, CORNER_P, SINGLE_P, FIRE_E, fireAt } from './bots-polar.js';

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
  assert.ok(hqs.find((b) => !b.outpost).col < 19 && hqs.find((b) => b.outpost).col > 20, 'one camp on each bank');
  for (const type of ['gaswell', 'flakworks', 'flak']) assert.equal(learnBlock(s, type)?.id, 'flak', type);
  assert.deepEqual(def.campaign.learn.map((c) => c.id), ['fjord', 'flak', 'saboteur', 'master', 'brood']); // brood: Probe „Feuer am Osttor“
  assert.equal(def.campaign.challenge.kind, 'maxGateLeak');
  const en = EN.config.maps[ID];
  assert.equal(en.name, 'Polar Night');
  assert.equal(en.campaign.learn.length, def.campaign.learn.length, 'every card in English');
  for (const key of Object.keys(def.where)) assert.ok(en.where[key], `where.${key} in English`);
  assert.equal(en.piers.length, def.piers.length);
  assert.deepEqual(en.gateNames, ['West gate', 'East gate']);
});

// Own face (SL 1.1 Punkt 7, 08.12.): before, two serpentines on rows 1–9 and 15–23 like the Hafenfestung.
test('own face: the fjord runs north–south, both fronts hug its shores in opposite directions, one is the other turned', () => {
  const map = getMap(ID);
  for (let r = 0; r < map.rows; r++) {
    if (r === 12 || r === 13) { assert.ok(!map.wetAt(19, r) && !map.wetAt(20, r), `bridge at row ${r}`); continue; }
    assert.ok(map.wetAt(19, r) && map.wetAt(20, r), `fjord at row ${r}`);
  }
  const [west, east] = [CONFIG.maps[ID].path, CONFIG.maps[ID].fronts[0]];
  assert.deepEqual(east, west.map(([x, y]) => [map.cols - 1 - x, map.rows - 1 - y]), 'east front = west front turned by 180°');
  assert.equal(map.routes[0].len, map.routes[1].len);
  // The long shore lanes: the west front goes down column 17, the east front up column 22.
  const lane = (pts, col) => pts.findIndex((p, i) => i && p[0] === col && pts[i - 1][0] === col && Math.abs(p[1] - pts[i - 1][1]) >= 20);
  assert.ok(lane(west, 17) > 0 && west[lane(west, 17)][1] > west[lane(west, 17) - 1][1], 'west front down the west shore');
  assert.ok(lane(east, 22) > 0 && east[lane(east, 22)][1] < east[lane(east, 22) - 1][1], 'east front up the east shore');
  // A mortar on the shore strip reaches both lanes over the ice; a crossbow reaches only its own.
  assert.ok(CONFIG.buildings.mortar.tower.range >= 22 - 18, 'mortar on column 18 reaches column 22');
  assert.ok(CONFIG.buildings.crossbow.tower.range < 22 - 18);
  // Ore only on the east bank; coal on both.
  const cols = (kind) => mapFields(map).filter((f) => f.kind === kind).map((f) => [...f.tiles][0] % map.cols);
  assert.ok(cols('ore').length && cols('ore').every((c) => c > 20), 'ore east of the fjord');
  assert.ok(cols('coal').some((c) => c < 19) && cols('coal').some((c) => c > 20), 'coal on both banks');
});

test('over the ice two depots reach the ore; the thaw breaks that link, the bridge way carries', () => {
  const s = camp();
  build(s, 'depot', 18, 6);
  build(s, 'depot', 21, 6);
  const mine = build(s, 'mine', 23, 6);
  const [hq] = s.buildings.filter((b) => b.type === 'hq' && !b.outpost);
  assert.ok(getNetwork(s).online(mine), 'over the ice the mine is in the network');
  assert.equal(iceLinks(s).length, 1, 'one link over the ice');
  // The bridge way: two depots down the west strip, two up the east strip.
  for (const [c, r] of [[18, 9], [18, 12], [21, 12], [21, 9]]) build(s, 'depot', c, r);
  // (18,9)–(21,9) lies over the ice as well; the link over the bridge (18,12)–(21,12) does not break.
  assert.equal(iceLinks(s).length, 2, 'the bridge link does not break');
  s.wave = 7;
  assert.equal(noteThaw(s), false, 'the ice holds until wave 8 is over');
  s.wave = 8;
  assert.equal(noteThaw(s), true);
  const net = getNetwork(s);
  assert.ok(net.online(mine), 'over the bridge the mine stays with the HQ');
  assert.ok(net.route(hq.id, buildingAt(s, 21, 12).id), 'the bridge carries');
  assert.equal(iceLinks(s).length, 0, 'no ice link left');
});

test('bots: passive loses; the bridge wins (30–46 min); ice only loses after the thaw', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: true, tierCap: 2, each: masterTier(0) }; // a player with the heavy tier 3
  assert.equal(playBot(PASSIVE_P, opts).phase, 'lost');
  const bridge = playBot(BRIDGE_P, opts);
  assert.equal(bridge.phase, 'won', `bridge: wave ${bridge.wave}`);
  assert.ok(bridge.lives >= 8, `${bridge.lives} lives`); // the finale of the campaign (probe Meisterstufe: lateHp 1.8)
  assert.ok(bridge.time >= 30 * 60 && bridge.time <= 46 * 60, `${(bridge.time / 60).toFixed(1)} min`);
  assert.ok(bridge.thawed && bridge.stats.thawLinks >= 1, 'the thaw took a link');
  const ice = playBot(ICE_P, opts);
  assert.equal(ice.phase, 'lost', `ice only: W${ice.wave}`);
  assert.ok(ice.wave > CONFIG.maps[ID].thaw, 'the ice plan holds until the thaw');
  const easy = playBot(BRIDGE_P, { ...opts, difficulty: 'easy' });
  assert.equal(easy.phase, 'won');
  t.diagnostic(`Brücke ${bridge.lives} ♥ ${(bridge.time / 60).toFixed(1)} Min. · nur Eis W${ice.wave} · Leicht ${easy.lives} ♥`);
});

// QA 2026-12-05 (Polarnacht W8, „Depot setzen ›“ without end): after the thaw the ghost steps stay on the bank of
// the cut-off buildings (the Vorposten counts), and every step comes closer.
test('after the thaw: „Depot setzen ›“ brings the far bank back in at most 4 steps, all on the east bank', () => {
  const s = camp();
  for (const [b, c, r] of [['crossbow', 16, 3], ['sawmill', 13, 7], ['boltshop', 12, 4], ['depot', 18, 6], ['depot', 21, 6], ['mine', 23, 6]]) build(s, b, c, r);
  s.wave = 8;
  s.phase = 'wave';
  s.spawnQueue = [];
  s.enemies = [];
  checkWaveEnd(s);
  assert.equal(s.thawed, true);
  assert.equal(gapAlert(netGaps(s)).text, '2 Gebäude am anderen Ufer');
  let k = 0;
  for (; k < 4; k++) {
    const g = netGaps(s).find((x) => x.kind !== 'cut' && x.spot);
    if (!g) break;
    assert.ok(g.spot.col > 20, `step ${k} on the east bank: ${g.spot.col},${g.spot.row}`);
    assert.match(gapText(g).step, /an diesem Ufer|Brücke/);
    build(s, 'depot', g.spot.col, g.spot.row);
  }
  assert.equal(gapAlert(netGaps(s)), null, `no gap left after ${k} steps`);
  for (const b of s.buildings) assert.ok(b.type === 'hq' || getNetwork(s).online(b), `${b.type} online`);
});

test('Luftweg: flyers come down the fjord to the west gate; the flak belongs at the shores, not by the camps', (t) => {
  const map = getMap(ID);
  const pts = CONFIG.maps[ID].airway;
  assert.ok(map.air, 'the map has an air route');
  assert.deepEqual(pts.at(-1), CONFIG.maps[ID].path.at(-1), 'it ends at the west gate');
  for (const [c] of pts.slice(0, -1)) assert.ok(c === 19 || c === 20, `over the fjord at column ${c}`);
  assert.ok(map.air.len < map.routes[0].len * 0.6, `short cut: ${map.air.len.toFixed(0)} vs ${map.routes[0].len.toFixed(0)} tiles`);
  // The preview does not split the air over both fronts: all of it leaves at the west gate.
  const ship = wavePreview(12, 2, createState(1, ID, 'normal', 'campaign')).find((e) => e.type === 'airship');
  assert.deepEqual(ship.byRoute, [ship.count, 0]);
  const opts = { mapId: ID, rules: 'campaign', spend: true, tierCap: 2, each: masterTier(0) }; // a player with the heavy tier 3
  const shore = playBot(BRIDGE_P, opts);
  assert.equal(shore.phase, 'won');
  assert.ok((shore.stats.killsBy.flak ?? 0) >= 10, `flak kills ${shore.stats.killsBy.flak}`);
  // Flak beside the HQ and at the Vorposten does not see the air over the fjord.
  const corner = playBot(CORNER_P, opts);
  assert.ok(corner.phase === 'lost' || shore.lives - corner.lives >= 6, `camps: ${corner.phase} W${corner.wave} ${corner.lives} ♥`);
  t.diagnostic(`Luftweg: Flak am Ufer ${shore.lives} ♥ (${shore.stats.killsBy.flak} Abschüsse) · Flak an den Lagern ${corner.phase} W${corner.wave}`);
});

// Saboteurs (net enemy of map 9) come after the thaw. Every link from the HQ to the west shore crosses the west lane.
test('saboteurs from wave 9 cut the crossing at the HQ: one way bleeds, two ways hold', (t) => {
  const waves = CONFIG.maps[ID].campaign.waves;
  const sab = waves.map((w, i) => (typeof w === 'object' ? w.add ?? [] : []).filter((g) => g[0] === 'saboteur').length && i + 1).filter(Boolean);
  assert.equal(sab[0], CONFIG.maps[ID].thaw + 1, 'the first saboteur comes right after the thaw');
  assert.ok(CONFIG.maps[ID].campaign.learn.some((c) => c.id === 'saboteur' && c.when.after === CONFIG.maps[ID].thaw), 'a card before wave 9');
  const opts = { mapId: ID, rules: 'campaign', spend: true, tierCap: 2, each: masterTier(0) }; // a player with the heavy tier 3
  const two = playBot(BRIDGE_P, opts);
  assert.equal(two.phase, 'won');
  assert.ok((two.stats.cuts ?? 0) >= 2, `${two.stats.cuts} cuts`);
  const one = playBot(SINGLE_P, opts);
  assert.ok(one.phase === 'lost' || two.lives - one.lives >= 6, `one way: ${one.phase} W${one.wave} ${one.lives} ♥`);
  assert.ok(one.wave > CONFIG.maps[ID].thaw + 1, 'one way holds until the saboteurs come');
  t.diagnostic(`Saboteure: zwei Wege ${two.lives} ♥ (${two.stats.cuts} Schnitte) · ein Weg ${one.phase} W${one.wave} ${one.lives} ♥`);
});

// Probe „Meisterstufe im Finale“ (09.12., Balance: „die Spätwellen fragen nichts, das Gold hat keinen Zweck“): tier 3
// opens on this map only. The late waves are harder (lateHp 1.8); the gold that lay idle buys the finale – on the right line.
test('Meisterstufe: without tier 3 the finale falls with idle gold; hard hits win it, many hits do not', (t) => {
  const c = CONFIG.maps[ID].campaign;
  assert.ok(c.tech.includes('masterwork'), 'tier 3 is open here');
  assert.equal(c.lateHp, 1.8);
  // Rollout 12.12.: Nordlager (map 14) too – see nordlager.test.js.
  for (const id of CONFIG.campaign.order) if (id !== ID && id !== 'nordlager') assert.ok(!CONFIG.maps[id].campaign.tech?.includes('masterwork'), `${id}: not open here`);
  const base = { mapId: ID, rules: 'campaign', spend: true, tierCap: 2 };
  const hard = playBot(BRIDGE_P, { ...base, each: masterTier(0) });
  const wide = playBot(BRIDGE_P, { ...base, each: masterTier(1) });
  const idle = playBot(BRIDGE_P.filter((o) => o[1] !== 'masterwork'), base);
  const t3 = (s, p) => s.buildings.filter((b) => b.ups?.[p] === 3).length;
  assert.equal(hard.phase, 'won', `hard: W${hard.wave}`);
  assert.ok(t3(hard, 0) >= 2, `${t3(hard, 0)} towers on tier 3`);
  assert.equal(idle.phase, 'lost', `no tier 3: ${idle.lives} ♥`);
  assert.ok(idle.wave >= hard.wave - 1 && idle.gold >= 800, `no tier 3 falls in the last two waves (W${idle.wave}) with idle gold (${Math.round(idle.gold)})`);
  assert.ok(wide.phase === 'lost' || hard.lives - wide.lives >= 6, `many hits: ${wide.phase} ${wide.lives} ♥`);
  t.diagnostic(`Meisterstufe: hart ${hard.lives} ♥ (${t3(hard, 0)} Türme St. 3) · breit ${wide.phase} W${wide.wave} · ohne ${idle.phase} W${idle.wave}, ${Math.round(idle.gold)} Gold übrig`);
});

test('Probe „Feuer am Osttor“: one flamer at the east gate catches the W25 brood – a second answer next to tier 3', (t) => {
  const c = CONFIG.maps[ID].campaign;
  assert.ok(c.startTech.includes('chainC'), 'chain C is open from the start');
  assert.ok(CONFIG.maps[ID].resources.oil.some(([col, row]) => col === 24 && row === 13), 'oil at the east gate');
  assert.ok(c.learn.some((l) => l.id === 'brood' && l.icon === 'flamer'), 'the card names the second way');
  const base = { mapId: ID, rules: 'campaign', spend: true, tierCap: 2 };
  const idle = BRIDGE_P.filter((o) => o[1] !== 'masterwork');
  const fire = playBot(idle, { ...base, each: fireAt(22, FIRE_E) }); // Stufe 2: the last build phase in time (after W22)
  const flamer = fire.buildings.find((b) => b.type === 'flamer');
  assert.equal(fire.phase, 'won', `no tier 3, fire from W21: W${fire.wave}`);
  assert.ok(fire.lives >= 5, `${fire.lives} ♥`);
  assert.ok(flamer?.dealt > 1000, `the flamer works (${Math.round(flamer?.dealt ?? 0)} damage)`);
  assert.equal(fire.stats.history.at(-1).brood ?? null, null, 'no brood got through in W25');
  assert.ok(fire.stats.broodBurn?.n >= 8 && flamer.broodBurn === fire.stats.broodBurn.n, `the fire caught the brood (${JSON.stringify(fire.stats.broodBurn)})`);
  assert.deepEqual(summarize(fire).broodBurn, fire.stats.broodBurn, 'the end window names it first');
  // Stufe 2 (QA 13.12., „keine Wahl, ein billiger Notknopf“): the oil is frozen – built one phase later, the pump is still
  // frozen in W25 and the finale falls like without fire. The fire answer needs a plan, tier 3 stays the late answer.
  const late = playBot(idle, { ...base, each: fireAt(23, FIRE_E) });
  assert.equal(late.phase, 'lost', `fire after W23: ${late.phase} ${late.lives} ♥`);
  assert.equal(late.buildings.find((b) => b.type === 'pump')?.status, 'frozen');
  // Gegenprobe: a crossbow on the same spot (no oil chain) catches only part of the brood – the fire is not decoration
  const bow = playBot(idle, { ...base, each: fireAt(21, [['depot', 24, 15], ['crossbow', 25, 15]]) });
  assert.ok(fire.lives - bow.lives >= 4, `crossbow at the gate: ${bow.phase} ${bow.lives} ♥, brood ${JSON.stringify(bow.stats.history.at(-1).brood)}`);
  const wide = playBot(BRIDGE_P, { ...base, each: fireAt(21, FIRE_E, masterTier(1)) });
  assert.equal(wide.phase, 'won', `wide line with fire: W${wide.wave}`);
  // the hard line needs no fire (Meisterstufe test: 9 ♥) – and loses nothing with it
  const hard = playBot(BRIDGE_P, { ...base, each: fireAt(21, FIRE_E, masterTier(0)) });
  assert.equal(hard.phase, 'won');
  t.diagnostic(`Feuer am Osttor: ohne Stufe 3 ${fire.lives} ♥ (${Math.round(fire.gold)} Gold übrig, ${fire.stats.broodBurn?.n} Brut verbrannt) · zu spät ${late.phase} · Armbrust statt Feuer ${bow.lives} ♥ · breit ${wide.lives} ♥ · hart ${hard.lives} ♥`);
});

test('Feuer am Osttor, Stufe 2: the oil is frozen – a pump runs after 2 whole waves, the panel, the tool and the advice say so', () => {
  assert.equal(CONFIG.maps[ID].coldOil, 2);
  const s = camp();
  s.wave = 20; s.phase = 'build';
  build(s, 'depot', 23, 17); // at the Vorposten
  build(s, 'depot', 24, 15);
  const pump = build(s, 'pump', 24, 13);
  assert.equal(pump.thawAt, 22, 'built after W20: frozen in W21 and W22');
  assert.equal(frozenFor(s, pump), 2);
  stepProduction(s, 1);
  assert.equal(pump.status, 'frozen');
  assert.equal(pump.made.oil ?? 0, 0);
  assert.equal(statusMark(pump).kind, 'frozen');
  s.wave = 22; s.phase = 'wave'; // W22 runs: one whole wave still to go
  assert.equal(frozenFor(s, pump), 1);
  s.phase = 'build'; // W22 is over
  assert.equal(frozenFor(s, pump), 0);
  for (let i = 0; i < 8; i++) stepProduction(s, 1);
  assert.ok(pump.made.oil > 0, 'the thawed pump runs');
  assert.ok(pumpInTime({ ...s, wave: 22, phase: 'build' }, 25) && !pumpInTime({ ...s, wave: 23, phase: 'build' }, 25));
  // mid-wave the running wave does not count
  s.wave = 23; s.phase = 'wave';
  assert.equal(build(s, 'pump', 25, 14).thawAt, 24);
  // other maps: no frozen oil
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  k.gold = 9999;
  const [col, row] = CONFIG.maps.kohlental.resources.oil?.[0] ?? [];
  if (col != null) { k.tech.chainC = true; const r = applyAction(k, { type: 'build', building: 'pump', col, row }); if (r.ok) assert.equal(buildingAt(k, col, row).thawAt, undefined); }
  assert.match(toolNote(ID, 'pump'), /gefroren.*2 Wellen/);
  assert.equal(toolNote('kohlental', 'pump'), '');
  // QA 13.12. (SOFORT): after W23 a new pump thaws only after the finale (W25) – the tool says so before the build
  const at = (wave, phase) => Object.assign(camp(), { wave, phase });
  assert.match(toolNote(ID, 'pump', at(22, 'build')), /gefroren.*2 Wellen/, 'after W22 it still runs in W25');
  assert.match(toolNote(ID, 'pump', at(23, 'build')), /^⚠ Zu spät/);
  assert.match(toolNote(ID, 'pump', at(23, 'wave')), /gefroren.*2 Wellen/, 'built during W23 it thaws after W24');
  assert.match(toolNote(ID, 'pump', at(24, 'wave')), /^⚠ Zu spät/);
  assert.ok(EN.text['⚠ Zu spät: Die Pumpe taut erst nach dem Finale.'].startsWith('⚠') && EN.text['Gefroren bis nach dem Finale']);
  assert.match(readFileSync(new URL('../src/infomodel.js', import.meta.url), 'utf8'), /thawsTooLate\(state, b\.thawAt\) \? \[t\('Gefroren bis nach dem Finale'\)/);
  // QA 13.12. (POLISH, Polarnacht W24): a frozen pump shows 0/min, not the nominal „≈ 25/min“
  assert.match(readFileSync(new URL('../src/infomodel.js', import.meta.url), 'utf8'), /made: b\.status === 'frozen' \? 0 :/);
  const pumpDef = CONFIG.buildings.pump;
  assert.equal(factoryView({ recipe: pumpDef.recipe, time: pumpDef.recipe.time, input: {}, inCap: {}, output: {}, outCap: 6, made: 0 }).rate, '0/min');
  assert.ok(EN.text['Das Öl ist gefroren: Die Pumpe läuft erst {n} Wellen nach dem Bau.'] && EN.text['Gefroren · läuft nach Welle {n}'] && EN.text['🔥 {n} Brut verbrannt']);
  // the advice: without a running pump it names the lead time, with one the plain second way
  const b = { boss: 'colossus', brood: 'swarm', n: 12, hard: ['Großkaliber'], fire: true };
  assert.match(broodAct({ ...b, cold: 2 }), /taut erst 2 Wellen/);
  assert.match(broodAct({ ...b, cold: 0 }), /Oder ein Flammenwerfer/);
  const card = CONFIG.maps[ID].campaign.learn.find((l) => l.id === 'brood');
  assert.match(card.text, /gefroren/);
  assert.match(card.tip, /bis Welle 22/);
});

test('loading a v46 Polarnacht match starts it again at the new fjord; other maps keep their match', () => {
  const old = createState(7, ID, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 20, row: 4 }); // stood where the fjord is now
  old.wave = 9;
  old.saveVersion = 46;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'nordlager', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 46;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});
