// SLC-022 Feldzug-Karte – Probe Kapitel I (CEO 05.12.): the campaign as a net. Every won map supplies one thing; before
// a start the player takes one delivery from a won neighbour (src/sim/front.js, action 'supply').
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { hqCap, techCost, techAllowed, switchLadder } from '../src/sim/tech.js';
import { ladderText } from '../src/techdelta.js';
import { buildCost } from '../src/sim/talents.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { migrate } from '../src/sim/migrate.js';
import { frontNeighbours, bestStars, supplyOf, supplyOffers, defaultSupply, deliveryLine, deliveryWhat, deliveryPlan, kitWorth, applySupply } from '../src/sim/front.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { PASSIVE_K, TESLA_K } from './bots-kupfer.js';
import { PASSIVE_R, BRIDGE_R } from './bots-rost.js';
import { PASSIVE_E, BOTH_E } from './bots-eisen.js';

const CH1 = CONFIG.campaign.order.slice(0, 5);
const won = (lives = false, challenge = false) => ({ normal: { win: true, lives, challenge } });
const hq = (s) => s.buildings.find((b) => b.type === 'hq' && !b.outpost);
const freeSpot = (s, type) => {
  for (let r = 0; r < s.world.rows; r++) for (let c = 0; c < s.world.cols; c++) if (checkPlacement(s, type, c, r).ok) return [c, r];
  throw new Error('no spot');
};

test('chapter I is a net of 5 maps: every map has a line, Rostfluss and Eisenkessel get a real choice', () => {
  for (const id of CONFIG.campaign.order) {
    assert.ok(frontNeighbours(id).length >= 1, id);
    assert.ok(CONFIG.campaignNet.supply[id], `${id} supplies something`);
  }
  assert.deepEqual(frontNeighbours('kohlental'), ['messingkueste']);
  // In campaign order the maps before Rostfluss and Eisenkessel are won, so two of their neighbours deliver.
  assert.deepEqual(frontNeighbours('rostfluss'), ['messingkueste', 'kupferschlucht', 'eisenkessel']);
  assert.deepEqual(frontNeighbours('eisenkessel'), ['kupferschlucht', 'rostfluss', 'bergpass']);
});

test('more stars, a better delivery: the kit from 1 star, more of it from 2 stars', () => {
  assert.equal(bestStars({}, 'kohlental'), 0);
  assert.equal(bestStars({ kohlental: { easy: { win: true, lives: true, challenge: true }, normal: { win: true } } }, 'kohlental'), 3);
  assert.equal(supplyOf('kohlental', 0), null);
  assert.deepEqual(supplyOf('kohlental', 1), { from: 'kohlental', stars: 1, name: 'Armbrust-Trupp', kits: { crossbow: 1 }, plus: null,
    gold: 0, swapped: [] });
  assert.deepEqual(supplyOf('kohlental', 2).kits, { crossbow: 2 });
  assert.deepEqual(supplyOf('kohlental', 3).kits, { crossbow: 3 });
  assert.deepEqual(supplyOf('messingkueste', 3).kits, { depot: 4 });
  assert.deepEqual(supplyOf('kupferschlucht', 1).kits, { switch: 1 });
  assert.equal(supplyOf('kupferschlucht', 1).plus, null);
  assert.deepEqual(supplyOf('kupferschlucht', 3).plus, { kind: 'fp', good: null, n: 100 });
  assert.deepEqual(supplyOf('rostfluss', 2), { from: 'rostfluss', stars: 2, name: 'Holzkette', kits: { sawmill: 1, boltshop: 1 },
    plus: { kind: 'good', good: 'wood', n: 30 }, gold: 0, swapped: [] });
  assert.deepEqual(supplyOf('eisenkessel', 3).plus, { kind: 'good', good: 'iron', n: 40 });
  assert.equal(supplyOf('bergpass', 0), null);
});

test('every kit changes a different part of the opening and says so', () => {
  const kinds = new Set();
  for (const id of CH1) {
    const o = supplyOf(id, 1);
    kinds.add(Object.keys(o.kits).join());
    assert.ok(deliveryPlan(o).length > 10, `${id} names its plan`);
  }
  assert.equal(kinds.size, CH1.length, 'five different kits');
  assert.equal(kitWorth(supplyOf('messingkueste', 3)), 160);
  assert.equal(kitWorth(supplyOf('kupferschlucht', 3)), 0, 'a Weiche has no gold price');
  assert.equal(deliveryWhat(supplyOf('kohlental', 1)), '1× Armbrust gratis');
  assert.equal(deliveryWhat(supplyOf('kupferschlucht', 2)), '1 Weiche gratis · +50 FP');
  assert.equal(deliveryWhat(supplyOf('rostfluss', 3)), '1× Sägewerk gratis · 1× Werkstatt gratis · +60 Holz im HQ');
});

