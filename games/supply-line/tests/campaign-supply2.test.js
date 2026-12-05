// Lieferungen Kapitel II/III (CEO 05.12., 20:45): every map of the campaign delivers a kit that fits its lesson. What
// the target map cannot build or use comes as gold. The Seilbahn kit brings the cableway to maps without mountains.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildCost } from '../src/sim/talents.js';
import { checkPlacement, isAvailable } from '../src/sim/buildings.js';
import { supplyOf, supplyOffers, kitFits, goodFits, deliveryWhat, deliveryPlan, kitWorth } from '../src/sim/front.js';
import { tr } from '../src/i18n.js';
import { learnBlock } from '../src/sim/learn.js';
import { playBot } from './helpers.js';
import { SUPPLY_ROWS } from './supply-margins.mjs';

const ORDER = CONFIG.campaign.order;
const CH23 = ORDER.slice(5);
const allWon = Object.fromEntries(ORDER.map((id) => [id, { normal: { win: true, lives: true, challenge: true } }]));
const freeSpot = (s, type) => {
  for (let r = 0; r < s.world.rows; r++) for (let c = 0; c < s.world.cols; c++) if (checkPlacement(s, type, c, r).ok) return [c, r];
  throw new Error('no spot');
};

test('every map of chapters II and III delivers its own kit with a plan', () => {
  const kinds = new Set(ORDER.slice(0, 5).map((id) => Object.keys(supplyOf(id, 1).kits).join()));
  for (const id of CH23) {
    const o = supplyOf(id, 1);
    assert.ok(o, `${id} delivers`);
    assert.ok(Object.keys(o.kits).length, `${id}: a kit from 1 star`);
    assert.ok(deliveryPlan(o).length > 20, `${id} names its plan`);
    kinds.add(Object.keys(o.kits).join());
    assert.ok(kitWorth(o) >= 60 && kitWorth(o) <= 140, `${id}: worth ${kitWorth(o)} like the kits of chapter I`);
  }
  assert.equal(kinds.size, ORDER.length, '15 different kits');
});

test('the way forward always delivers: map n gets an offer from map n − 1', () => {
  for (let i = 1; i < ORDER.length; i++) {
    const offers = supplyOffers({ [ORDER[i - 1]]: allWon[ORDER[i - 1]] }, ORDER[i]);
    assert.equal(offers.length, 1, `${ORDER[i - 1]} → ${ORDER[i]}`);
    const o = offers[0];
    assert.ok(Object.keys(o.kits).length || o.gold > 0, `${ORDER[i]}: something arrives`);
  }
});

test('kitFits says the same as isAvailable at the start of every campaign map', () => {
  for (const id of ORDER) {
    const s = createState(1, id, 'normal', 'campaign');
    for (const type of Object.keys(CONFIG.buildings)) {
      if (CONFIG.buildings[type].fixed || CONFIG.buildings[type].kitAnywhere) continue;
      assert.equal(kitFits(id, type), isAvailable(s, type), `${id} ${type}`);
    }
  }
  assert.equal(kitFits('salzkueste', 'cableway'), true, 'the Seilbahn kit brings it along');
  assert.equal(kitFits('kohlental', 'switch'), false, 'Kohlental has no Weiche');
  assert.equal(kitFits('bergpass', 'switch'), true);
  assert.equal(goodFits('bergpass', 'iron'), false);
  assert.equal(goodFits('eisgang', 'iron'), true);
});

