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
const cap = { coal: 18, coast: 20, mountain: 20, winter: 24 };

test('every used biome: dusk 8–12, lit ground ≤ ground + 6 and ≤ chapter cap', () => {
  assert.ok(used.includes('coal') && used.includes('coast') && used.includes('mountain'));
  for (const name of [...used, 'winter']) {
    const b = THEME.biomes[name];
    const ground = rgb(b.ground);
    const dusk = lstar(over(ground, rgb(b.light.dusk), b.light.duskA));
    const lit = lstar(add(ground, rgb(b.light.glow), b.light.glowA * CONFIG.netLight.glowCore));
    assert.ok(dusk >= 8 && dusk <= 12, `${name} dusk ${dusk.toFixed(1)}`);
    assert.ok(lit - lstar(ground) <= 6, `${name} light lift ${(lit - lstar(ground)).toFixed(1)}`);
    assert.ok(lit <= cap[name], `${name} lit ${lit.toFixed(1)}`);
  }
});

test('path is a quiet lane: L* 23–27, edge about path + 6, never brighter than a socket', () => {
  const plate = lstar(rgb(THEME.socket.plate));
  assert.ok(plate >= 27 && plate <= 36, `plate ${plate.toFixed(1)}`);
  for (const name of [...used, 'winter']) {
    const b = THEME.biomes[name];
    const path = lstar(rgb(b.path));
    assert.ok(path >= 23 && path <= 27, `${name} path ${path.toFixed(1)}`);
    assert.ok(plate >= path, name);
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
    const lit = lstar(add(rgb(b.ground), rgb(b.light.glow), b.light.glowA * CONFIG.netLight.glowCore));
    assert.ok(plate - lit >= 8, `${name}: plate ${plate.toFixed(1)} lit ${lit.toFixed(1)}`);
  }
});

test('Kantenlicht is a faint warm hairline', () => {
  assert.match(THEME.edgeLight.color, /^rgba\(241,237,228,0\.1\d\)$/);
  assert.ok(THEME.edgeLight.width > 0 && THEME.edgeLight.width <= 1);
});
