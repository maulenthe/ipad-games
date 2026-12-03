// Clean-Pass 2026-12-03 (Art, Fabrik-Panel): the recipe is one picture row, every rate appears once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { factoryView } from '../src/factoryview.js';
import { CONFIG } from '../src/config.js';

const B = CONFIG.buildings;
const smelter = (input, output, made = null, waiting = true) => factoryView({ recipe: B.smelter.recipe, time: 3, input, inCap: B.smelter.inCap,
  output, outCap: B.smelter.outCap, made, waiting });

test('smelter: two inputs → one output, an empty input is red, a full store is amber', () => {
  const v = smelter({ ore: 4, coal: 0 }, { iron: 0 });
  assert.deepEqual(v.ins.map((s) => s.good), ['ore', 'coal']);
  assert.deepEqual(v.outs.map((s) => s.good), ['iron']);
  assert.equal(v.ins[0].tone, 'good');
  assert.equal(v.ins[1].tone, 'bad', 'coal below one recipe step: the factory waits');
  assert.equal(v.ins[0].share, 4 / B.smelter.inCap.ore);
  assert.equal(smelter({ ore: 4, coal: 0 }, { iron: 0 }, null, false).ins[1].tone, 'warn', 'last cycle still runs: amber, not red');
  const full = smelter({ ore: 1, coal: 1 }, { iron: B.smelter.outCap });
  assert.equal(full.outs[0].tone, 'warn');
  assert.equal(full.outs[0].share, 1);
});

test('the rate stands once: measured, or ≈ nominal while it is measured', () => {
  assert.equal(smelter({}, {}).rate, '≈ 20/min');
  assert.equal(smelter({}, {}, 17.6).rate, '18/min');
});

test('details: recipe amounts and time per cycle, without a rate', () => {
  assert.equal(smelter({}, {}).detail, '1 Erz + 1 Kohle → 1 Eisen je 3 s');
  const saw = factoryView({ recipe: B.sawmill.recipe, time: 3, input: {}, inCap: undefined, output: { wood: 2 }, outCap: B.sawmill.outCap, made: null });
  assert.deepEqual(saw.ins, [], 'an extractor has no input slot');
  assert.equal(saw.detail, '1 Holz je 3 s');
  assert.doesNotMatch(saw.detail, /\/min/);
  const shop = factoryView({ recipe: B.boltshop.recipe, time: 2, input: { wood: 0 }, inCap: B.boltshop.inCap, output: { bolts: 0 },
    outCap: B.boltshop.outCap, made: null });
  assert.equal(shop.rate, '≈ 90/min');
  assert.equal(shop.detail, '1 Holz → 3 Bolzen je 2 s');
});
