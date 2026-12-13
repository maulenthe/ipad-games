// HQ mit Weiche (Paket E Scheibe 2, SL 1.1 Punkt 4; probe 09.12., rollout 12.12.): on the maps in CONFIG.hqBranches the first HQ
// upgrade is a choice, three tiers each. Leitstelle = wider and faster network. Zeughaus = the network stays small,
// every heavy tower (all but the crossbow) deals more damage. Other maps and the Vorposten keep the plain stages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { depotStats, netRadius } from '../src/sim/network.js';
import { nextDepotStage, checkDepotUpgrade, depotBranching } from '../src/sim/tech.js';
import { armsMul } from '../src/sim/towers.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { depotView } from '../src/depotview.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { BRIDGE_R, WEST_R } from './bots-rost.js';
import { ROWS } from './lesson-margins.mjs';

const H = CONFIG.buildings.hq;
const [LS, ZH] = H.branches;

/** Rostfluss with gold and „Depot II“; the HQ at (13,12), a crossbow and a mortar next to it (no ammo needed). */
function match(mapId = 'rostfluss') {
  const s = createState(1, mapId, 'normal', 'campaign');
  s.gold = 5000;
  s.tech.depot2 = true;
  s.tech.chainB = true;
  const hq = s.buildings.find((b) => b.type === 'hq');
  const build = (building, col, row) => {
    const r = applyAction(s, { type: 'build', building, col, row });
    assert.ok(r.ok, `${building} @${col},${row}: ${r.reason}`);
    return s.buildings.find((b) => b.id === r.id);
  };
  return { s, hq, bow: mapId === 'rostfluss' ? build('crossbow', 12, 10) : null, mortar: mapId === 'rostfluss' ? build('mortar', 16, 10) : null };
}

test('the ways stand on 5 maps from map 3 on; they trade the network against heavy damage at the same price', () => {
  assert.deepEqual(CONFIG.hqBranches, ['kupferschlucht', 'rostfluss', 'eisenkessel', 'gletscher', 'nordlager']);
  for (const id of CONFIG.hqBranches) assert.ok(CONFIG.maps[id]?.campaign, `${id} is a campaign map`);
  assert.equal(LS.tiers.length, 3);
  assert.equal(ZH.tiers.length, 3);
  for (let i = 0; i < 3; i++) {
    assert.ok(LS.tiers[i].radius > ZH.tiers[i].radius && LS.tiers[i].throughput > ZH.tiers[i].throughput, `tier ${i + 2}: Leitstelle has the bigger network`);
    assert.equal(LS.tiers[i].cost, ZH.tiers[i].cost, 'both ways cost the same – the choice is the trade-off');
    assert.equal(ZH.tiers[i].radius, H.depot.radius, 'the Zeughaus never grows the network');
  }
  assert.ok(ZH.tiers.every((st, i) => st.arms > (ZH.tiers[i - 1]?.arms ?? 0)), 'every Zeughaus tier adds damage');
  // the first two Leitstelle tiers are the old HQ II and III: bots and the advice („HQ ausbauen“) keep their values
  for (let i = 0; i < 2; i++) for (const k of ['radius', 'throughput', 'cost']) assert.equal(LS.tiers[i][k], H.upgrades[i][k]);
  assert.ok(LS.tiers[2].cost > 2 * LS.tiers[1].cost, 'tier IV is a late sink for spare gold');
  assert.deepEqual(ZH.skip, ['crossbow']);
  const en = EN.config.buildings.hq.branches;
  assert.equal(en.length, 2);
  assert.ok(en.every((w) => w.name && w.desc));
});

