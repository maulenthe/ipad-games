// ART A2 Helligkeits-Leiter (Art 04.12.): the network, not the enemy path, is the brightest part of the land.
// The 5-point measurement from ART.md as arithmetic on the theme colours (CIELAB L*): ground outside the network
// (dusk), ground in the network light (glow core added like canvas 'lighter'), path, socket plate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lstar = (c) => {
  const Y = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  return 116 * (Y > 0.008856 ? Math.cbrt(Y) : 7.787 * Y + 16 / 116) - 16;
};
const add = (a, b, k) => a.map((v, i) => Math.min(255, v + b[i] * k));
const over = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);

// Biomes used by campaign maps today (winter = chapter III comes with ART B3).
const used = [...new Set(CONFIG.campaign.order.map((id) => CONFIG.maps[id].biome ?? 'coal'))];
const cap = { coal: 18, coast: 22, mountain: 22, winter: 24 };
// ART U4 (Art 09.12.): the chapter II night is cool and clear, not black – its dusk may reach L* 16; the network light
// still stands out (inside : outside ≥ 1.15 : 1, contrast ratio).
// ART W4 (Art 12.12.): chapter III by night is cool blue, not black – dusk up to L* 16 as well. The winter network
// stands out by hue (warm inside, cold outside, test B3.3 below), not by brightness: the blue dusk @ 0.30 gives a
// luminance ratio of only 1.10, so the 1.15 rule stays for chapter II (light near white there).
const duskMax = { coast: 16, mountain: 16, winter: 16 };
const ratioRule = { coast: true, mountain: true };

// Canvas blend 'color' (W3C compositing): hue and saturation of the source, luminosity of the backdrop.
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
function colorBlend(back, src) {
  const d = lum(back) - lum(src);
  let c = src.map((v) => v + d);
  const l = lum(c);
  const n = Math.min(...c);
  const x = Math.max(...c);
  if (n < 0) c = c.map((v) => l + ((v - l) * l) / (l - n));
  if (x > 255) c = c.map((v) => l + ((v - l) * (255 - l)) / (x - l));
  return c;
}
/** Ground inside the network light: additive glow core, or (winter, ART B3.3) an even 'color' tint. */
function litGround(b) {
  const ground = rgb(b.ground);
  if (b.light.blend === 'color') return over(ground, colorBlend(ground, rgb(b.light.glow)), b.light.glowA);
  return add(ground, rgb(b.light.glow), b.light.glowA * CONFIG.netLight.glowCore);
}

test('every used biome: dusk 8–12, lit ground ≤ ground + 6 and ≤ chapter cap', () => {
  assert.ok(used.includes('coal') && used.includes('coast') && used.includes('mountain'));
  for (const name of [...used, 'winter']) {
    const b = THEME.biomes[name];
    const ground = rgb(b.ground);
    const dusk = lstar(over(ground, rgb(b.light.dusk), b.light.duskA));
    const lit = lstar(litGround(b));
    assert.ok(dusk >= 8 && dusk <= (duskMax[name] ?? 12), `${name} dusk ${dusk.toFixed(1)}`);
    if (ratioRule[name]) {
      const Y = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      const out = over(ground, rgb(b.light.dusk), b.light.duskA);
      const ratio = (Y(litGround(b)) + 0.05) / (Y(out) + 0.05);
      assert.ok(ratio >= 1.15, `${name} inside : outside ${ratio.toFixed(2)}`);
    }
    assert.ok(lit - lstar(ground) <= 6, `${name} light lift ${(lit - lstar(ground)).toFixed(1)}`);
    assert.ok(lit <= cap[name], `${name} lit ${lit.toFixed(1)}`);
  }
});

// Look „Die Feldkarte“ (28.12.): the socket is a paper disc with an ink rim, no iron plate (before: L* 27–36).
test('path is a quiet lane: L* 23–27, edge about path + 6; a socket is paper, far lighter than it, with an ink rim', () => {
  const plate = lstar(rgb(THEME.socket.plate));
  assert.ok(plate >= 85, `plate ${plate.toFixed(1)}`);
  assert.ok(plate - lstar(rgb(THEME.socket.rim)) >= 60, 'the rim is ink');
  for (const name of [...used, 'winter']) {
    const b = THEME.biomes[name];
    const path = lstar(rgb(b.path));
    assert.ok(path >= 23 && path <= 27, `${name} path ${path.toFixed(1)}`);
    assert.ok(plate - path >= 55, name);
    if (b.pathEdge.startsWith('#')) {
      const d = lstar(rgb(b.pathEdge)) - path;
      assert.ok(d >= 4 && d <= 9, `${name} edge +${d.toFixed(1)}`);
    }
  }
});

test('socket plate stands ≥ 8 L* above the lit ground in every used biome', () => {
  const plate = lstar(rgb(THEME.socket.plate));
  for (const name of used) {
    const b = THEME.biomes[name];
    const lit = lstar(litGround(b));
    assert.ok(plate - lit >= 8, `${name}: plate ${plate.toFixed(1)} lit ${lit.toFixed(1)}`);
  }
});

test('ART B3.3 winter: snow in the network is warm (R − B ≥ +6), outside cold (B − R ≥ +8), lift ≤ 3 L*', () => {
  const b = THEME.biomes.winter;
  const ground = rgb(b.ground);
  const lit = litGround(b);
  const dusk = over(ground, rgb(b.light.dusk), b.light.duskA);
  assert.ok(lit[0] - lit[2] >= 6, `warm ${lit.map(Math.round)}`);
  assert.ok(dusk[2] - dusk[0] >= 8, `cold ${dusk.map(Math.round)}`);
  assert.ok(Math.abs(lstar(lit) - lstar(ground)) <= 3, 'tint, not light');
  // lamp pool: the socket plate stays ≥ 8 L* above it (ART A2) – measured at half the pool radius, where the
  // building box ends and the pool shows (the linear gradient has half its opacity there)
  const pool = add(lit, rgb(b.light.pool.color), b.light.pool.alpha / 2);
  assert.ok(lstar(rgb(THEME.socket.plate)) - lstar(pool) >= 8, `pool L* ${lstar(pool).toFixed(1)}`);
  assert.equal(b.patchAlpha, 0, 'no camouflage patches in winter');
});

test('Kantenlicht is a faint warm hairline', () => {
  assert.match(THEME.edgeLight.color, /^rgba\(241,237,228,0\.1\d\)$/);
  assert.ok(THEME.edgeLight.width > 0 && THEME.edgeLight.width <= 1);
});

test('ART W4 winter night: cool, not black – outside ground ≥ L* 14, moon edges ≤ 0.22, pine caps @ 0.6', () => {
  const b = THEME.biomes.winter;
  const out = over(rgb(b.ground), rgb(b.light.dusk), b.light.duskA);
  assert.ok(lstar(out) >= 14, `outside L* ${lstar(out).toFixed(1)}`);
  assert.ok(out[2] > out[1] && out[1] > out[0], 'blue, not grey');
  const a = Number(b.feature.color.match(/[\d.]+\)$/)[0].slice(0, -1));
  assert.ok(a <= 0.22, `moon edge @ ${a} reads as waves`);
  assert.ok(b.feature.len[0] >= 1 && b.feature.len[0] + b.feature.len[1] <= 1.5, 'arcs 1.0–1.5 tiles');
  assert.equal(THEME.winterArt.pine.cap, 0.6);
});
