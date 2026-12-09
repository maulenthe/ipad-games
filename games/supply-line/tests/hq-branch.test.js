// Probe „HQ mit Weiche“ (Paket E Scheibe 2, SL 1.1 Punkt 4, 09.12.): on the maps in CONFIG.hqBranches the first HQ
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

test('the probe runs on Rostfluss only; the ways trade the network against heavy damage at the same price', () => {
  assert.deepEqual(CONFIG.hqBranches, ['rostfluss']);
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
  // Vorposten (Nordlager) and an HQ on another map: plain stages, no way
  const nord = createState(1, 'nordlager', 'normal', 'campaign');
  for (const b of nord.buildings.filter((x) => x.type === 'hq')) assert.equal(depotBranching(nord, b), false);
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
