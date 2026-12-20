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
  assert.deepEqual(towers.map((t) => chainStages(t).length), [5, 7, 5, 5, 7, 5, 5]); // flak (chain F) needs iron like the mortar; the cannon (chain G) takes wood + coal
  for (const t of towers) {
    const st = chainStages(t);
    assert.ok(st[0].b.every((id) => Object.keys(B[id].recipe.in).length === 0), `${t}: starts with raw producers`);
    assert.deepEqual(st[st.length - 1], { b: [t] });
    assert.deepEqual(st[st.length - 2], { g: [B[t].tower.ammo] });
    for (let i = 1; i < st.length - 1; i += 2) {
      // goods between two building stages: made by the stage before, used by the stage after
      const made = st[i - 1].b.flatMap((id) => Object.keys(B[id].recipe.out));
      assert.deepEqual([...st[i].g].sort(), [...made].sort(), `${t}: stage ${i}`);
      // chain F: a raw producer (gas well) may stand beside the smelter – compare with the stage's processor
      const next = st[i + 1].b.find((id) => Object.keys(B[id].recipe?.in ?? {}).length) ?? st[i + 1].b[0];
      if (B[next].recipe) assert.deepEqual(Object.keys(B[next].recipe.in).sort(), [...st[i].g].sort());
    }
  }
});

test('QA 2026-12-01: when short, the balance names what closes the gap and how much it brings', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  // No tower yet: no gap, no fix (the hint says „noch kein Bedarf“).
  const saw = ammoBalance(s, 'sawmill');
  assert.equal(saw.need, 0);
  assert.equal(saw.fix, undefined);
  // First crossbow without a chain: sawmill + workshop together bring 60 bolts a minute.
  const first = ammoBalance(s, 'crossbow');
  assert.deepEqual(first.fix, { types: ['sawmill', 'boltshop'], counts: [1, 1], gain: 60, cost: 75 });
  build(s, 'sawmill', 11, 7);
  build(s, 'boltshop', 10, 9);
  for (const [c, r] of [[9, 5], [7, 11], [7, 6]]) build(s, 'crossbow', c, r);
  const b = ammoBalance(s, 'crossbow');
  assert.ok(b.withNew > b.made, 'the fourth crossbow is short');
  assert.ok(b.fix && b.fix.gain > 0, 'a fix is named');
  // The fix is real: building it raises what the chain makes by the named amount.
  const made = b.made;
  const spots = { sawmill: [12, 7], boltshop: [10, 10] };
  for (const t of b.fix.types) build(s, t, ...spots[t]);
  assert.equal(ammoBalance(s, 'crossbow').made, made + b.fix.gain);
});

test('QA 2026-12-01: build hint wiring – fix line and grey „noch kein Bedarf“', async () => {
  const { readFileSync } = await import('node:fs');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/uiparts.js', import.meta.url), 'utf8');
  assert.match(ui, /'noch kein Bedarf'/);
  assert.match(ui, /class: `bal-fix/);
});
