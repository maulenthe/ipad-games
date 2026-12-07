// POLISH 5 „Gleiches sieht gleich aus“ (QA 04.–05.12.): depot, service hall and cableway differ by their outline,
// a cableway link is a cable (not a road), and chains A and B differ in lightness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nodeOutline, RING_NODES } from '../src/nodeview.js';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';

function lightness(hex) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
}

test('Depot, Wartungshalle und Seilbahn haben je einen eigenen Umriss', () => {
  assert.equal(nodeOutline('depot'), 'ring');
  assert.equal(nodeOutline('servicehall'), 'cog');
  assert.equal(nodeOutline('cableway'), 'cable');
  assert.equal(nodeOutline('sawmill'), null);
  const outlines = ['depot', 'servicehall', 'cableway'].map(nodeOutline);
  assert.equal(new Set(outlines).size, 3);
  for (const t of RING_NODES) assert.ok(nodeOutline(t), t);
});

test('Zahnkranz und Seil bleiben im Feld', () => {
  const N = THEME.role.node;
  assert.ok(N.r + N.toothOut <= 0.45, 'Zähne enden vor dem Feldrand');
  assert.ok(N.teeth >= 8);
  assert.ok(N.r + N.pulleyR <= 0.5, 'Rollen bleiben im Feld');
});

test('Seil-Werte: Masten nicht am Ring, Gondel kleiner als eine Lore', () => {
  const C = CONFIG.ways.cable;
  assert.ok(C.end >= THEME.role.node.r, 'kein Mast im Ring');
  assert.ok(C.mast >= 1.5);
  assert.ok(C.gondola.w < 0.4 && C.gondola.h < 0.28);
  assert.ok(C.overPath > 0.3, 'das Seil hängt in der Luft: über dem Pfad heller als ein Weg');
});

test('Kette A und B unterscheiden sich in der Helligkeit (ΔL* ≥ 15), B bleibt ≥ 55', () => {
  const a = lightness(THEME.chain.A), b = lightness(THEME.chain.B);
  assert.ok(Math.abs(a - b) >= 15, `ΔL* ${Math.abs(a - b).toFixed(1)}`);
  assert.ok(b >= 55, `L* B ${b.toFixed(1)}`);
});
