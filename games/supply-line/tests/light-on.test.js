// ART O (Art 07.12.): „Das Licht geht an, bevor du baust“ – the first minute of a match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { lightSources, lightsOn } from '../src/netlight.js';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';

// Look „Die Feldkarte“ (28.12.): the dim is sepia ink over the sheet (before: the coal dusk).
test('O1: the dim around the tutorial finder is sepia ink @ 0.20, not black @ 0.38', () => {
  const css = readFileSync(new URL('../src/theme.js', import.meta.url), 'utf8');
  assert.match(css, /'spot-dim': 'rgba\(58,40,26,0\.20?\)'/);
  assert.equal(THEME.biomes.coal.light.dusk, '#0c0f0d', 'the same colour as the coal dusk');
});

test('O3: the HQ is the first lamp of chapter I – pool r 1.8 tiles, centre 0.07, flat core', () => {
  const P = THEME.biomes.coal.light.pool;
  assert.equal(P.hq, 1.8);
  assert.equal(P.hqAlpha, 0.07);
  assert.ok(P.hqCore > 0 && P.hqCore < 1 && P.hqCoreA > 0 && P.hqCoreA <= 1);
  assert.equal(P.alpha, 0.06, 'depot pools stay as they were');
});

test('O2: a fresh match lights the HQ lamp in netLight.grow; the finder waits for it', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(lightsOn(s), true, 'only the HQ, no wave yet');
  const hq = s.buildings[0];
  const born = new Map([[hq.id, 10]]);
  const half = lightSources(s, born, 10 + CONFIG.netLight.grow / 2);
  assert.equal(half.growing, true);
  assert.ok(half.list[0].k > 0 && half.list[0].k < 1, 'the lamp (and its pool) is half on');
  const done = lightSources(s, born, 10 + CONFIG.netLight.grow);
  assert.equal(done.list[0].k, 1);
  s.buildings.push(makeBuilding(s, 'sawmill', 2, 2));
  assert.equal(lightsOn(s), false, 'a built match (or a later save) is lit at once');
  const t = createState(1, 'kohlental', 'normal', 'campaign');
  t.wave = 1;
  assert.equal(lightsOn(t), false);
  assert.ok(CONFIG.tutorial.lightOnSeconds >= CONFIG.netLight.grow, 'the finder comes after the lamp is on');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/coachflow.js', import.meta.url), 'utf8') /* Code-Atlas Scheibe 25 */;
  assert.match(main, /if \(performance\.now\(\) - lightOnAt < CONFIG\.tutorial\.lightOnSeconds \* 1000\) \{ ui\.setCoach\(null\); return; \}/);
});
