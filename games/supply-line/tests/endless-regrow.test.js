// Endlos II (05.12.): finite fields (maps 8 and 14, SL-055) grow back after every endless wave. Without it the
// endless bot lost Nordlager in wave 18 (3 waves after the victory) with every field near the HQ worked out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { checkWaveEnd } from '../src/sim/waves.js';
import { regrowReserves, fieldReserve, reserveText } from '../src/sim/reserves.js';
import { recipeTime } from '../src/sim/tech.js';

const finite = (s) => s.reserves.findIndex((v) => v != null);

test('regrow: nothing in the campaign, a share of the start reserve in endless', () => {
  const s = createState(1, 'nordlager', 'normal', 'campaign');
  const i = finite(s);
  const max = s.reserves[i];
  s.reserves[i] = 0;
  assert.equal(regrowReserves(s), 0);
  assert.equal(s.reserves[i], 0);
  s.endless = true;
  assert.ok(regrowReserves(s) > 0);
  assert.equal(s.reserves[i], Math.round(max * CONFIG.reserves.endlessRegrow));
  assert.equal(s.stats.regrow, 1);
});

test('regrow: never above the start reserve', () => {
  const s = createState(1, 'ausgeschoepft', 'normal', 'campaign');
  const start = [...s.reserves];
  s.endless = true;
  assert.equal(regrowReserves(s), 0);
  assert.deepEqual(s.reserves, start);
  assert.equal(s.stats.regrow ?? 0, 0);
});

test('regrow: the end of an endless wave refills, the panel names the regrowth', () => {
  const s = createState(1, 'nordlager', 'normal', 'campaign');
  const i = finite(s);
  s.reserves[i] = 0;
  s.endless = true;
  s.wave = 16;
  s.phase = 'wave';
  s.spawnQueue = [];
  s.enemies = [];
  checkWaveEnd(s);
  assert.equal(s.phase, 'build');
  assert.ok(s.reserves[i] > 0);
  const info = fieldReserve(s, i, recipeTime);
  assert.ok(info.regrow > 0);
  assert.match(reserveText({ ...info, left: 0 }), /je Welle/);
});

test('regrow: maps without finite fields stay untouched', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.endless = true;
  assert.equal(regrowReserves(s), 0);
});
