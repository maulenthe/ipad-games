// QA 2026-12-01: the build hint shows the ammo balance (made vs. needed in a fight) before a build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { ammoBalance, ammoGoodOf, chainStages } from '../src/sim/supply.js';

const build = (s, type, col, row) => {
  s.gold = 9999;
  const r = applyAction(s, { type: 'build', building: type, col, row });
  assert.ok(r.ok, `${type} @${col},${row}: ${r.reason}`);
};

test('every tower and every production building of an ammo chain names its ammo', () => {
  assert.equal(ammoGoodOf('crossbow'), 'bolts');
  assert.equal(ammoGoodOf('boltshop'), 'bolts');
  assert.equal(ammoGoodOf('sawmill'), 'bolts');
  assert.equal(ammoGoodOf('mortar'), 'grenades');
  assert.equal(ammoGoodOf('depot'), null);
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(ammoBalance(s, 'depot'), null);
});

test('Kohlental: sawmill + workshop make 60 bolts a minute, each crossbow needs a share of its full fire', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const saw = ammoBalance(s, 'sawmill');
  assert.equal(saw.newMade, 0);
  assert.equal(saw.missing, 'Werkstatt', 'a sawmill alone makes no bolts');
  build(s, 'sawmill', 11, 7);
  const shop = ammoBalance(s, 'boltshop');
  assert.equal(shop.made, 0);
  assert.equal(shop.newMade, 60, '1 wood / 3 s → 3 bolts each = 60 per minute');
  build(s, 'boltshop', 10, 9);
  const t = CONFIG.buildings.crossbow.tower;
  const one = Math.round((60 / t.interval) * t.ammoPerShot * CONFIG.supply.fightShare);
  const b = ammoBalance(s, 'crossbow');
  assert.deepEqual([b.made, b.need, b.withNew], [60, 0, one]);
  build(s, 'crossbow', 9, 5);
  build(s, 'crossbow', 7, 11);
  const c = ammoBalance(s, 'crossbow');
  assert.equal(c.need, Math.round(2 * (60 / t.interval) * t.ammoPerShot * CONFIG.supply.fightShare));
  assert.ok(c.withNew > c.made, 'a third crossbow needs more than one chain makes – the hint turns red');
  const shop2 = ammoBalance(s, 'boltshop');
  assert.equal(shop2.newMade, shop2.made, 'a second workshop without more wood adds nothing');
  assert.equal(shop2.missing, 'Holz');
});

test('guide: every ammo tower has a chain row that follows the recipes from raw producer to tower', () => {
  const B = CONFIG.buildings;
  const towers = Object.keys(B).filter((t) => B[t].tower?.ammo);
  assert.deepEqual(towers.map((t) => chainStages(t).length), [5, 7, 5, 5]);
  for (const t of towers) {
    const st = chainStages(t);
    assert.ok(st[0].b.every((id) => Object.keys(B[id].recipe.in).length === 0), `${t}: starts with raw producers`);
    assert.deepEqual(st[st.length - 1], { b: [t] });
    assert.deepEqual(st[st.length - 2], { g: [B[t].tower.ammo] });
    for (let i = 1; i < st.length - 1; i += 2) {
      // goods between two building stages: made by the stage before, used by the stage after
      const made = st[i - 1].b.flatMap((id) => Object.keys(B[id].recipe.out));
      assert.deepEqual([...st[i].g].sort(), [...made].sort(), `${t}: stage ${i}`);
      const next = st[i + 1].b[0];
      if (B[next].recipe) assert.deepEqual(Object.keys(B[next].recipe.in).sort(), [...st[i].g].sort());
    }
  }
});