test('the first HQ upgrade picks the way, tiers III and IV follow it; the Vorposten and other maps keep the stages', () => {
  const { s, hq } = match();
  assert.ok(depotBranching(s, hq));
  assert.equal(nextDepotStage(hq, s, 1).arms, ZH.tiers[0].arms, 'the panel can show both ways before the choice');
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 1 }).ok);
  assert.equal(s.gold, gold - ZH.tiers[0].cost);
  assert.equal(hq.branch, 1);
  assert.equal(netRadius(s, hq), ZH.tiers[0].radius);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 0 }).ok, 'a later tap follows the Zeughaus');
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok);
  assert.equal(hq.level, 4);
  assert.deepEqual(depotStats(hq), ZH.tiers[2]);
  assert.equal(checkDepotUpgrade(s, hq).rule, 'max');
  s.endless = true; // endless HQ IV/V do not stack on a way
  assert.equal(nextDepotStage(hq, s), null);
  // Vorposten (Nordlager) and an HQ on another map: plain stages, no way; the main HQ of Nordlager picks a way
  const nord = createState(1, 'nordlager', 'normal', 'campaign');
  for (const b of nord.buildings.filter((x) => x.type === 'hq')) assert.equal(depotBranching(nord, b), !b.outpost);
  const { s: k, hq: kh } = match('kohlental');
  assert.equal(depotBranching(k, kh), false);
  assert.ok(applyAction(k, { type: 'upgradeDepot', id: kh.id }).ok);
  assert.equal(kh.branch, undefined);
  assert.deepEqual(depotStats(kh), H.upgrades[0]);
});

test('Zeughaus: heavy towers in the network hit harder, the crossbow does not; Leitstelle widens the network', () => {
  const { s, hq, bow, mortar } = match();
  assert.equal(armsMul(s, mortar), 1, 'no way yet');
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 1 }).ok);
  assert.equal(armsMul(s, mortar), 1 + ZH.tiers[0].arms);
  assert.equal(armsMul(s, bow), 1, 'the crossbow is skipped');
  // the bonus counts in the hit (after armour, like the rank): a runner takes 15 % more from the mortar
  spawnEnemy(s, 'runner', 100);
  const e = s.enemies.at(-1);
  const hp = e.hp;
  damageEnemy(s, e, 10, mortar);
  const byMortar = hp - e.hp;
  spawnEnemy(s, 'runner', 100);
  const f = s.enemies.at(-1);
  damageEnemy(s, f, 10, bow);
  assert.ok(Math.abs(byMortar - (hp - f.hp) * (1 + ZH.tiers[0].arms)) < 1e-9, `${byMortar} vs ${hp - f.hp}`);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id }).ok);
  assert.equal(armsMul(s, mortar), 1 + ZH.tiers[1].arms, 'the next tier counts at once');
  const { s: l, hq: lh, mortar: m2 } = match();
  assert.ok(applyAction(l, { type: 'upgradeDepot', id: lh.id, branch: 0 }).ok);
  assert.equal(netRadius(l, lh), LS.tiers[0].radius);
  assert.equal(armsMul(l, m2), 1, 'no damage on the Leitstelle way');
});

test('the HQ panel shows the Zeughaus damage before → after and at the top', () => {
  const now = { radius: 4, throughput: 6, store: 0, arms: 0 };
  const way = (w) => ({ name: w.name, icon: w.icon, desc: w.desc, next: { level: 2, cost: w.tiers[0].cost, store: 0, arms: Math.round((w.tiers[0].arms ?? 0) * 100), radius: w.tiers[0].radius, throughput: w.tiers[0].throughput, tech: null } });
  const v = depotView({ kind: 'hq', level: 1, stages: 4, load: 0.2, loadLevel: 'ok', now, next: way(LS).next, ways: H.branches.map(way), branch: null, gold: 100 });
  assert.deepEqual(v.ways.map((w) => w.name), [LS.name, ZH.name]);
  assert.equal(v.ways[0].next.rows.find((r) => r.key === 'damage'), undefined, 'Leitstelle: no damage row');
  const dmg = v.ways[1].next.rows.find((r) => r.key === 'damage');
  assert.deepEqual([dmg.from, dmg.to], [0, 15]);
  const top = depotView({ kind: 'hq', level: 4, stages: 4, load: 0.2, loadLevel: 'ok', now: { radius: 4, throughput: 12, store: 0, arms: 45 }, next: null, branch: ZH, gold: 0 });
  assert.match(top.doneText, /\+45/);
  assert.equal(top.pathName, `${ZH.icon} ${ZH.name}`);
});

