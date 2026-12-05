// SLC-022 Feldzug-Karte – Probe Kapitel I (CEO 05.12.): the campaign as a net. Every won map supplies one thing; before
// a start the player takes one delivery from a won neighbour (src/sim/front.js, action 'supply').
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { hqCap } from '../src/sim/tech.js';
import { frontNeighbours, bestStars, supplyOf, supplyOffers, defaultSupply, deliveryLine } from '../src/sim/front.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { PASSIVE_K, TESLA_K } from './bots-kupfer.js';
import { PASSIVE_R, BRIDGE_R } from './bots-rost.js';
import { PASSIVE_E, BOTH_E } from './bots-eisen.js';

const CH1 = CONFIG.campaign.order.slice(0, 5);
const won = (lives = false, challenge = false) => ({ normal: { win: true, lives, challenge } });
const hq = (s) => s.buildings.find((b) => b.type === 'hq' && !b.outpost);

test('chapter I is a net of 5 maps: every map has a line, Rostfluss and Eisenkessel get a real choice', () => {
  for (const [a, b] of CONFIG.campaignNet.links) assert.ok(CH1.includes(a) && CH1.includes(b), `${a}–${b} in chapter I`);
  for (const id of CH1) {
    assert.ok(frontNeighbours(id).length >= 1, id);
    assert.ok(CONFIG.campaignNet.supply[id], `${id} supplies something`);
  }
  assert.deepEqual(frontNeighbours('kohlental'), ['messingkueste']);
  // In campaign order the maps before Rostfluss and Eisenkessel are won, so two of their neighbours deliver.
  assert.deepEqual(frontNeighbours('rostfluss'), ['messingkueste', 'kupferschlucht', 'eisenkessel']);
  assert.deepEqual(frontNeighbours('eisenkessel'), ['kupferschlucht', 'rostfluss']);
});

test('more stars, a better delivery', () => {
  assert.equal(bestStars({}, 'kohlental'), 0);
  assert.equal(bestStars({ kohlental: { easy: { win: true, lives: true, challenge: true }, normal: { win: true } } }, 'kohlental'), 3);
  assert.equal(supplyOf('kohlental', 0), null);
  assert.deepEqual(supplyOf('kohlental', 1), { from: 'kohlental', stars: 1, kind: 'good', good: 'bolts', n: 20 });
  assert.equal(supplyOf('kohlental', 2).n, 30);
  assert.equal(supplyOf('kohlental', 3).n, 40);
  assert.deepEqual(supplyOf('messingkueste', 3), { from: 'messingkueste', stars: 3, kind: 'gold', good: null, n: 60 });
  assert.equal(supplyOf('kupferschlucht', 2).kind, 'fp');
  assert.equal(supplyOf('bergpass', 3), null, 'chapter II comes after the probe');
});

test('only won neighbours deliver; best stars first; the map played last is the default', () => {
  const stars = { kohlental: won(true), messingkueste: won(true, true), kupferschlucht: won() };
  assert.deepEqual(supplyOffers(stars, 'messingkueste').map((o) => [o.from, o.n]), [['kohlental', 30], ['kupferschlucht', 30]]);
  assert.deepEqual(supplyOffers(stars, 'rostfluss').map((o) => [o.from, o.kind, o.n]), [['messingkueste', 'gold', 60], ['kupferschlucht', 'fp', 30]]);
  assert.deepEqual(supplyOffers({}, 'messingkueste'), [], 'first start of map 2 without a won Kohlental: nothing');
  const offers = supplyOffers(stars, 'rostfluss');
  assert.equal(defaultSupply(offers, 'kupferschlucht').from, 'kupferschlucht', '„Weiter“ after Kupferschlucht brings its delivery');
  assert.equal(defaultSupply(offers, 'kohlental').from, 'messingkueste', 'else the best one');
  assert.equal(defaultSupply([], 'kohlental'), null);
  assert.equal(deliveryLine(offers[0]), 'Lieferung aus Messingküste: +60 Gold');
  assert.equal(deliveryLine(supplyOf('kohlental', 2)), 'Lieferung aus Kohlental: +30 Bolzen im HQ');
});

test('the delivery reaches the match once, at the start, from a neighbour only', () => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'supply', from: 'messingkueste', stars: 2 }).ok);
  assert.equal(s.gold, gold + 45);
  const f = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.ok(applyAction(f, { type: 'supply', from: 'kupferschlucht', stars: 1 }).ok);
  assert.equal(f.fp, 30);
  const w = createState(1, 'eisenkessel', 'normal', 'campaign');
  const wood = hq(w).store.wood;
  assert.ok(applyAction(w, { type: 'supply', from: 'rostfluss', stars: 3 }).ok);
  assert.equal(hq(w).store.wood, wood + 60);
  const b = createState(1, 'messingkueste', 'normal', 'campaign');
  hq(b).store.bolts = hqCap(b, hq(b)) - 5;
  assert.ok(applyAction(b, { type: 'supply', from: 'kohlental', stars: 3 }).ok);
  assert.equal(hq(b).store.bolts, hqCap(b, hq(b)), 'never above the HQ store');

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

test('a save keeps the delivered goods (no new state field, no migration)', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  applyAction(s, { type: 'supply', from: 'rostfluss', stars: 2 });
  const back = deserialize(serialize(s));
  assert.equal(hq(back).store.wood, hq(s).store.wood);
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