test('only won neighbours deliver; best stars first; the map played last is the default', () => {
  const stars = { kohlental: won(true), messingkueste: won(true, true), kupferschlucht: won() };
  assert.deepEqual(supplyOffers(stars, 'messingkueste').map((o) => [o.from, o.stars]), [['kohlental', 2], ['kupferschlucht', 1]]);
  assert.deepEqual(supplyOffers(stars, 'rostfluss').map((o) => [o.from, o.stars]), [['messingkueste', 3], ['kupferschlucht', 1]]);
  assert.deepEqual(supplyOffers({}, 'messingkueste'), [], 'first start of map 2 without a won Kohlental: nothing');
  const offers = supplyOffers(stars, 'rostfluss');
  assert.equal(defaultSupply(offers, 'kupferschlucht').from, 'kupferschlucht', '„Weiter“ after Kupferschlucht brings its delivery');
  assert.equal(defaultSupply(offers, 'kohlental').from, 'messingkueste', 'else the best one');
  assert.equal(defaultSupply([], 'kohlental'), null);
  assert.equal(deliveryLine(offers[0]), 'Lieferung aus Messingküste: Depot-Kolonne – 4× Depot gratis');
  assert.equal(deliveryLine(supplyOf('kohlental', 2)), 'Lieferung aus Kohlental: Armbrust-Trupp – 2× Armbrust gratis');
});

test('a kit builds for free, the kit tower comes loaded, a kit building refunds nothing', () => {
  const s = createState(1, 'messingkueste', 'normal', 'campaign');
  assert.ok(applyAction(s, { type: 'supply', from: 'kohlental', stars: 2 }).ok);
  assert.deepEqual(s.kits, { crossbow: 2 });
  assert.equal(buildCost(s, 'crossbow'), 0);
  const spot = freeSpot(s, 'crossbow');
  const gold = s.gold;
  const r = applyAction(s, { type: 'build', building: 'crossbow', col: spot[0], row: spot[1] });
  assert.ok(r.ok, r.reason);
  assert.equal(s.gold, gold, 'free');
  const tw = s.buildings.find((b) => b.id === r.id);
  assert.equal(tw.input.bolts, CONFIG.buildings.crossbow.inCap.bolts, 'loaded');
  assert.equal(tw.invested, 0);
  assert.deepEqual(s.kits, { crossbow: 1 });
  const d = applyAction(s, { type: 'demolish', id: r.id });
  assert.equal(d.refund, 0, 'no gold out of a kit');
  const spot2 = freeSpot(s, 'crossbow');
  applyAction(s, { type: 'build', building: 'crossbow', col: spot2[0], row: spot2[1] });
  assert.deepEqual(s.kits, {}, 'all used');
  assert.equal(buildCost(s, 'crossbow'), CONFIG.buildings.crossbow.cost, 'then the normal price');
});

test('the Forschungsakte makes the first Weiche free, without a lab; the next one costs the first price of the ladder', () => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  assert.ok(applyAction(s, { type: 'supply', from: 'kupferschlucht', stars: 1 }).ok);
  const sw = Object.keys(CONFIG.tech.nodes).filter((id) => CONFIG.tech.nodes[id].pair && techAllowed(s, id) && !CONFIG.tech.nodes[id].requires.length && !CONFIG.tech.nodes[id].anyOf);
  assert.ok(sw.length >= 2, 'the map has switches');
  assert.equal(techCost(s, sw[0]), 0);
  assert.equal(s.fp, 0);
  const r = applyAction(s, { type: 'research', node: sw[0] });
  assert.ok(r.ok, r.reason);
  assert.equal(s.kits.switch, undefined, 'used');
  const next = sw.find((id) => id !== sw[0] && id !== CONFIG.tech.nodes[sw[0]].pair);
  assert.equal(techCost(s, next), CONFIG.tech.switchCosts[1], 'the free one counts as the first switch');
});

test('the delivery reaches the match once, at the start, from a neighbour only', () => {
  const f = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.ok(applyAction(f, { type: 'supply', from: 'kupferschlucht', stars: 3 }).ok);
  assert.equal(f.fp, 100);
  const w = createState(1, 'eisenkessel', 'normal', 'campaign');
  const wood = hq(w).store.wood;
  assert.ok(applyAction(w, { type: 'supply', from: 'rostfluss', stars: 3 }).ok);
  assert.equal(hq(w).store.wood, wood + 60);
  assert.deepEqual(w.kits, { sawmill: 1, boltshop: 1 });
  const b = createState(1, 'kupferschlucht', 'normal', 'campaign');
  hq(b).store.iron = hqCap(b, hq(b)) - 5;
  assert.ok(applyAction(b, { type: 'supply', from: 'eisenkessel', stars: 3 }).ok);
  assert.equal(hq(b).store.iron, hqCap(b, hq(b)), 'never above the HQ store');
  // a kit of a building the map does not offer comes as gold (Bergpass has no smelter): only what the map can use
  const k = createState(1, 'kohlental', 'normal', 'campaign');
  applySupply(k, 'messingkueste', 1);
  assert.deepEqual(k.kits, { depot: 2 });

  const late = createState(1, 'rostfluss', 'normal', 'campaign');
  step(late, 1 / 30);
  assert.equal(applyAction(late, { type: 'supply', from: 'messingkueste', stars: 3 }).ok, false, 'only before the first tick');
  assert.equal(applyAction(createState(1, 'rostfluss', 'normal', 'campaign'), { type: 'supply', from: 'kohlental', stars: 3 }).reason,
    'Keine Verbindung zu dieser Karte');
  assert.equal(applyAction(createState(1, 'rostfluss', 'normal', 'classic'), { type: 'supply', from: 'messingkueste', stars: 3 }).ok, false, 'campaign only');
  assert.equal(applyAction(createState(1, 'rostfluss', 'normal', 'campaign'), { type: 'supply', from: 'messingkueste', stars: 0 }).ok, false, 'not won: no delivery');
  const daily = createState(1, 'rostfluss', 'normal', 'campaign');
  daily.daily = { seed: 1 };
  assert.equal(applyAction(daily, { type: 'supply', from: 'messingkueste', stars: 3 }).ok, false, 'the daily order stays the same for everyone');
});