test('bots: the Zeughaus does not carry the crossbow-only west bank; the bridge bot wins on both ways', () => {
  const hqWay = (way) => [0, 1, 2].map(() => ['upgradeDepot', 13, 12, way]);
  const opts = { mapId: 'rostfluss', rules: 'campaign', spend: true };
  for (const way of [0, 1]) {
    const west = playBot([...WEST_R, ...hqWay(way)], opts);
    assert.equal(west.phase, 'lost', `west bank + ${H.branches[way].name}: wave ${west.wave}`);
    const bridge = playBot([...BRIDGE_R, ...hqWay(way)], opts);
    assert.equal(bridge.phase, 'won', H.branches[way].name);
    assert.ok(bridge.lives >= 15, `${H.branches[way].name}: ${bridge.lives} ♥`);
    assert.equal(bridge.buildings.find((b) => b.type === 'hq').level, 4, 'the bot reaches tier IV – gold has a use');
  }
});

test('QA-Spaß 09.12.: each way names what it brings here – Leitstelle its new land, Zeughaus the towers it reaches', async () => {
  const { wayGain } = await import('../src/netplan.js');
  const { getNetwork } = await import('../src/sim/network.js');
  const { s, hq, mortar } = match();
  const land = wayGain(s, hq, 0);
  assert.equal(land.kind, 'land');
  assert.ok(land.tiles.length > 0, 'radius 4 → 5 reaches new tiles');
  const net = getNetwork(s);
  assert.ok(land.tiles.every(([c, r]) => !net.covered(c, r)), 'only tiles the network does not cover yet');
  assert.match(land.text, /^Neues Land: \+\d+ Felder/);
  const arms = wayGain(s, hq, 1);
  assert.equal(arms.kind, 'arms');
  assert.deepEqual(arms.arms.map((a) => a.id), [mortar.id], 'the crossbow is skipped');
  assert.equal(arms.text, `Trifft härter: 1 Turm (${CONFIG.buildings.mortar.short})`);
  assert.equal(hq.level ?? 1, 1, 'the preview changes nothing');
  assert.equal(getNetwork(s).covered(land.tiles[0][0], land.tiles[0][1]), false);
  // an Arsenal brings no land and no damage: in the build phase its line is the store trial (storetrial.test.js)
  const put = applyAction(s, { type: 'build', building: 'depot', col: 15, row: 14 });
  assert.ok(put.ok, put.reason);
  const depot = s.buildings.find((b) => b.id === put.id);
  assert.ok(depot, 'depot built');
  assert.equal(wayGain(s, depot, 1).kind, 'store');
  assert.ok(wayGain(s, depot, 1).trial);
  assert.equal(wayGain(s, depot, 0).kind, 'land');
  // the panel model carries the line to the card
  const v = depotView({ kind: 'hq', level: 1, stages: 4, load: 0, loadLevel: 'ok', now: { radius: 4, throughput: 6, arms: 0 }, gold: 500,
    ways: [{ name: 'L', icon: '⇄', desc: '', gain: land, next: { level: 2, cost: 80, radius: 5, throughput: 10 } },
      { name: 'Z', icon: '✦', desc: '', gain: wayGain(s, depot, 1), next: { level: 2, cost: 80, radius: 4, throughput: 8, arms: 15 } }] });
  assert.deepEqual(v.ways.map((w) => w.gain?.kind ?? null), ['land', 'store']);
  for (const k of ['Noch kein Turm betroffen', 'Trifft härter: 1 Turm ({names})', 'Trifft härter: {n} Türme ({names})', 'Neues Land: {gain}', 'Kein neues Land in Reichweite']) assert.ok(EN.text[k], k);
});

test('QA-Spaß 09.12. (Weiche 7/10): the tower spots of the Leitstelle stay marked until towers stand there, 3 waves at most', async () => {
  const { stageGain, freshSpots, spotsLabel } = await import('../src/netplan.js');
  const { s, hq } = match();
  const gain = stageGain(s, hq, 0);
  assert.ok(gain.spots.length >= 2, `${gain.spots.length} new tower spots`);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 0 }).ok);
  const kept = { spots: gain.spots, wave: s.wave };
  assert.deepEqual(freshSpots(s, kept), gain.spots, 'all spots are free after the purchase');
  const spot = gain.spots.find(([c, r]) => applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok);
  assert.ok(spot, 'a crossbow fits on a new spot');
  assert.equal(freshSpots(s, kept).length, gain.spots.length - 1, 'a built spot is no longer marked');
  assert.ok(!freshSpots(s, kept).some(([c, r]) => c === spot[0] && r === spot[1]));
  s.wave = kept.wave + CONFIG.landSpotWaves - 1;
  assert.ok(freshSpots(s, kept).length > 0, 'still marked in the last wave');
  s.wave = kept.wave + CONFIG.landSpotWaves;
  assert.deepEqual(freshSpots(s, kept), [], 'gone after CONFIG.landSpotWaves waves');
  assert.deepEqual(freshSpots(s, null), []);
  assert.equal(spotsLabel(7), '7 neue Turmplätze ›');
  assert.equal(spotsLabel(1), '1 neuer Turmplatz ›');
  for (const k of ['1 neuer Turmplatz ›', '{n} neue Turmplätze ›']) assert.ok(EN.text[k], k);
  // the Zeughaus opens no land: nothing to mark
  const z = match();
  assert.equal(stageGain(z.s, z.hq, 1).spots.length, 0);
});

