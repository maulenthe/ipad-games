// Wetter (ART A layer 11, B „Wetter (Kurzform)“, B3.4): dust in chapter I, fog banks in chapter II, snow and the
// boss-wave storm in chapter III – only looks, within the ART limits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { waveCount, waveGroups } from '../src/sim/waves.js';
import { weatherOf, bandsAt, stormWave, flakeCounts } from '../src/weatherview.js';

const W = THEME.weather;

test('Wetter: every biome has one effect – dust (I), fog (II), snow (III) – within the ART limits', () => {
  assert.equal(weatherOf('coal').kind, 'bands');
  assert.equal(weatherOf('coast').kind, 'bands');
  assert.equal(weatherOf('mountain').kind, 'bands');
  assert.equal(weatherOf('winter').kind, 'snow');
  assert.equal(weatherOf('unknown'), weatherOf('coal'));
  assert.ok(W.coal.alpha <= 0.05 && W.coal.tiles === 3 && W.coal.period === 60 && W.coal.n === 2);
  for (const b of ['coast', 'mountain']) assert.ok(W[b].alpha <= 0.07 && W[b].tiles === 4 && W[b].period === 45 && W[b].n <= 2);
  assert.ok(W.storm.veilA <= 0.1 + 1e-9);
  assert.ok(W.storm.layers.every((l) => l.alpha <= 0.45));
});

test('Wetter: bands cross the screen from left to right in one period, scale with the zoom and never stand still', () => {
  const spec = W.coast;
  const w = 1180, h = 820, tile = 40;
  const a = bandsAt(spec, 0, w, h, tile).map((b) => ({ ...b }));
  const b = bandsAt(spec, 5, w, h, tile).map((x) => ({ ...x }));
  assert.equal(a.length, 2);
  for (let i = 0; i < a.length; i++) {
    assert.ok(b[i].x > a[i].x, 'drifts right'); // never stops (so never stays over a gate)
    assert.equal(a[i].h, 4 * tile);
    assert.ok(a[i].y + a[i].h / 2 > 0 && a[i].y + a[i].h / 2 < h, 'band centre on screen');
  }
  // one full period later the band is back at the same x (next pass, maybe another height)
  const c = bandsAt(spec, 45, w, h, tile);
  assert.ok(Math.abs(c[0].x - a[0].x) < 1e-6);
  // zoomed out the band shrinks with the tiles, but never below 24 px
  assert.equal(bandsAt(spec, 0, w, h, 2)[0].h, 24);
});

test('Wetter: the storm blend never shows more than 80 flakes', () => {
  const calm = THEME.winterArt.snowfall.layers;
  const max = THEME.winterArt.snowfall.max;
  for (let m = 0; m <= 1.0001; m += 0.1) {
    const n = flakeCounts(Math.min(1, m), calm, W.storm.layers, max);
    const total = [...n.calm, ...n.storm].reduce((x, y) => x + y, 0);
    assert.ok(total <= max, `mix ${m.toFixed(1)}: ${total}`);
  }
  const full = flakeCounts(1, calm, W.storm.layers, max);
  assert.deepEqual(full.calm, [0, 0]);
  assert.equal(full.storm.reduce((x, y) => x + y, 0), 80);
  assert.deepEqual(flakeCounts(0, calm, W.storm.layers, max).storm, [0, 0]);
});

test('Wetter: storm only while a boss wave runs (Frostsee), not in the build phase or a normal wave', () => {
  const s = createState(7, 'frostsee', 'normal', 'campaign');
  let boss = 0, plain = 0;
  for (let n = 1; n <= waveCount(s); n++) {
    const has = waveGroups(n, s).some((g) => CONFIG.enemies[g.type].boss);
    if (has && !boss) boss = n;
    if (!has && !plain) plain = n;
  }
  assert.ok(boss > 0 && plain > 0, 'Frostsee has a boss wave and a plain wave');
  s.wave = boss;
  s.phase = 'build';
  assert.equal(stormWave(s), false);
  s.phase = 'wave';
  assert.equal(stormWave(s), true);
  s.wave = plain;
  assert.equal(stormWave(s), false);
  s.wave = boss;
  s.phase = 'won';
  assert.equal(stormWave(s), false);
});