test('a save keeps the kits; an old save (v31) gets none', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  applyAction(s, { type: 'supply', from: 'rostfluss', stars: 2 });
  const back = deserialize(serialize(s));
  assert.equal(hq(back).store.wood, hq(s).store.wood);
  assert.deepEqual(back.kits, { sawmill: 1, boltshop: 1 });
  const old = structuredClone(createState(1, 'eisenkessel', 'normal', 'campaign'));
  delete old.kits;
  old.saveVersion = 31;
  const m = migrate(old);
  assert.equal(m.saveVersion, SAVE_VERSION);
  assert.deepEqual(m.kits, {});
});

test('balance: a delivery is noticeable but never needed – passive bots still lose, main bots still win', () => {
  const runs = [
    ['kupferschlucht', TESLA_K, PASSIVE_K, ['messingkueste', 'rostfluss', 'eisenkessel']],
    ['rostfluss', BRIDGE_R, PASSIVE_R, ['messingkueste', 'kupferschlucht', 'eisenkessel']],
    ['eisenkessel', BOTH_E, PASSIVE_E, ['kupferschlucht', 'rostfluss']],
  ];
  for (const [mapId, main, passive, from] of runs) {
    const base = playBot(main, { mapId, rules: 'campaign', spend: true });
    for (const f of from) {
      const s = playBot(main, { mapId, rules: 'campaign', spend: true, supply: [f, 3] });
      assert.equal(s.phase, 'won', `${mapId} with ${f}`);
      assert.ok(s.lives >= base.lives - 2, `${mapId} with ${f}: ${s.lives} ♥, without ${base.lives}`);
      assert.equal(playBot(passive, { mapId, rules: 'campaign', supply: [f, 3] }).phase, 'lost', `${mapId}: ${f} alone does not win`);
    }
  }
});

test('QA 05.12.: the Forschungsakte shows „gratis“ only where it can be used; the ladder starts with the free switch', () => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  assert.ok(applyAction(s, { type: 'supply', from: 'kupferschlucht', stars: 1 }).ok);
  const T = CONFIG.tech;
  const pairs = Object.keys(T.nodes).filter((id) => T.nodes[id].pair && techAllowed(s, id));
  const first = pairs.filter((id) => !T.nodes[id].requires.length);
  const second = pairs.filter((id) => T.nodes[id].requires.length);
  assert.ok(first.length && second.length, 'the map has both rows');
  for (const id of first) assert.equal(techCost(s, id), 0, `${id} open: gratis`);
  for (const id of second) assert.equal(techCost(s, id), T.switchCosts[1], `${id} locked: the price after the free one`);
  assert.deepEqual(switchLadder(s), [0, T.switchCosts[1], T.switchCosts[2]]);
  assert.equal(ladderText(switchLadder(s), 0, null), `Nächste Weiche gratis · danach ${T.switchCosts[1]} · ${T.switchCosts[2]}`);
  assert.ok(applyAction(s, { type: 'research', node: first[0] }).ok);
  assert.deepEqual(switchLadder(s).slice(0, 1), [T.switchCosts[1]], 'used: the normal ladder');
});

test('POLISH 3 (QA 05.12.): every delivery names its worth, a free Weiche in FP', async () => {
  const { worthText } = await import('../src/sim/front.js');
  assert.equal(worthText(supplyOf('messingkueste', 3)), 'Wert 160 Gold');
  assert.equal(worthText(supplyOf('kupferschlucht', 1)), 'Wert 100 FP');
  assert.equal(worthText(supplyOf('hafenfestung', 3)), 'Wert 60 Gold + 80 FP');
  for (const id of CONFIG.campaign.order) {
    const o = supplyOf(id, 1);
    if (o) assert.ok(worthText(o), `${id}: delivery without worth`);
  }
});