// QA 09.12. (SOFORT): „Seite neu laden, Weiterspielen: Chip und Punkte fehlen.“ The spots live in the state and the save.
test('QA 09.12.: the kept tower spots of the Leitstelle survive save and load; an old save without them loads', async () => {
  const { stageGain, freshSpots } = await import('../src/netplan.js');
  const { serialize, deserialize } = await import('../src/sim/save-format.js');
  const { s, hq } = match();
  const gain = stageGain(s, hq, 0);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 0, spots: gain.spots }).ok);
  assert.deepEqual(s.landKept, { spots: gain.spots, wave: s.wave });
  const back = deserialize(serialize(s));
  assert.deepEqual(freshSpots(back, back.landKept), gain.spots, 'same spots after a reload');
  const old = JSON.parse(serialize(s));
  delete old.landKept;
  const loaded = deserialize(JSON.stringify(old));
  assert.equal(loaded.landKept, undefined);
  assert.deepEqual(freshSpots(loaded, loaded.landKept), []);
  // the Zeughaus (no spots) keeps the last land stage as it was
  const z = match();
  assert.ok(applyAction(z.s, { type: 'upgradeDepot', id: z.hq.id, branch: 1, spots: [] }).ok);
  assert.equal(z.s.landKept, undefined);
});

// CEO 12.12. („HQ mit Weiche bleibt“, QA 6/10: „für ein fertiges Netz ist das Zeughaus die einzige Wahl“): the
// Leitstelle widens every depot and comes without research – early it carries a leaner network, late the Zeughaus pays.
test('Leitstelle: every depot reaches further (not the HQ itself, not on the Zeughaus); tier I needs no research', async () => {
  const { s, hq } = match();
  s.tech.depot2 = false;
  const put = applyAction(s, { type: 'build', building: 'depot', col: 15, row: 14 });
  assert.ok(put.ok, put.reason);
  const depot = s.buildings.find((b) => b.id === put.id);
  const base = CONFIG.buildings.depot.depot.radius;
  assert.equal(netRadius(s, depot), base);
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 0 }).ok, 'tier I without „Depot II“');
  assert.equal(netRadius(s, depot), base + LS.tiers[0].reach, 'the depot reaches further');
  assert.equal(netRadius(s, hq), LS.tiers[0].radius, 'the HQ grows by its own tier only');
  assert.equal(checkDepotUpgrade(s, hq).rule, 'tech', 'tier II still needs „Depot II“');
  assert.ok(LS.tiers.every((st) => st.reach >= 1) && LS.tiers[2].reach > LS.tiers[1].reach, 'tier IV reaches further still');
  const z = match();
  z.s.tech.depot2 = false;
  assert.ok(applyAction(z.s, { type: 'upgradeDepot', id: z.hq.id, branch: 1 }).ok, 'the Zeughaus too: the choice comes early');
  const d2 = applyAction(z.s, { type: 'build', building: 'depot', col: 15, row: 14 });
  assert.equal(netRadius(z.s, z.s.buildings.find((b) => b.id === d2.id)), base, 'no reach on the Zeughaus');
  // the card shows the reach before → after; at the top it stands in the summary
  const v = depotView({ kind: 'hq', level: 1, stages: 4, load: 0, loadLevel: 'ok', now: { radius: 4, throughput: 6, arms: 0, reach: 0 }, gold: 500,
    next: { level: 2, cost: 80, radius: 5, throughput: 10, reach: 1, tech: null } });
  const row = v.next.rows.find((r) => r.key === 'reach');
  assert.deepEqual([row.from, row.to, row.label], [0, 1, CONFIG.panel.depot.reachLabel]);
  assert.equal(v.next.price, '80 Gold', 'no lock on tier I');
  const top = depotView({ kind: 'hq', level: 4, stages: 4, load: 0, loadLevel: 'ok', now: { radius: 7, throughput: 22, reach: 2 }, next: null, gold: 0 });
  assert.match(top.doneText, /Jedes Depot \+2/);
  assert.ok(EN.config.panel.depot.reachLabel);
});

