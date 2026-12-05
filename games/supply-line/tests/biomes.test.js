// Biome als Daten (ART.md "Art Bible 2.0" B, CEO 04.12.): every chapter its own ground, path, light and plan;
// chapter I (coal) keeps the old values exactly, so maps 1–5 look as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';

const ROWS = ['ground', 'patch', 'patchAlpha', 'path', 'pathEdge', 'terrain', 'feature', 'light', 'shadow', 'smoke', 'plan'];

test('THEME.biomes has coal, coast, mountain and winter with every row', () => {
  for (const name of ['coal', 'coast', 'mountain', 'winter']) {
    const b = THEME.biomes[name];
    assert.ok(b, name);
    for (const row of ROWS) assert.ok(row in b, `${name}.${row}`);
    assert.ok(b.terrain.forest.length === 2 && b.terrain.water.length === 2, name);
    assert.ok(b.light.glow && b.light.dusk && b.light.glowA > 0 && b.light.duskA > 0, name);
    for (const k of ['ground', 'forest', 'field', 'water']) assert.ok(b.plan[k], `${name}.plan.${k}`);
  }
});

test('coal keeps the chapter I ground, path, fields and plan (ART B4 adds only light and heaps)', () => {
  const c = THEME.biomes.coal;
  assert.equal(c.ground, THEME.ground);
  assert.equal(c.path, THEME.path);
  assert.equal(c.pathEdge, THEME.pathEdge);
  assert.deepEqual(c.terrain.forest, THEME.terrain.forest);
  assert.deepEqual(c.terrain.water, THEME.terrain.water);
  assert.deepEqual(c.patch, [THEME.decor.patchLight, THEME.decor.patchDark]);
  assert.equal(c.patchAlpha, 1);
  assert.equal(c.feature.kind, 'heaps');
  for (const k of ['ground', 'forest', 'field', 'water']) assert.equal(c.plan[k], THEME.plan[k]);
});

test('every campaign map names a known biome; maps 1–5 are coal, chapter II is coast or mountain, chapter III winter', () => {
  const order = CONFIG.campaign.order;
  order.forEach((id, i) => {
    const biome = CONFIG.maps[id].biome ?? 'coal';
    assert.ok(THEME.biomes[biome], `${id}: ${biome}`);
    if (i < 5) assert.equal(biome, 'coal', id);
    else if (i < 10) assert.ok(['coast', 'mountain'].includes(biome), `${id}: ${biome}`);
    else assert.equal(biome, 'winter', id);
  });
  for (const head of CONFIG.campaign.chapters) assert.ok(THEME.biomes[head.biome], head.id);
});

test('chapter II looks different from chapter I at a glance (ground, path, plan)', () => {
  const c = THEME.biomes.coal;
  for (const name of ['coast', 'mountain', 'winter']) {
    const b = THEME.biomes[name];
    assert.notEqual(b.ground, c.ground, name);
    assert.notEqual(b.path, c.path, name);
    assert.notEqual(b.plan.ground, c.plan.ground, name);
    assert.ok(b.feature, name);
  }
  // Mountain contours are tighter than coast contours (eng = steil).
  assert.ok(THEME.biomes.mountain.feature.gap < THEME.biomes.coast.feature.gap);
});

test('biomeOf falls back to coal', () => {
  assert.equal(biomeOf(undefined), THEME.biomes.coal);
  assert.equal(biomeOf('nowhere'), THEME.biomes.coal);
  assert.equal(biomeOf('coast'), THEME.biomes.coast);
});