test('what the map cannot use comes as gold – shown before the start, paid at the start', () => {
  const o = supplyOf('eisenkessel', 3, 'bergpass');
  const cost = CONFIG.buildings.smelter.cost + CONFIG.buildings.colliery.cost;
  assert.deepEqual(o.kits, {});
  assert.equal(o.plus, null, 'iron is no use in the pass');
  assert.equal(o.gold, cost + 40);
  assert.deepEqual(o.swapped, ['smelter', 'colliery']);
  assert.equal(deliveryWhat(o), `+${cost + 40} Gold statt Schmelze, Zeche`);
  assert.match(deliveryPlan(o), /passt nicht/);
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const gold = s.gold;
  assert.ok(applyAction(s, { type: 'supply', from: 'eisenkessel', stars: 3 }).ok);
  assert.equal(s.gold, gold + cost + 40);
  assert.deepEqual(s.kits, {});
  // a part fits: the flak stays on Eisgang, on the Hafenfestung it comes as gold
  assert.deepEqual(supplyOf('frostsee', 2, 'eisgang').kits, { flak: 1 });
  assert.equal(supplyOf('frostsee', 2, 'hafenfestung').gold, CONFIG.buildings.flak.cost + 12);
  assert.equal(tr('en', '+{n} Gold statt {what}', { n: 90, what: 'Mortar' }), '+90 gold instead of Mortar');
  assert.notEqual(tr('en', 'Der Bausatz passt nicht auf diese Karte. Du bekommst seinen Wert in Gold.'), 'Der Bausatz passt nicht auf diese Karte. Du bekommst seinen Wert in Gold.');
});

test('the Seilbahn kit builds a free cableway on Salzküste – once', () => {
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  assert.equal(isAvailable(s, 'cableway'), false, 'no cableway on the coast');
  assert.ok(applyAction(s, { type: 'supply', from: 'bergpass', stars: 2 }).ok);
  assert.deepEqual(s.kits, { cableway: 1, depot: 1 });
  assert.equal(isAvailable(s, 'cableway'), true);
  assert.equal(buildCost(s, 'cableway'), 0);
  const [c, r] = freeSpot(s, 'cableway');
  const gold = s.gold;
  const res = applyAction(s, { type: 'build', building: 'cableway', col: c, row: r });
  assert.ok(res.ok, res.reason);
  assert.equal(s.gold, gold);
  assert.equal(isAvailable(s, 'cableway'), false, 'the kit is used up');
  const [c2, r2] = freeSpot(s, 'depot');
  assert.equal(checkPlacement(s, 'cableway', c2, r2).ok, false);
});

test('a kit tower of chapter III arrives loaded: Flak-Batterie on Gletscher', () => {
  const s = createState(1, 'gletscher', 'normal', 'campaign');
  assert.ok(applyAction(s, { type: 'supply', from: 'frostsee', stars: 1 }).ok);
  const stage = learnBlock(s, 'flak');
  assert.ok(stage, 'the kit keeps the lesson of the map: the flak comes after its wave');
  s.learned = { ...s.learned, [stage.id]: true };
  const [c, r] = freeSpot(s, 'flak');
  const res = applyAction(s, { type: 'build', building: 'flak', col: c, row: r });
  assert.ok(res.ok, res.reason);
  assert.equal(s.buildings.find((b) => b.id === res.id).input.flak, CONFIG.buildings.flak.inCap.flak);
});

test('balance: the delivery on the way forward is noticeable but never needed (chapters II and III)', () => {
  // Measured 05.12. (tests/supply-margins.mjs): main bots win with every delivery; the bots shift by −3 to +5 ♥ because
  // saved gold moves their build order (e.g. Gletscher with the Flak-Batterie 16 → 13, Salzküste with the Feldlager 15 → 20).
  for (const [map, orders, opts, passive] of SUPPLY_ROWS.slice(1)) {
    const from = ORDER[ORDER.indexOf(map) - 1];
    const base = playBot(orders, opts);
    const s = playBot(orders, { ...opts, supply: [from, 3] });
    assert.equal(s.phase, 'won', `${map} with ${from}`);
    assert.ok(s.lives >= base.lives - 3, `${map} with ${from}: ${s.lives} ♥, without ${base.lives}`);
    if (passive.length) assert.equal(playBot(passive, { mapId: map, rules: 'campaign', supply: [from, 3] }).phase, 'lost', `${map}: the kit alone does not win`);
  }
});