test('bots: each way has its moment – Leitstelle early carries 4 depots and the star, Zeughaus carries a finished network', async () => {
  const { LEIT_R } = await import('./bots-rost.js');
  const { run } = await import('./helpers.js');
  const { isOver } = await import('../src/sim/state.js');
  const opts = { mapId: 'rostfluss', rules: 'campaign', spend: true };
  const depots = (s) => s.buildings.filter((b) => b.type === 'depot').length;
  const leit = playBot(LEIT_R, opts);
  assert.equal(leit.phase, 'won');
  assert.equal(depots(leit), 4);
  assert.equal(leit.challenge.broken, false, 'the third star with the south-east mortars');
  assert.ok(leit.lives >= 17, `Leitstelle early: ${leit.lives} ♥`);
  // the same layout on the Zeughaus: the far-bank depot cannot link over the bridge
  assert.throws(() => playBot(LEIT_R.map((o) => (o[0] === 'upgradeDepot' ? [...o.slice(0, 3), 1] : o)), opts), /23,14/);
  // a finished network (bridge bot at W11), then only the HQ way, no more building: the Zeughaus holds
  const base = playBot(BRIDGE_R, { ...opts, untilWave: 11 });
  const lives = (way) => {
    const s = structuredClone(base);
    const h = s.buildings.find((b) => b.type === 'hq');
    while (applyAction(s, { type: 'upgradeDepot', id: h.id, branch: way }).ok);
    while (!isOver(s)) run(s, 5);
    return s.lives;
  };
  const [l, z] = [lives(0), lives(1)];
  assert.ok(z >= l + 8, `finished network: Zeughaus ${z} ♥, Leitstelle ${l} ♥`);
});

test('rollout 12.12.: an HQ an old save already raised on the plain stages keeps them; a fresh HQ picks a way', () => {
  const { s, hq } = match('eisenkessel');
  assert.ok(depotBranching(s, hq), 'a fresh HQ on Eisenkessel picks a way');
  hq.level = 2; // a save from before the rollout: HQ II without a way
  assert.equal(depotBranching(s, hq), false);
  assert.deepEqual(nextDepotStage(hq, s), { level: 3, ...H.upgrades[1] });
  assert.equal(checkDepotUpgrade(s, hq, 1).rule, 'max', 'no „Depot III“ on Eisenkessel: the old HQ stays at stage II');
  assert.equal(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 1 }).ok, false);
  assert.equal(hq.branch, undefined);
  assert.deepEqual(depotStats(hq), H.upgrades[0]);
});

test('rollout 12.12.: with the HQ on the Zeughaus the lesson bots still lose, the main bots still win', () => {
  const zh = (s, b) => (b?.type === 'hq' ? 1 : 0);
  for (const [mapId, label, orders, opts] of ROWS) {
    if (!CONFIG.hqBranches.includes(mapId) || mapId === 'rostfluss') continue; // Rostfluss: own test above
    const main = ROWS.find((r) => r[0] === mapId)[1] === label; // the first row of a map is its main bot
    const s = playBot(orders, { ...opts, way: zh });
    if (main) assert.equal(s.phase, 'won', `${mapId} ${label}: main bot wins with the Zeughaus`);
    else {
      const old = CONFIG.hqBranches;
      CONFIG.hqBranches = [];
      let plain;
      try { plain = playBot(orders, opts); } finally { CONFIG.hqBranches = old; }
      if (plain.phase === 'lost') assert.equal(s.phase, 'lost', `${mapId} ${label}: the lesson still loses with the Zeughaus`);
      else assert.ok(s.lives <= plain.lives + 4, `${mapId} ${label}: ${s.lives} ♥ with the Zeughaus, ${plain.lives} ♥ without ways`);
    }
  }
});
