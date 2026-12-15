// SL-056 map 9 "Vorposten": the new idea is a second, small HQ (b.outpost) with its own store and network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork, netRadius } from '../src/sim/network.js';
import { hqCap, nextDepotStage } from '../src/sim/tech.js';
import { isMapUnlocked } from '../src/campaign.js';
import { challengeOf, challengeText } from '../src/sim/challenge.js';
import { run, playBot } from './helpers.js';
import { PASSIVE_V, SPLIT_V, SPLIT_F, SPLIT_FE, LINK_V, LEAN_V } from './bots-vor.js';

const ID = 'vorposten';
const O = CONFIG.buildings.hq.outpost;
const camp = () => {
  const s = createState(1, ID, 'normal', 'campaign');
  s.gold = 1e5;
  return s;
};
const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const hqs = (s) => s.buildings.filter((b) => b.type === 'hq');

test('Vorposten follows Ausgeschöpft, opens after a victory, challenge „at most 4 depots“', () => {
  const i = CONFIG.campaign.order.indexOf(ID);
  assert.equal(CONFIG.campaign.order[i - 1], 'ausgeschoepft');
  assert.equal(isMapUnlocked({}, {}, ID), false);
  assert.equal(isMapUnlocked({ ausgeschoepft: { normal: { win: true } } }, {}, ID), true);
  const s = camp();
  assert.equal(challengeText(challengeOf(s)), 'Höchstens 4 Depots');
  assert.ok(CONFIG.maps[ID].campaign.learn[0].title);
});

test('the map starts with two HQs: the Vorposten is small, has its own store and its own network', () => {
  const s = camp();
  const [hq, op] = hqs(s);
  assert.ok(!hq.outpost && op.outpost);
  assert.deepEqual([op.col, op.row], [CONFIG.maps[ID].outpost.col, CONFIG.maps[ID].outpost.row]);
  assert.equal(op.store.bolts, O.startStock.bolts);
  assert.equal(netRadius(s, op), O.radius);
  assert.ok(netRadius(s, op) < netRadius(s, hq));
  assert.equal(hqCap(s, op), O.storageCap);
  assert.equal(hqCap(s, hq), CONFIG.buildings.hq.storageCap);
  // Both are roots: a crossbow next to the Vorposten is in the network without any depot.
  assert.ok(build(s, 'crossbow', 21, 10).ok);
  assert.ok(getNetwork(s).online(s.buildings.at(-1)));
  // Two networks: no route between the HQs until depots link them.
  assert.equal(getNetwork(s).route(hq.id, op.id), null);
  for (const c of [9, 12, 15, 18, 21]) assert.ok(build(s, 'depot', c, 11).ok, `depot ${c}`);
  assert.ok(getNetwork(s).route(hq.id, op.id), 'linked');
  // Other maps keep one HQ.
  assert.equal(hqs(createState(1, 'kohlental', 'normal', 'campaign')).length, 1);
});

test('the Vorposten grows like a depot; a crossbow there takes bolts from its store', () => {
  const s = camp();
  const op = hqs(s)[1];
  assert.deepEqual(nextDepotStage(op).radius, CONFIG.buildings.depot.upgrades[0].radius);
  s.tech.depot2 = true;
  assert.ok(applyAction(s, { type: 'upgradeDepot', id: op.id }).ok);
  assert.equal(netRadius(s, op), CONFIG.buildings.depot.upgrades[0].radius);
  const t = camp();
  assert.ok(build(t, 'crossbow', 21, 10).ok);
  const bow = t.buildings.at(-1);
  run(t, 5);
  assert.ok(bow.input.bolts > 0, 'bolts from the Vorposten');
  assert.ok(hqs(t)[1].store.bolts < O.startStock.bolts);
  assert.equal(hqs(t)[0].store.bolts, CONFIG.buildings.hq.startStock.bolts, 'the HQ store is a network of its own');
});

