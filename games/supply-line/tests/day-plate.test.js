// Optik-Probe „helle Platte“ (CEO 08.12.): Kohlental by day – a switch in config, a light palette with readable contrast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap } from '../src/sim/map.js';
import { partsOf, forestLook } from '../src/fieldart.js';
import { sceneryColours } from '../src/sceneryview.js';

const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((s) => ((n >> s) & 255) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('only Kohlental draws the day plate', () => {
  assert.deepEqual(CONFIG.dayPlate, ['kohlental']);
  assert.equal(getMap('kohlental').biome, 'day');
  assert.equal(getMap('messingkueste').biome, 'coal');
  assert.equal(getMap('salzkueste').biome, CONFIG.maps.salzkueste.biome);
});

test('day palette: light ground, path ≥ 3:1, pieces and walkers readable', () => {
  const D = biomeOf('day');
  assert.ok(lum(D.ground) > lum(THEME.biomes.coal.ground) * 4, 'the ground is clearly lighter than at night');
  assert.ok(contrast(D.ground, D.path) >= 3, 'ground : path ≥ 3:1');
  assert.ok(contrast(D.ground, THEME.steelDark) >= 3, 'tower bodies on the meadow');
  for (const k of ['runner', 'swarm', 'beetle', 'shield', 'healer']) {
    assert.ok(contrast(THEME.enemies[k].body, D.path) >= 2, `${k} on the path`);
  }
});

test('fields and scenery have their own day look', () => {
  assert.equal(forestLook('day'), THEME.fieldArt.day.forest);
  for (const k of ['ore', 'coal', 'oil', 'copper']) {
    assert.notEqual(partsOf(k, 'day').ground, partsOf(k, 'coal').ground, k);
    assert.deepEqual(partsOf(k, 'day').dia, partsOf(k, 'coal').dia, `${k}: same shapes`);
  }
  assert.ok(contrast(partsOf('coal', 'day').ground, partsOf('ore', 'day').ground) >= 1.8, 'coal and ore fields apart');
  assert.equal(sceneryColours('day'), THEME.scenery.day);
  assert.equal(sceneryColours('coal'), THEME.scenery.I);
});
