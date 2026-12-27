// The shop: units and items, stars, the six values, prices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { ITEM_GLYPH, VALUE_GLYPH } from '../src/glyphs.js';
import { createState, addUnit } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { beginWave, step, toShop } from '../src/sim/step.js';
import { rerollCost, sellValue, priceOf, boardBlock, powerOf } from '../src/sim/shop.js';
import { values } from '../src/sim/mods.js';

function shop(light = 99, wave = 3, seed = 1) { const s = createState(seed); s.wave = wave; s.light = light; toShop(s); return s; }
const offer = (s, kind, type, price = 5) => { s.shop.offers = [{ kind, type, price, sold: false }]; };

test('four offers, all different, always at least one unit and one item', () => {
  for (let seed = 1; seed < 80; seed++) {
    const s = shop(999, 2 + seed % 12, seed);
    for (let k = 0; k < 4; k++) {
      const o = s.shop.offers;
      assert.equal(o.length, 4); assert.equal(new Set(o.map(x => x.type)).size, 4);
      assert.ok(o.some(x => x.kind === 'unit') && o.some(x => x.kind === 'item'));
      applyAction(s, { type: 'reroll' });
    }
  }
});

test('a full board is offered only stars for what the player owns', () => {
  const s = shop();
  for (const t of ['orbiter', 'gunner', 'weaver', 'pulsar', 'anchor']) addUnit(s, t);
  s.units[0].tier = 4;
  for (let i = 0; i < 30; i++) { toShop(s); for (const o of s.shop.offers) if (o.kind === 'unit') assert.equal(boardBlock(s, o), ''); }
  assert.equal(boardBlock(s, { kind: 'unit', type: 'tracer' }), 'slots');
  assert.equal(boardBlock(s, { kind: 'unit', type: 'runner' }), 'done');
});

test('a unit: the first takes a slot, the second gives a star and doubles its number', () => {
  const s = shop();
  offer(s, 'unit', 'orbiter'); assert.ok(applyAction(s, { type: 'buy', i: 0 }));
  assert.equal(s.units.length, 2);
  const one = priceOf(s, 'orbiter');
  offer(s, 'unit', 'orbiter'); assert.ok(applyAction(s, { type: 'buy', i: 0 }));
  assert.equal(s.units.length, 2); assert.equal(s.units[1].tier, 2); assert.ok(priceOf(s, 'orbiter') > one);
  assert.equal(powerOf(s, 'orbiter', 2), 2 * powerOf(s, 'orbiter', 1));
  assert.equal(s.light, 89);
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'sold is sold');
});

test('items: what the list shows before is what the player has after – for every item', () => {
  for (const id of Object.keys(CONFIG.items)) {
    const s = shop(), next = values(s, id), now = values(s);
    assert.ok(Object.keys(next).some(k => next[k] > now[k]), `${id} brings something`);
    offer(s, 'item', id); applyAction(s, { type: 'buy', i: 0 });
    assert.deepEqual(values(s), next);
    assert.ok(ITEM_GLYPH[id], `${id} has a sign`);
    for (const k of Object.keys(CONFIG.items[id].fx)) assert.ok(CONFIG.values[k] && VALUE_GLYPH[k], `${id}: ${k} is one of the six values`);
  }
  assert.equal(Object.keys(CONFIG.values).length, 6);
});

test('the six values work: damage, unit speed, own speed, reach for light, life', () => {
  const base = shop(), s = shop();
  s.items = ['force', 'spring', 'boots', 'magnet', 'heart']; offer(s, 'item', 'heart'); applyAction(s, { type: 'buy', i: 0 });
  assert.equal(s.core.maxHp, base.core.maxHp + 2 * CONFIG.items.heart.fx.hp);
  assert.ok(s.units[0].power > base.units[0].power && s.units[0].spd > base.units[0].spd);
  const way = (st) => { beginWave(st); st.rt.spawns = []; st.units = []; applyAction(st, { type: 'move', x: 1, y: 0 }); for (let i = 0; i < 30; i++) step(st); return st.rt.me.x; };
  const light = (st) => { Object.assign(st.rt.shards[0], { alive: true, x: st.rt.me.x, y: st.rt.me.y + 110, val: 1, born: st.rt.waveTick, pull: 0 }); st.rt.shardTop = 1; applyAction(st, { type: 'move', x: 0, y: 0 }); step(st); return st.rt.shards[0].pull > 0; };
  assert.ok(way(s) > way(base)); assert.ok(light(s) && !light(base));
});

test('prices rise with the wave; new offers get dearer and start anew; selling pays half, the last unit stays', () => {
  assert.ok(priceOf(shop(0, 10), 'gunner') > priceOf(shop(0, 2), 'gunner'));
  const s = shop();
  const c = rerollCost(s); applyAction(s, { type: 'reroll' }); assert.equal(rerollCost(s), c + 1); toShop(s); assert.equal(rerollCost(s), c);
  assert.equal(applyAction(s, { type: 'sell', id: s.units[0].id }), false);
  offer(s, 'unit', 'pulsar', 14); applyAction(s, { type: 'buy', i: 0 });
  const l = s.light; assert.equal(sellValue(s.units[1]), 7); applyAction(s, { type: 'sell', id: s.units[1].id }); assert.equal(s.light, l + 7);
});

test('saved light pays interest, up to its cap', () => {
  for (const [light, more] of [[9, 0], [30, 3], [500, 5]]) {
    const s = shop(light); beginWave(s); s.rt.spawns = []; s.rt.waveTick = s.rt.endTick - 1; step(s);
    assert.equal(s.light, light + more);
  }
});

test('short words: a unit says it in four words, an item in numbers', () => {
  for (const id of Object.keys(CONFIG.units)) { const u = TEXT.units[id]; assert.ok(u.name && u.text.split(' ').length <= 4 && u.special.split(' ').length <= 4, id); }
  for (const id of Object.keys(CONFIG.items)) assert.ok(TEXT.items[id] && Object.keys(CONFIG.items[id].fx).length <= 2, id);
});

test('"Neue Karten" brings new cards: none of the four that lay there comes back at once (while the stock lasts)', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = createState(seed); s.wave = 2 + (seed % 12); s.light = 999; toShop(s);
    for (let n = 0; n < 6; n++) {
      const before = s.shop.offers.map(o => o.type);
      assert.ok(applyAction(s, { type: 'reroll' }));
      const now = s.shop.offers.map(o => o.type);
      assert.equal(new Set(now).size, now.length, 'four different cards');
      for (const t of now) assert.ok(!before.includes(t), `seed ${seed}: ${t} came back at once (${before} → ${now})`);
    }
  }
  // A small stock (full board, most units at ★★★★): rather a card again than an empty place.
  const s = createState(3); s.wave = 9; s.light = 999; toShop(s);
  for (const t of ['orbiter', 'gunner', 'shuttle', 'tracer', 'pulsar']) addUnit(s, t);
  for (const u of s.units.slice(0, 5)) u.tier = CONFIG.tier.max;
  for (let n = 0; n < 5; n++) { assert.ok(applyAction(s, { type: 'reroll' })); assert.equal(s.shop.offers.length, CONFIG.shop.offers); for (const o of s.shop.offers) assert.ok(o && (CONFIG.units[o.type] || CONFIG.items[o.type])); }
});