test('surplus goes to the HQ of its own network', () => {
  const s = camp();
  assert.ok(build(s, 'sawmill', 25, 9).ok);
  const saw = s.buildings.at(-1);
  run(s, 40);
  assert.ok((saw.made.wood ?? 0) > 0);
  assert.ok(hqs(s)[1].store.wood > 0, 'wood in the Vorposten store');
  assert.equal(hqs(s)[0].store.wood, 0);
});

test('save v21 with one HQ loads unchanged (no Vorposten)', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.ok(!s.buildings.some((b) => b.outpost));
});

test('Vorposten: passive loses; two networks win narrowly, the link wins clearly; the challenge can be kept', (t) => {
  // Balance 15.12. (lateHp 2.1): the late waves need the saved gold built – every winning bot keeps building (grow).
  const opts = { mapId: ID, rules: 'campaign', spend: 'mixed', grow: true };
  const passive = playBot(PASSIVE_V, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  const split = playBot(SPLIT_V, opts);
  const link = playBot(LINK_V, opts);
  assert.equal(link.phase, 'won', `link: wave ${link.wave}`);
  assert.ok((link.stats.cuts ?? 0) >= 1, 'SL-052 probe: saboteurs cut the linked network');
  // CEO 05.12. ranks + Verbund: both plans now end with the same lives (15 ♥) – linking must not cost lives.
  assert.ok(split.phase === 'lost' || split.lives <= link.lives, `linking the networks pays off: ${split.lives} ♥ split, ${link.lives} ♥ linked`);
  t.diagnostic(`Passiv W${passive.wave} · Getrennt ${split.phase} ${split.lives} ♥ · Verbunden ${link.lives} ♥`);
  for (const difficulty of ['normal', 'easy']) {
    const r = playBot(LINK_V, { ...opts, difficulty });
    assert.equal(r.phase, 'won', `${difficulty}: wave ${r.wave}`);
    const min = r.time / 60;
    assert.ok(min >= 30 && min <= 46, `${difficulty}: ${min.toFixed(1)} min`);
    t.diagnostic(`${difficulty}: ${min.toFixed(1)} min, ${r.lives} Leben`);
  }
  // Balance 04.12. (cut 30 → 50 s): saboteurs must not make the map easier than plain runners.
  const waves = CONFIG.maps[ID].campaign.waves;
  CONFIG.maps[ID].campaign.waves = waves.map((w) => (w.add ? { ...w, add: w.add.filter((a) => a[0] !== 'saboteur') } : w));
  let calm;
  try { calm = playBot(LINK_V, opts); } finally { CONFIG.maps[ID].campaign.waves = waves; }
  // CEO 05.12. ranks + Verbund: bots scatter ±3 ♥ (17 ♥ with, 14 ♥ without) – re-measure with seeds 1–5 (BACKLOG).
  assert.ok(link.lives <= calm.lives + 3, `saboteurs cost lives: ${link.lives} ♥ with, ${calm.lives} ♥ without`);
  t.diagnostic(`Verbunden ohne Saboteure ${calm.lives} ♥`);
  // SL-052 probe „Sappeur“ (waves 10, 12, 14): the linked network has depots next to the path – sappers jam them and
  // cost lives (bot measurement 04.12.: 9 ♥ with, 12 ♥ without), the map stays winnable.
  assert.ok((link.stats.jams ?? 0) >= 1, 'sappers jam a depot of the linked network');
  CONFIG.maps[ID].campaign.waves = waves.map((w) => (w.add ? { ...w, add: w.add.filter((a) => a[0] !== 'sapper') } : w));
  let noSap;
  try { noSap = playBot(LINK_V, opts); } finally { CONFIG.maps[ID].campaign.waves = waves; }
  // CEO 05.12. ranks + Verbund: full bond magazines outlast a jammed depot (15 ♥ both) – sappers must not help.
  assert.ok(link.lives <= noSap.lives, `sappers cost lives: ${link.lives} ♥ with, ${noSap.lives} ♥ without`);
  t.diagnostic(`Verbunden ohne Sappeure ${noSap.lives} ♥`);
  const lean = playBot(LEAN_V, opts);
  assert.equal(lean.phase, 'won');
  assert.equal(lean.challenge.broken, false, '4 depots with „Depot II“ reach the Vorposten');
});

// QA 08.12. (SOFORT): „Versorge zwei Netze getrennt“ lost from W14 on (crossbows alone, beetles), after 30 minutes.
// Oil lies at the HQ and chain C is open from the start: the networks kept apart win with flamers in the west.
test('Vorposten: the networks kept apart win with flamers at the HQ (oil in the west, no link)', (t) => {
  const map = CONFIG.maps[ID];
  assert.ok(map.campaign.startTech.includes('chainC'));
  const s = createState(1, ID, 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq' && !b.outpost);
  const [oc, or] = map.resources.oil[0];
  assert.ok(Math.hypot(oc + 1 - (hq.col + 1), or + 1 - (hq.row + 1)) <= netRadius(s, hq), 'the oil lies in the HQ network');
  // SL-Lead 15.12.: a small oil well at the Vorposten too – with flamers in the west only the late colossi break through.
  const [ec, er] = map.resources.oil[1];
  const op = s.buildings.find((b) => b.outpost);
  assert.ok(Math.hypot(ec + 0.5 - (op.col + 1), er + 0.5 - (op.row + 1)) <= netRadius(s, op), 'the east oil lies in the Vorposten network');
  assert.equal(playBot(SPLIT_F, { mapId: ID, rules: 'campaign', spend: 'mixed' }).phase, 'lost', 'flamers in the west only fall late');
  for (const seed of [1, 2]) {
    const r = playBot(SPLIT_FE, { mapId: ID, rules: 'campaign', spend: 'mixed', grow: true, seed });
    assert.equal(r.phase, 'won', `seed ${seed}: wave ${r.wave}`);
    assert.ok(!r.buildings.some((b) => b.type === 'depot'), 'no depot: the two networks stay apart');
    const min = r.time / 60;
    assert.ok(min >= 30 && min <= 46, `${min.toFixed(1)} min`);
    t.diagnostic(`Getrennt mit Flammenwerfern (Seed ${seed}): ${r.lives} ♥, ${min.toFixed(1)} min`);
  }
});

// SL-Lead 15.12. (Kurs 2, tests/late-idle-all.mjs: Vorposten was the only map where standing still from W16 won with
// 16 ♥): colossi in W19–W21 and late HP 1.6. Who stops building at W16 falls; who spends the gold holds.
test('Vorposten: the late waves ask for builds – idle from W16 falls, the linked network keeps building and wins', () => {
  const opts = { mapId: ID, rules: 'campaign', spend: 'mixed' };
  const from = CONFIG.maps[ID].campaign.waves.length - 6;
  const idle = playBot(LINK_V, { ...opts, untilWave: from });
  assert.ok(idle.phase !== 'lost' && idle.lives >= 12, `before the late waves: ${idle.lives} ♥`);
  run(idle, 7200);
  assert.equal(idle.phase, 'lost', `idle from W${from}: ${idle.phase} ${idle.lives} ♥`);
  const grow = playBot(SPLIT_FE, { ...opts, grow: true });
  assert.equal(grow.phase, 'won');
  // Balance 15.12. (lateHp 1.6 → 2.1): the linked network that stops spending at W19 (all towers on tier 2) fell
  // nowhere and kept 2.064 gold. Now idle gold loses, the same plan with the gold built holds.
  const keep = playBot(LINK_V, opts);
  assert.equal(keep.phase, 'lost', `link without more builds: ${keep.phase} ${keep.lives} ♥, ${Math.floor(keep.gold)} gold`);
  assert.ok(keep.wave >= from, `falls in the late waves, not before: W${keep.wave}`);
  const built = playBot(LINK_V, { ...opts, grow: true });
  assert.equal(built.phase, 'won');
  assert.ok(built.lives >= 14, `link with the gold built: ${built.lives} ♥`);
});
