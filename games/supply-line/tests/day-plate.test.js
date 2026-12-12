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

test('Kohlental and Frostsee draw the day plate', () => {
  assert.deepEqual(CONFIG.dayPlate, ['kohlental', 'frostsee']);
  assert.equal(getMap('kohlental').biome, 'day');
  assert.equal(getMap('kohlental').look, 'day');
  assert.equal(getMap('messingkueste').day, false);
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

// ART Q1/Q2 (Art 08.12., 13:37): the net brings the colour – no glow spot, a light haze outside, no heaps.
const mix = (a, b, t) => '#' + [16, 8, 0].map((s) => {
  const x = (parseInt(a.slice(1), 16) >> s) & 255;
  const y = (parseInt(b.slice(1), 16) >> s) & 255;
  return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
}).join('');

test('day light: haze instead of dusk, no glow spot, small soft lamp pools, no heaps (ART Q1)', () => {
  const D = biomeOf('day');
  assert.equal(D.light.glowA, 0, 'no glow circle by day');
  assert.ok(D.light.duskA <= 0.35, 'haze ≤ 0.35');
  assert.ok(lum(D.light.dusk) > lum(D.ground), 'the haze lightens, never darkens');
  const out = mix(D.ground, D.light.dusk, D.light.duskA);
  const k = contrast(out, D.ground);
  assert.ok(k >= 1.10 && k <= 1.20, `ground outside : inside ${k.toFixed(2)} in 1.10–1.20`);
  assert.ok(D.light.duskA * (1 - D.light.pathShare) <= 0.15 + 1e-9, 'path outside ≤ 0.15 haze');
  assert.ok(D.light.pool.alpha <= 0.12 && D.light.pool.blend === 'soft-light', 'lamp pool soft-light ≤ 0.12');
  assert.ok(!D.feature, 'no heaps by day');
});

test('day contrast ladder (ART Q2)', () => {
  const D = biomeOf('day');
  assert.ok(contrast(D.ground, D.path) >= 3.5, 'ground : path ≥ 3.5');
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5');
  assert.ok(contrast('#3a4049', D.ground) >= 4, 'socket : ground ≥ 4');
  const s = contrast(THEME.scenery.day.body, D.ground);
  assert.ok(s >= 1.8 && s <= 2.4, `scenery : ground ${s.toFixed(2)} in 1.8–2.4`);
  assert.ok(s < contrast('#3a4049', D.ground), 'scenery weaker than any building');
  assert.ok(contrast(D.air.outline, D.ground) >= 4 && D.air.outlineW >= 1.5, 'flyer contour reads on the meadow');
});

// Probe „Wintertag“ (ART W1, W4, Q2/Q3 Spalte III): Frostsee by day, Polarnacht stays night.
test('Wintertag: Frostsee keeps its winter rules and draws the winterDay palette; Polarnacht stays night', () => {
  const f = getMap('frostsee');
  assert.equal(f.biome, 'winter', 'ice, pines and the train stay');
  assert.equal(f.look, 'winterDay');
  assert.equal(f.day, true);
  const p = getMap('polarnacht');
  assert.equal(p.look, 'winter');
  assert.equal(p.day, false);
  assert.equal(forestLook('winterDay'), null, 'pines, not a canopy');
  assert.equal(partsOf('ore', 'winterDay'), THEME.fieldArt.day.ore);
  assert.equal(sceneryColours('winterDay'), THEME.scenery.winterDay);
});

test('Wintertag contrast ladder (ART Q1, Q2 Spalte III)', () => {
  const D = biomeOf('winterDay');
  assert.ok(contrast(D.ground, D.path) >= 3.5, `ground : path ${contrast(D.ground, D.path).toFixed(2)}`);
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5');
  assert.ok(contrast('#3a4049', D.ground) >= 4, 'socket : ground ≥ 4');
  const s = contrast(THEME.scenery.winterDay.body, D.ground);
  assert.ok(s >= 1.8 && s <= 2.4, `scenery : ground ${s.toFixed(2)} in 1.8–2.4`);
  assert.ok(contrast(D.terrain.forest[1], D.ground) >= 1.8, 'pine crowns on the snow');
  assert.ok(contrast(THEME.winterArtDay.iceArc.color, D.ground) >= 1.8, 'ice reads by its rim');
  assert.ok(contrast(THEME.winterArtDay.pine.color, D.ground) >= 1.8, 'pines on the snow');
  assert.ok(contrast(D.air.outline, D.ground) >= 4, 'flyer contour on the snow');
  // haze lightens outside, never darkens (Q1), contrast inside : outside 1.10–1.20
  assert.equal(D.light.glowA, 0);
  assert.ok(lum(D.light.dusk) > lum(D.ground) && D.light.duskA <= 0.35);
  const k = contrast(mix(D.ground, D.light.dusk, D.light.duskA), D.ground);
  assert.ok(k >= 1.10 && k <= 1.20, `outside : inside ${k.toFixed(2)}`);
  // W2 limit: the snow track is never darker than the enemy path
  assert.ok(lum(THEME.winterArtDay.band.color) > lum(D.path));
});

test('W2 Spur im Schnee: one track per way stage, ≤ 0.34 tiles, @ ≤ 0.6, never darker than the enemy path', () => {
  const K = THEME.winterArtDay.track;
  const path = biomeOf('winterDay').path;
  assert.ok(K.foot.dia <= 0.34 && K.furrow.w <= 0.34 && K.bed.w <= 0.34);
  for (const x of [K.foot, K.furrow, K.bed]) {
    assert.ok(x.a <= 0.6, 'track @ ≤ 0.6');
    assert.ok(lum(x.color) > lum(path), `${x.color} lighter than the enemy path`);
  }
  assert.ok(K.bed.wallA <= 0.6);
  assert.ok(K.foot.dia < K.furrow.w && K.furrow.w < K.bed.w, 'the track grows with the way');
});
